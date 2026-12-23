require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { Pool } = require('pg');
const {
  TABLE_SPECS,
  ensureRelationalSchema,
  loadLegacyJsonbCollections,
  syncRelationalDiff,
  getRelationalTableCounts,
} = require('../src/pgSchema');
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'data', 'gym-db.json');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('Missing DATABASE_URL');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('localhost') ? false : { rejectUnauthorized: false },
    max: 3,
  });

  try {
    await ensureRelationalSchema(pool);

    // Prefer existing legacy gym_collections data in Neon so we don't lose any live edits
    let sourceData = await loadLegacyJsonbCollections(pool);
    let sourceName = 'neon:gym_collections';
    if (!sourceData && fs.existsSync(DB_FILE)) {
      sourceData = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      sourceName = 'local:gym-db.json';
    }
    if (!sourceData) {
      console.error('No source data found in Neon gym_collections or local gym-db.json');
      process.exit(1);
    }

    const result = await syncRelationalDiff(pool, sourceData, { forceAll: true });
    const counts = await getRelationalTableCounts(pool);

    console.log(`NORMALIZED MIGRATION COMPLETE (source=${sourceName}, writes=${result.writes}):`);
    let mismatch = false;
    for (const spec of TABLE_SPECS) {
      const expected = Array.isArray(sourceData[spec.dbKey]) ? sourceData[spec.dbKey].length : 0;
      const actual = counts[spec.table] ?? 0;
      const ok = actual === expected;
      if (!ok) mismatch = true;
      console.log(`  [${ok ? 'OK' : 'MISMATCH'}] ${spec.table}: ${actual} / ${expected}`);
    }
    const settingsOk = counts.gym_settings === 1;
    console.log(`  [${settingsOk ? 'OK' : 'MISMATCH'}] gym_settings: ${counts.gym_settings} / 1`);
    if (mismatch || !settingsOk) {
      process.exitCode = 1;
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Normalization failed:', err);
  process.exit(1);
});
