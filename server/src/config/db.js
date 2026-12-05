// MySQL connection pool for LotWise.
// Uses mysql2/promise so routes can use async/await.
// Values come from server/.env (or Render Environment Variables); never hard-code credentials here.

const mysql = require('mysql2/promise');

const requiredKeys = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missingKeys = requiredKeys.filter((key) => !process.env[key]);

if (missingKeys.length > 0) {
  console.error(
    `Missing required environment variables: ${missingKeys.join(', ')}`
  );
  process.exit(1);
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl:
    process.env.DB_SSL === 'true'
      ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
      : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Return DECIMAL as string to avoid floating-point surprises later.
  decimalNumbers: false,
});

console.log(`MySQL connection pool created for database: ${process.env.DB_NAME}`);

module.exports = pool;