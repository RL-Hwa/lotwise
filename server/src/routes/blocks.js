// LotWise blocks routes.
// GET /api/blocks - return all subdivision blocks ordered for display.
// This router is mounted behind authenticateToken in app.js,
// so req.user is always available here.

const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// ------------------------------------------------------------
// GET /api/blocks
// Response: { blocks: [{ id, block_name, display_order, created_at }, ...] }
// ------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, block_name, display_order, created_at
         FROM blocks
        ORDER BY display_order ASC, block_name ASC`
    );

    return res.status(200).json({ blocks: rows });
  } catch (error) {
    console.error('Failed to load blocks:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to load blocks. Please try again later.' });
  }
});

module.exports = router;