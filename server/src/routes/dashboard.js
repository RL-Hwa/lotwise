// LotWise dashboard summary route.
// GET /api/dashboard/summary - inventory counts by status plus the five
// most recent audit events (including deleted events, with the actor's
// snapshot name and email attached).
// Mounted behind authenticateToken in app.js.
//
// We do not join property_history to properties: deleted events keep
// property_id = NULL through ON DELETE SET NULL, and every field we
// return already exists as a snapshot on the history row.
//
// We also do not calculate sales revenue. This project tracks asking
// price and inventory status, not payments.

const express = require('express');
const pool = require('../config/db');

const router = express.Router();

const RECENT_LIMIT = 5;

// ------------------------------------------------------------
// GET /api/dashboard/summary
// Response:
//   {
//     totalProperties, availableProperties, reservedProperties, soldProperties,
//     recentActivities: [ ... up to 5 history rows ... ]
//   }
// ------------------------------------------------------------
router.get('/summary', async (req, res) => {
  try {
    // Query 1: aggregate counts. COUNT(CASE WHEN ... THEN 1 END) returns 0
    // for an empty table without needing COALESCE.
    const [countRows] = await pool.query(
      `SELECT
         COUNT(*)                                         AS total_properties,
         COUNT(CASE WHEN status = 'Available' THEN 1 END) AS available_properties,
         COUNT(CASE WHEN status = 'Reserved'  THEN 1 END) AS reserved_properties,
         COUNT(CASE WHEN status = 'Sold'      THEN 1 END) AS sold_properties
       FROM properties`
    );
    const counts = countRows[0] || {};

    // Query 2: five newest audit events. No join to properties on purpose.
    const [recentActivities] = await pool.query(
      `SELECT id, property_id, property_code,
              actor_name_snapshot, actor_email_snapshot,
              action, summary, old_status, new_status, created_at
         FROM property_history
        ORDER BY created_at DESC, id DESC
        LIMIT ?`,
      [RECENT_LIMIT]
    );

    return res.status(200).json({
      totalProperties: Number(counts.total_properties) || 0,
      availableProperties: Number(counts.available_properties) || 0,
      reservedProperties: Number(counts.reserved_properties) || 0,
      soldProperties: Number(counts.sold_properties) || 0,
      recentActivities,
    });
  } catch (error) {
    console.error('Failed to load dashboard summary:', error.message);
    return res.status(500).json({
      message: 'Failed to load dashboard summary. Please try again later.',
    });
  }
});

module.exports = router;