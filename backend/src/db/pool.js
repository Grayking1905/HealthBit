const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const { db } = require('../../config/env');

const pool = new Pool({
  connectionString: db.connectionString,
});

/**
 * Run all SQL migration files in order.
 * Reads .sql files from the migrations/ directory.
 */
async function migrate() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log(`Running migration: ${file}`);
    await pool.query(sql);
    console.log(`Migration complete: ${file}`);
  }
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  migrate,
};
