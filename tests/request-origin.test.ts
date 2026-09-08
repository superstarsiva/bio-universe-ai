import test from 'node:test';
import assert from 'node:assert/strict';
import { hasValidOrigin } from '../lib/request-origin';
await test('origin accepts the actual loopback Host and rejects foreign and forwarded origins', () => {
  const request = new Request('http://localhost:3000/api/bioai', {
    headers: { host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' },
  });
  assert.equal(hasValidOrigin(request), true);
  request.headers.set('origin', 'https://attacker.example');
  request.headers.set('x-forwarded-host', 'attacker.example');
  assert.equal(hasValidOrigin(request), false);
  request.headers.set('origin', 'http://127.0.0.1:4000');
  assert.equal(hasValidOrigin(request), false);
});
