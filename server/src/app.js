// LotWise Express API entry point.
// Loads environment variables, configures Express and CORS,
// exposes a database-backed health check, and starts the server.

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const blocksRoutes = require('./routes/blocks');
const propertiesRoutes = require('./routes/properties');
const historyRoutes = require('./routes/history');
const dashboardRoutes = require('./routes/dashboard');
const { authenticateToken } = require('./middleware/authMiddleware');

const app = express();

// Allow both local Vite and your live GitHub Pages site to call this API.
const allowedOrigins = [
  'http://localhost:5173',
  'https://YOUR-GITHUB-USERNAME.github.io',
];

app.use(
  cors({
    origin: allowedOrigins,
  })
);

// Parse JSON request bodies.
app.use(express.json());

// Public health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.status(200).json({
      status: 'ok',
      message: 'LotWise API and MySQL connection are healthy.',
    });
  } catch (error) {
    // Log the real error in the server terminal, but never send it to the client.
    console.error('Health check failed:', error.message);
    return res.status(503).json({
      status: 'error',
      message: 'Health check failed. Please try again later.',
    });
  }
});

// Auth router: /signup and /login are public inside the router,
// /me is protected at the route level with authenticateToken.
app.use('/api/auth', authRoutes);

// ------------------------------------------------------------------
// Protected admin routers. Every mount below MUST include
// authenticateToken BEFORE the router.
// ------------------------------------------------------------------
app.use('/api/blocks', authenticateToken, blocksRoutes);
app.use('/api/properties', authenticateToken, propertiesRoutes);
app.use('/api/history', authenticateToken, historyRoutes);
app.use('/api/dashboard', authenticateToken, dashboardRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`LotWise API listening on http://localhost:${PORT}`);
});

module.exports = app;