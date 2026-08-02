//  database/dbConfig.js — MySQL connection pool
// Aiven's free MySQL tier enforces SSL and caps concurrent connections,
// so keep connectionLimit low or you'll get "Too many connections" errors.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

// Aiven requires SSL. Provide the CA certificate either as:
//  - DB_CA_CERT: the full PEM contents, pasted directly into the env var
//    (this is what you'll do on Render — paste the downloaded ca.pem contents)
//  - DB_CA_CERT_PATH: a path to a .pem file on disk (handy for local dev)
// If neither is set, we still enable SSL but skip CA verification —
// fine for a quick local test, not recommended for production.
function resolveSsl() {
  if (process.env.DB_CA_CERT) {
    return { ca: process.env.DB_CA_CERT, rejectUnauthorized: true };
  }
  if (process.env.DB_CA_CERT_PATH) {
    const fs = require('fs');
    return { ca: fs.readFileSync(process.env.DB_CA_CERT_PATH, 'utf8'), rejectUnauthorized: true };
  }
  return { rejectUnauthorized: false };
}

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               Number(process.env.DB_PORT) || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'sqlquest',
  ssl:                resolveSsl(),
  waitForConnections: true,
  connectionLimit:    Number(process.env.DB_CONNECTION_LIMIT) || 3,
  queueLimit:         0,
  timezone:           'Z',               // Store/retrieve as UTC
});

// Test connection on startup and log clearly
pool.getConnection()
  .then(conn => {
    console.log(`[DB] Connected to MySQL at ${process.env.DB_HOST}:${process.env.DB_PORT || 3306} — database: ${process.env.DB_NAME}`);
    conn.release();
  })
  .catch(err => {
    console.error('[DB] Connection failed:', err.message);
    console.error('      Check that DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME match your Aiven service overview.');
    console.error('      Also confirm SSL is set up correctly — Aiven MySQL rejects non-SSL connections (see DB_CA_CERT).');
  });

module.exports = pool;
