/**
 * Keep-Alive Bot for Forge & Iron Render API + Database Heartbeat.
 * Pings /api/health (which warms both the Node server and DB) and /api/public/overview.
 *
 * Usage:
 *   node scripts/keepAliveBot.js --once          # single ping (used by GitHub Actions / cron)
 *   node scripts/keepAliveBot.js                 # continuous loop every KEEP_ALIVE_INTERVAL_MS (default 10m)
 */
const API_BASE = (
  process.env.KEEP_ALIVE_API_URL || 'https://forge-iron-gym-api.onrender.com'
).replace(/\/+$/, '');
const FRONTEND_URL = (
  process.env.KEEP_ALIVE_FRONTEND_URL || 'https://frontend-one-blond-20.vercel.app'
).replace(/\/+$/, '');
const INTERVAL_MS = Number(process.env.KEEP_ALIVE_INTERVAL_MS || 10 * 60 * 1000);
const RUN_ONCE = process.argv.includes('--once');

async function fetchWithTimeout(url, timeoutMs = 45000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { 'User-Agent': 'forge-iron-keep-alive-bot/1.0' },
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // non-JSON response (e.g. HTML)
    }
    return { ok: res.ok, status: res.status, ms: Date.now() - started, json };
  } finally {
    clearTimeout(timer);
  }
}

async function pingOnce() {
  const stamp = new Date().toISOString();
  const healthUrl = `${API_BASE}/api/health`;
  const overviewUrl = `${API_BASE}/api/public/overview`;

  let health = null;
  let lastErr = null;
  // Retry once in case Render was asleep and took a moment to cold-boot
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      health = await fetchWithTimeout(healthUrl, 50000);
      if (health.ok) break;
    } catch (err) {
      lastErr = err;
    }
    if (attempt === 1) {
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  if (!health || !health.ok || health.json?.status !== 'ok') {
    const msg = lastErr
      ? lastErr.message
      : `Unexpected health response (${health?.status}): ${JSON.stringify(health?.json)}`;
    console.error(`[${stamp}] KEEP-ALIVE FAILED -> ${msg}`);
    return false;
  }

  const overview = await fetchWithTimeout(overviewUrl, 20000).catch(() => null);
  const frontend = await fetchWithTimeout(FRONTEND_URL, 15000).catch(() => null);

  console.log(
    `[${stamp}] KEEP-ALIVE OK | health=${health.status} (${health.ms}ms, db=${health.json?.db?.mode}, users=${health.json?.db?.users}, uptime=${health.json?.uptimeSeconds}s) | overview=${overview?.status ?? 'err'} | frontend=${frontend?.status ?? 'err'}`
  );
  return true;
}

(async () => {
  const ok = await pingOnce();
  if (RUN_ONCE) {
    process.exit(ok ? 0 : 1);
  }
  console.log(`Keep-Alive Bot running continuously every ${Math.round(INTERVAL_MS / 60000)} min...`);
  setInterval(() => {
    pingOnce().catch((err) => console.error('Keep-Alive loop error:', err.message));
  }, INTERVAL_MS);
})();
