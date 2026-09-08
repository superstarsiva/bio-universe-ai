import test from 'node:test';
import assert from 'node:assert/strict';
import { localEvents } from '../lib/local-ai';
import { createChatStream } from '../lib/bioai';

function body(parts: string[]) {
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (const part of parts) c.enqueue(new TextEncoder().encode(part));
      c.close();
    },
  });
}
await test('local stream handles split packets and a final line without newline', async () => {
  const events = localEvents(
    body([
      '{"message":{"content":"A ce',
      'll"},"done":false}\n{"done":true,"done_reason":"stop"}',
    ]),
  );
  const result = await new Response(createChatStream(events, () => {})).text();
  assert.match(result, /A cell/);
  assert.match(result, /"type":"done"/);
});
await test('local token limit never reports a completed answer', async () => {
  const events = localEvents(
    body([
      '{"message":{"content":"Partial"},"done":true,"done_reason":"length"}\n',
    ]),
  );
  const result = await new Response(createChatStream(events, () => {})).text();
  assert.match(result, /"type":"error"/);
  assert.doesNotMatch(result, /"type":"done"/);
});
await test('local provider errors are not exposed verbatim', async () => {
  const events = localEvents(body(['{"error":"internal-sensitive-detail"}\n']));
  const result = await new Response(createChatStream(events, () => {})).text();
  assert.match(result, /"type":"error"/);
  assert.doesNotMatch(result, /internal-sensitive-detail/);
});

