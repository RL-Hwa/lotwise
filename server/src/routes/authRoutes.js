// LotWise authentication routes.
// POST /api/auth/signup - create an administrator account (requires ADMIN_SIGNUP_CODE)
// POST /api/auth/login  - verify credentials and return a signed JWT

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;
const JWT_EXPIRES_IN = '8h';

// ------------------------------------------------------------
// POST /api/auth/signup
// Body: { full_name, email, password, registration_code }
// ------------------------------------------------------------
router.post('/signup', async (req, res) => {
  try {
    const body = req.body || {};
    const trimmedName =
      typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const normalizedEmail =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawPassword = typeof body.password === 'string' ? body.password : '';
    const providedCode =
      typeof body.registration_code === 'string' ? body.registration_code : '';

    if (!trimmedName || !normalizedEmail || !rawPassword || !providedCode) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res
        .status(400)
        .json({ message: 'Please enter a valid email address.' });
    }
    if (rawPassword.length < 8) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 8 characters.' });
    }

    const expectedCode = process.env.ADMIN_SIGNUP_CODE;
    if (!expectedCode) {
      console.error('ADMIN_SIGNUP_CODE is not set in server/.env');
      return res
        .status(500)
        .json({ message: 'Server is not configured for sign-ups.' });
    }
    if (providedCode !== expectedCode) {
      return res.status(403).json({ message: 'Invalid registration code.' });
    }

    const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_ROUNDS);

    try {
      const [result] = await pool.query(
        'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [trimmedName, normalizedEmail, passwordHash, 'admin']
      );

      return res.status(201).json({
        message: 'Administrator account created.',
        user: {
          id: result.insertId,
          full_name: trimmedName,
          email: normalizedEmail,
          role: 'admin',
        },
      });
    } catch (dbError) {
      if (dbError && dbError.code === 'ER_DUP_ENTRY') {
        return res
          .status(409)
          .json({ message: 'An account with that email already exists.' });
      }
      throw dbError;
    }
  } catch (error) {
    console.error('Signup error:', error.message);
    return res
      .status(500)
      .json({ message: 'Signup failed. Please try again later.' });
  }
});

// ------------------------------------------------------------
// POST /api/auth/login
// Body: { email, password }
// ------------------------------------------------------------
router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const normalizedEmail =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawPassword = typeof body.password === 'string' ? body.password : '';

    if (!normalizedEmail || !rawPassword) {
      return res
        .status(400)
        .json({ message: 'Email and password are required.' });
    }

    const [rows] = await pool.query(
      'SELECT id, full_name, email, password_hash, role FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    // Use the same message whether the email is unknown or the password is wrong.
    const invalidMessage = 'Invalid email or password.';

    if (rows.length === 0) {
      return res.status(401).json({ message: invalidMessage });
    }

    const user = rows[0];
    const passwordMatches = await bcrypt.compare(
      rawPassword,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({ message: invalidMessage });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('JWT_SECRET is not set in server/.env');
      return res
        .status(500)
        .json({ message: 'Server is not configured for login.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      jwtSecret,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res
      .status(500)
      .json({ message: 'Login failed. Please try again later.' });
  }
});

module.exports = router;

// ------------------------------------------------------------
// GET /api/auth/me
// Protected at the route level with the JWT middleware.
// Returns the currently authenticated administrator (no password_hash).
// ------------------------------------------------------------
router.get('/me', authenticateToken, (req, res) => {
  return res.status(200).json({ user: req.user });
});

module.exports = router;