function present(env, key) {
  return typeof env[key] === 'string' && env[key].trim().length > 0;
}

function httpsUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      url.hostname !== 'localhost' && url.hostname !== '127.0.0.1' &&
      url.pathname === '/' && !url.search && !url.hash;
  } catch {
    return false;
  }
}

function validateProductionConfig(env = process.env) {
  const checks = [];
  const add = (key, ok, message) => checks.push({ key, ok, message });

  let databaseOk = false;
  if (present(env, 'DATABASE_URL')) {
    try {
      databaseOk = new URL(env.DATABASE_URL).protocol === 'file:';
    } catch {
      databaseOk = false;
    }
  }
  add('DATABASE_URL', databaseOk, 'A local SQLite file URL is required');

  add('NEXTAUTH_SECRET', present(env, 'NEXTAUTH_SECRET') && env.NEXTAUTH_SECRET.length >= 32,
    'A secret of at least 32 characters is required');
  add('NEXTAUTH_URL', httpsUrl(env.NEXTAUTH_URL), 'A public HTTPS URL is required');
  add('SITE_URL', httpsUrl(env.SITE_URL), 'A public HTTPS site URL is required');

  const terminal = env.SAMAN_TERMINAL_ID?.trim() ?? '';
  add('SAMAN_TERMINAL_ID', /^\d+$/.test(terminal) && Number(terminal) > 0 && Number.isSafeInteger(Number(terminal)),
    'A positive numeric terminal ID is required');
  add('BOT_TOKEN', present(env, 'BOT_TOKEN'), 'Eitaa bot token is required');
  add('REPORT_SECRET', present(env, 'REPORT_SECRET'), 'Report feed secret is required');

  const turnUrls = (env.TURN_URLS ?? '').split(',').map((value) => value.trim()).filter(Boolean);
  add('TURN_URLS', turnUrls.length > 0 && turnUrls.every((value) => /^turns?:/.test(value)),
    'At least one valid TURN or TURNS URL is required');
  add('TURN_USERNAME', present(env, 'TURN_USERNAME'), 'TURN username is required');
  add('TURN_CREDENTIAL', present(env, 'TURN_CREDENTIAL'), 'TURN credential is required');

  return { ok: checks.every((check) => check.ok), checks };
}

function main() {
  const result = validateProductionConfig();
  for (const check of result.checks) {
    console.log(`${check.ok ? 'PASS' : 'FAIL'} ${check.key}: ${check.message}`);
  }
  console.log(`Production configuration: ${result.ok ? 'OK' : 'INCOMPLETE'}`);
  if (!result.ok) process.exitCode = 1;
}

if (require.main === module) main();

module.exports = { validateProductionConfig };
