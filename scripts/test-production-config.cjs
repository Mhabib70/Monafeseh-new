const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateProductionConfig } = require('./check-production-config.cjs');

const validEnv = {
  DATABASE_URL: 'file:/tmp/monafeseh-test.db',
  NEXTAUTH_SECRET: 'fictitious-secret-with-32-characters',
  NEXTAUTH_URL: 'https://app.example',
  SITE_URL: 'https://app.example',
  SAMAN_TERMINAL_ID: '123456',
  BOT_TOKEN: 'fictitious-bot-token',
  REPORT_SECRET: 'fictitious-report-secret',
  TURN_URLS: 'turn:turn.example:3478,turns:turn.example:5349',
  TURN_USERNAME: 'fictitious-turn-user',
  TURN_CREDENTIAL: 'fictitious-turn-credential',
};

test('production config accepts a complete fictitious configuration', () => {
  const result = validateProductionConfig(validEnv);
  assert.equal(result.ok, true);
  assert.equal(result.checks.length, 10);
});

test('production config rejects missing and invalid values', () => {
  const result = validateProductionConfig({
    ...validEnv,
    DATABASE_URL: 'https://db.example',
    NEXTAUTH_URL: 'http://localhost:3000',
    SAMAN_TERMINAL_ID: 'not-a-terminal',
    TURN_URLS: 'https://turn.example',
  });
  assert.equal(result.ok, false);
  assert.equal(result.checks.find((check) => check.key === 'DATABASE_URL').ok, false);
  assert.equal(result.checks.find((check) => check.key === 'NEXTAUTH_URL').ok, false);
  assert.equal(result.checks.find((check) => check.key === 'SAMAN_TERMINAL_ID').ok, false);
  assert.equal(result.checks.find((check) => check.key === 'TURN_URLS').ok, false);
});

test('production config results never contain secret values', () => {
  const result = validateProductionConfig(validEnv);
  const serialized = JSON.stringify(result);
  for (const key of ['NEXTAUTH_SECRET', 'BOT_TOKEN', 'REPORT_SECRET', 'TURN_USERNAME', 'TURN_CREDENTIAL']) {
    assert.equal(serialized.includes(validEnv[key]), false);
  }
});
