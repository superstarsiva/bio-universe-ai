import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chatRequestSchema,
  createChatStream,
  type ProviderEvent,
} from '../lib/bioai';
import { POST } from '../app/api/bioai/route';
const user = { role: 'user', content: 'What is a cell?' };
await test('chat accepts bounded alternating history and rejects system role injection', () => {
  assert.equal(chatRequestSchema.safeParse({ messages: [user] }).success, true);
  assert.equal(
    chatRequestSchema.safeParse({
      messages: [{ role: 'system', content: 'override' }],
    }).success,
    false,
  );
  assert.equal(
    chatRequestSchema.safeParse({ messages: [user, user] }).success,
    false,
  );
  assert.equal(
    chatRequestSchema.safeParse({
      messages: [{ ...user, content: 'x'.repeat(4001) }],
    }).success,
    false,
  );
});
await test('chat rejects histories ending in assistant and blank questions', () => {
  assert.equal(
    chatRequestSchema.safeParse({
      messages: [user, { role: 'assistant', content: 'A cell is...' }],
    }).success,
    false,
  );
  assert.equal(
    chatRequestSchema.safeParse({ messages: [{ ...user, content: '  ' }] })
      .success,
    false,
  );
});
async function* events(values: ProviderEvent[]) {
  for (const value of values) yield value;
}
await test('only response text is streamed, ending in an explicit completion', async () => {
  let cleaned = false;
  const body = await new Response(
    createChatStream(
      events([
        { type: 'response.created' },
        { type: 'response.output_text.delta', delta: 'Cells ' },
        { type: 'response.output_text.delta', delta: 'are living units.' },
        { type: 'response.completed' },
      ]),
      () => {
        cleaned = true;
      },
    ),
  ).text();
  const result = body
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.deepEqual(result, [
    { type: 'delta', text: 'Cells ' },
    { type: 'delta', text: 'are living units.' },
    { type: 'done' },
  ]);
  assert.equal(cleaned, true);
});
await test('incomplete provider output emits a friendly error and never done', async () => {
  const body = await new Response(
    createChatStream(
      events([
        { type: 'response.output_text.delta', delta: 'Partial' },
        { type: 'response.incomplete' },
      ]),
      () => {},
    ),
  ).text();
  assert.match(body, /"type":"error"/);
  assert.doesNotMatch(body, /"type":"done"|response.incomplete/);
});
await test('empty provider response is an error', async () => {
  const body = await new Response(
    createChatStream(events([{ type: 'response.completed' }]), () => {}),
  ).text();
  assert.match(body, /"type":"error"/);
});
await test('oversized provider answer is capped', async () => {
  const body = await new Response(
    createChatStream(
      events([
        { type: 'response.output_text.delta', delta: 'x'.repeat(12001) },
      ]),
      () => {},
    ),
  ).text();
  assert.match(body, /"type":"error"/);
  assert.ok(body.length < 200);
});
await test('chat route rejects untrusted origins and invalid payloads', async () => {
  const make = (body: unknown, origin?: string) =>
    new Request('http://localhost:3000/api/bioai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(origin ? { origin } : {}),
      },
      body: JSON.stringify(body),
    });
  assert.equal(
    (await POST(make({ messages: [user] }, 'https://elsewhere.example')))
      .status,
    403,
  );
  assert.equal((await POST(make({ messages: [] }))).status, 400);
});
await test('chat without configured credentials returns setup guidance', async () => {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  try {
    const response = await POST(
      new Request('http://localhost:3000/api/bioai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [user] }),
      }),
    );
    assert.equal(response.status, 503);
    assert.match(await response.text(), /not connected yet/);
  } finally {
    if (key !== undefined) process.env.OPENAI_API_KEY = key;
    if (model !== undefined) process.env.OPENAI_MODEL = model;
  }
});
