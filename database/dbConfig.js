//  database/dbConfig.js — MySQL connection pool
// NOTE: freesqldatabase.com's free tier caps concurrent connections
// (typically ~4-5), so keep connectionLimit low or you'll get
// "Too many connections" errors under any real traffic.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               Number(process.env.DB_PORT) || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'sqlquest',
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
    console.error('      Check that DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME in your Render env vars match your freesqldatabase.com panel.');
    console.error('      Also confirm the freesqldatabase.com instance hasn\'t expired — free databases are deleted after a period of inactivity.');
  });

module.exports = pool;
