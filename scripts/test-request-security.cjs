const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(
  fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, filename);

const { consumeRateLimit, isCrossSiteRequest } = require('../src/lib/request-security.ts');

const sameOrigin = {
  method: 'POST',
  path: '/api/auth/login',
  requestOrigin: 'https://app.example',
  origin: 'https://app.example',
  fetchSite: 'same-origin',
};

test('CSRF protection allows same-origin and blocks cross-site requests', () => {
  assert.equal(isCrossSiteRequest(sameOrigin), false);
  assert.equal(isCrossSiteRequest({ ...sameOrigin, origin: 'https://evil.example' }), true);
  assert.equal(isCrossSiteRequest({ ...sameOrigin, origin: null, fetchSite: 'cross-site' }), true);
  assert.equal(isCrossSiteRequest({ ...sameOrigin, method: 'GET', origin: 'https://evil.example' }), false);
  assert.equal(isCrossSiteRequest({
    ...sameOrigin,
    path: '/api/payment/callback/',
    origin: 'https://sep.shaparak.ir',
    fetchSite: 'cross-site',
  }), false);
});

test('rate limiter rejects excess requests and resets after the window', () => {
  const key = 'request-security-test';
  assert.equal(consumeRateLimit(key, 2, 1000, 1000).allowed, true);
  assert.equal(consumeRateLimit(key, 2, 1000, 1001).allowed, true);
  const blocked = consumeRateLimit(key, 2, 1000, 1002);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfter, 1);
  assert.equal(consumeRateLimit(key, 2, 1000, 2000).allowed, true);
});
