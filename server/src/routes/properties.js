// LotWise properties routes.
// GET /api/properties      - list current properties with block_name, optional filters
// GET /api/properties/:id  - one property with block_name
// Mounted behind authenticateToken in app.js, so req.user is always available.

const express = require('express');
const pool = require('../config/db');

const router = express.Router();

const ALLOWED_STATUSES = ['Available', 'Reserved', 'Sold'];
const ALLOWED_TYPES = ['Vacant Lot', 'House & Lot'];

// Shared column list so list and detail responses stay in sync.
const PROPERTY_COLUMNS = `
  p.id, p.block_id, b.block_name, p.lot_number, p.property_code,
  p.property_type, p.lot_area_sqm, p.floor_area_sqm,
  p.bedrooms, p.bathrooms, p.price, p.status,
  p.owner_name, p.description,
  p.created_by, p.updated_by, p.created_at, p.updated_at
`;

// ------------------------------------------------------------
// GET /api/properties
// Optional query strings (all ANDed together):
//   ?search=text     matches property_code, lot_number, owner_name
//   ?block=text      matches block_name (e.g. "A" or "Block A")
//   ?status=...      must be Available | Reserved | Sold
//   ?type=...        must be "Vacant Lot" | "House & Lot"
// ------------------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const search =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const wildcard = `%${search}%`;
      conditions.push(
        '(p.property_code LIKE ? OR CAST(p.lot_number AS CHAR) LIKE ? OR p.owner_name LIKE ?)'
      );
      params.push(wildcard, wildcard, wildcard);
    }

    const block =
      typeof req.query.block === 'string' ? req.query.block.trim() : '';
    if (block) {
      conditions.push('b.block_name LIKE ?');
      params.push(`%${block}%`);
    }

    const status =
      typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          message: 'Invalid status filter. Allowed: Available, Reserved, Sold.',
        });
      }
      conditions.push('p.status = ?');
      params.push(status);
    }

    const type =
      typeof req.query.type === 'string' ? req.query.type.trim() : '';
    if (type) {
      if (!ALLOWED_TYPES.includes(type)) {
        return res.status(400).json({
          message: 'Invalid type filter. Allowed: Vacant Lot, House & Lot.',
        });
      }
      conditions.push('p.property_type = ?');
      params.push(type);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const sql = `
      SELECT ${PROPERTY_COLUMNS}
        FROM properties p
        JOIN blocks b ON b.id = p.block_id
        ${whereClause}
        ORDER BY b.display_order ASC, p.lot_number ASC
    `;

    const [rows] = await pool.query(sql, params);
    return res.status(200).json({ properties: rows });
  } catch (error) {
    console.error('Failed to load properties:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to load properties. Please try again later.' });
  }
});

// ------------------------------------------------------------
// GET /api/properties/:id
// Validates the id as a positive integer, then returns one property.
// ------------------------------------------------------------
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res
        .status(400)
        .json({ message: 'Property ID must be a positive integer.' });
    }

    const [rows] = await pool.query(
      `SELECT ${PROPERTY_COLUMNS}
         FROM properties p
         JOIN blocks b ON b.id = p.block_id
        WHERE p.id = ?
        LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    return res.status(200).json({ property: rows[0] });
  } catch (error) {
    console.error('Failed to load property:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to load property. Please try again later.' });
  }
});

module.exports = router;