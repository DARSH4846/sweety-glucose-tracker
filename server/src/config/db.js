const { Pool, types } = require('pg');
const env = require('./env');

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// to avoid local timezone conversion shifting dates by a day.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: env.databaseUrl,
});

/**
 * Execute a parameterized SQL query against the shared connection pool.
 */
async function query(text, params) {
  return pool.query(text, params);
}

/**
 * Close all active connections in the pool (used by CLI scripts and tests).
 */
async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  closePool,
};

