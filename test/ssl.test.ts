import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validHost } from '../lib/ssl.ts';
test('validHost accepts public names, rejects IPs/internal', () => {
  for (const ok of ['google.com', 'a.b.example.org', 'expired.badssl.com']) assert.ok(validHost(ok), ok);
  for (const bad of ['localhost', '127.0.0.1', '10.0.0.1', 'foo.local', 'a.internal', 'x', 'a b.com', 'http://x.com', '']) assert.ok(!validHost(bad), bad);
});
