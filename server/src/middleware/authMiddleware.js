// JWT authentication middleware for LotWise.
// Expects:  Authorization: Bearer <token>
// On success, attaches a safe user object to req.user and calls next().
// On failure, responds with 401 and a safe message; never logs the token
// and never exposes JWT_SECRET.

const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  if (!token) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    console.error('JWT_SECRET is not set in server/.env');
    return res
      .status(500)
      .json({ message: 'Server is not configured for authentication.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch (error) {
    // Log only the error type (e.g. "TokenExpiredError"). Never log the token.
    console.error('JWT verification failed:', error.name);
    return res
      .status(401)
      .json({ message: 'Invalid or expired token.' });
  }

  const userId = payload && payload.id;
  if (!userId) {
    return res.status(401).json({ message: 'Invalid token payload.' });
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, role FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (rows.length === 0) {
      return res
        .status(401)
        .json({ message: 'Account no longer exists.' });
    }

    // Attach only the safe fields. Never attach password_hash.
    req.user = rows[0];
    return next();
  } catch (error) {
    console.error('Auth user lookup failed:', error.message);
    return res
      .status(500)
      .json({ message: 'Authentication failed. Please try again later.' });
  }
}

module.exports = { authenticateToken };