const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(
  fs.readFileSync(filename, 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } },
).outputText, filename);

const { validateEitaaInitData } = require('../src/lib/eitaa/validate.ts');

function signedInitData(token, authDate = Math.floor(Date.now() / 1000)) {
  const params = new URLSearchParams({
    auth_date: String(authDate),
    user: JSON.stringify({ id: 123, first_name: 'Test', last_name: 'User' }),
  });
  const dataCheckString = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

test('Eitaa validation accepts a valid signature and rejects tampering or expiry', () => {
  const token = 'fictitious-eitaa-token';
  const valid = signedInitData(token);
  assert.equal(validateEitaaInitData(valid, token).ok, true);
  assert.equal(validateEitaaInitData(`${valid}&tampered=1`, token).ok, false);
  assert.equal(validateEitaaInitData(signedInitData(token, 1), token).ok, false);
});

test('WebRTC ICE route enforces auth and returns configured STUN/TURN servers', async () => {
  let currentUser = null;
  const originalLoad = Module._load;
  Module._load = function (name, ...args) {
    if (name === '@/lib/get-current-user') return { getCurrentUser: async () => currentUser };
    return originalLoad.call(this, name, ...args);
  };
  let route;
  try {
    route = require('../src/app/api/webrtc/ice-servers/route.ts');
  } finally {
    Module._load = originalLoad;
  }

  const keys = ['TURN_URLS', 'TURN_USERNAME', 'TURN_CREDENTIAL'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.TURN_URLS = 'turn:turn.example:3478';
    process.env.TURN_USERNAME = 'fictitious-turn-user';
    process.env.TURN_CREDENTIAL = 'fictitious-turn-credential';

    const unauthorized = await route.GET();
    assert.equal(unauthorized.status, 401);

    currentUser = { id: 'test-user' };
    const authorized = await route.GET();
    assert.equal(authorized.status, 200);
    assert.equal(authorized.headers.get('cache-control'), 'no-store');
    const body = await authorized.json();
    assert.equal(body.ok, true);
    assert.equal(body.iceServers.filter((server) => String(server.urls).startsWith('stun:')).length, 4);
    assert.equal(body.iceServers.filter((server) => String(server.urls).startsWith('turn:')).length, 1);
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});
