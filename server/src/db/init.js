const fs = require('fs');
const path = require('path');
const { query, closePool } = require('../config/db');

/**
 * Apply schema.sql to the configured PostgreSQL database.
 */
async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await query(sql);
}

if (require.main === module) {
  initDb()
    .then(() => {
      console.log('Database schema initialized successfully.');
    })
    .catch((err) => {
      console.error('Failed to initialize database schema:', err.message);
      process.exitCode = 1;
    })
    .finally(() => closePool());
}

module.exports = { initDb };

