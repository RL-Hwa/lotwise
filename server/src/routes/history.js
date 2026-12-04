// LotWise property history routes.
// GET /api/history - return audit rows newest-first, with optional
//                    search, action filter, and limit.
// Mounted behind authenticateToken in app.js, so req.user is always set.
//
// IMPORTANT: we never join property_history to properties. A deleted
// property has property_id = NULL (the schema uses ON DELETE SET NULL),
// and an inner join would hide exactly those audit events. Every field
// this endpoint returns is already stored on the history row itself
// (property_code snapshot, actor snapshots, summary, old/new status).

const express = require('express');
const pool = require('../config/db');

const router = express.Router();

const ALLOWED_ACTIONS = ['created', 'updated', 'status_changed', 'deleted'];
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 500;

// ------------------------------------------------------------
// GET /api/history
// Optional query strings (all ANDed together):
//   ?search=text     matches property_code or summary
//   ?action=...      must be created | updated | status_changed | deleted
//   ?limit=N         integer 1..500 (default 100)
// Response: { history: [{...}, ...] } newest first.
// ------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const wildcard = `%${search}%`;
      conditions.push('(property_code LIKE ? OR summary LIKE ?)');
      params.push(wildcard, wildcard);
    }

    const action =
      typeof req.query.action === 'string' ? req.query.action.trim() : '';
    if (action) {
      if (!ALLOWED_ACTIONS.includes(action)) {
        return res.status(400).json({
          message: `action must be one of: ${ALLOWED_ACTIONS.join(', ')}.`,
        });
      }
      conditions.push('action = ?');
      params.push(action);
    }

    let limit = DEFAULT_LIMIT;
    if (req.query.limit !== undefined && req.query.limit !== '') {
      const parsed = Number(req.query.limit);
      if (!Number.isInteger(parsed) || parsed <= 0 || parsed > MAX_LIMIT) {
        return res.status(400).json({
          message: `limit must be an integer between 1 and ${MAX_LIMIT}.`,
        });
      }
      limit = parsed;
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    // No JOIN to properties on purpose. See file-level comment.
    const sql = `
      SELECT id, property_id, property_code,
             actor_user_id, actor_name_snapshot, actor_email_snapshot,
             action, summary, old_status, new_status, created_at
        FROM property_history
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT ?
    `;

    const [rows] = await pool.query(sql, [...params, limit]);
    return res.status(200).json({ history: rows });
  } catch (error) {
    console.error('Failed to load history:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to load history. Please try again later.' });
  }
});

module.exports = router;