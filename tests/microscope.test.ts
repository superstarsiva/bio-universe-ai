import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAnalysis, contextSchema } from '../lib/microscope-schema';
import { inspectImage } from '../lib/image-validation';
import { POST } from '../app/api/microscope-analysis/route';
const image = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64',
);
const sample = () => ({
  status: 'success',
  imageQuality: { rating: 'good', notes: 'Clear' },
  overallSummary: 'Test fixture only',
  findings: [
    {
      id: 'incorrect id',
      category: 'unknown',
      label: 'Unknown',
      visualConfidence: 'high',
      directObservations: ['Round'],
      possibleInterpretations: [],
      educationalExplanation: 'Unknown form',
    },
  ],
  limitations: ['Image alone is limited'],
});
await test('multiple findings receive stable A/B identifiers; no interpretations are required', () => {
  const result = sample();
  result.findings.push({ ...result.findings[0] });
  assert.deepEqual(
    normalizeAnalysis(result).findings.map((f) => f.id),
    ['A', 'B'],
  );
});
await test('poor images cannot retain high visual confidence', () => {
  const result = sample();
  result.imageQuality.rating = 'poor';
  const parsed = normalizeAnalysis(result);
  assert.equal(parsed.status, 'poor_image');
  assert.equal(parsed.findings[0].visualConfidence, 'low');
});
await test('unsupported images have no findings even with poor quality', () => {
  const result = sample();
  result.status = 'unsupported_image';
  result.imageQuality.rating = 'poor';
  assert.equal(normalizeAnalysis(result).status, 'unsupported_image');
  assert.deepEqual(normalizeAnalysis(result).findings, []);
});
await test('malformed output and numerical confidence are rejected', () => {
  assert.throws(() => normalizeAnalysis({ status: 'success' }));
  const result = sample();
  result.findings[0].visualConfidence = '96%';
  assert.throws(() => normalizeAnalysis(result));
});
await test('context is optional, constrained and bounded', () => {
  assert.equal(contextSchema.parse({}).microscopyType, "I don't know");
  assert.equal(
    contextSchema.safeParse({ sampleInformation: 'x'.repeat(501) }).success,
    false,
  );
  assert.equal(
    contextSchema.safeParse({ stainingMethod: 'invented' }).success,
    false,
  );
});
await test('image signatures and dimensions are validated independently of MIME', () => {
  assert.equal(inspectImage(image, 'image/png').width, 1);
  assert.throws(() => inspectImage(image, 'image/jpeg'));
  assert.throws(() => inspectImage(Buffer.from('not an image'), 'image/png'));
  assert.throws(() =>
    inspectImage(new Uint8Array(4 * 1024 * 1024 + 1), 'image/png'),
  );
});
function request(file: Blob | null, context = '{}') {
  const body = new FormData();
  if (file) body.append('image', file, 'fixture.png');
  body.append('context', context);
  return new Request('http://localhost:3000/api/microscope-analysis', {
    method: 'POST',
    body,
  });
}
await test('route rejects missing, disguised, corrupt images and malformed context', async () => {
  for (const req of [
    request(null),
    request(new Blob(['fake'], { type: 'image/png' })),
    request(new Blob([image], { type: 'image/jpeg' })),
    request(new Blob([image], { type: 'image/png' }), 'invalid'),
  ])
    assert.equal((await POST(req)).status, 400);
});
await test('route rejects foreign origins', async () => {
  const req = request(null);
  req.headers.set('origin', 'https://example.com');
  assert.equal((await POST(req)).status, 403);
});
await test('missing server configuration returns friendly error, never fake analysis', async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  try {
    const response = await POST(
      request(new Blob([image], { type: 'image/png' })),
    );
    assert.equal(response.status, 503);
    const text = await response.text();
    assert.match(text, /finish setup/);
    assert.doesNotMatch(text, /stack|api_key|findings/);
  } finally {
    if (previousKey !== undefined) process.env.OPENAI_API_KEY = previousKey;
    if (previousModel !== undefined) process.env.OPENAI_MODEL = previousModel;
  }
});
