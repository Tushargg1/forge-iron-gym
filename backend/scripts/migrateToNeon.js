require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const DB_FILE = path.join(__dirname, '..', 'data', 'gym-db.json');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('Missing DATABASE_URL in environment or backend/.env');
    process.exit(1);
  }
  if (!fs.existsSync(DB_FILE)) {
    console.error(`Source database file not found: ${DB_FILE}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const data = JSON.parse(raw);

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
    max: 3,
  });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS gym_collections (
        key TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const keys = Object.keys(data);
    for (const key of keys) {
      await client.query(
        `INSERT INTO gym_collections (key, data, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (key)
         DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
        [key, JSON.stringify(data[key])]
      );
    }

    await client.query('COMMIT');

    // Verify counts in Neon match local JSON 1:1
    const { rows } = await client.query(
      `SELECT key, jsonb_typeof(data) AS kind,
              CASE WHEN jsonb_typeof(data) = 'array' THEN jsonb_array_length(data) ELSE 1 END AS count
       FROM gym_collections
       ORDER BY key`
    );

    console.log('NEON MIGRATION COMPLETE:');
    for (const r of rows) {
      const expected = Array.isArray(data[r.key]) ? data[r.key].length : 1;
      const ok = Number(r.count) === expected ? 'OK' : 'MISMATCH';
      console.log(`  [${ok}] ${r.key} (${r.kind}): ${r.count} / ${expected}`);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
