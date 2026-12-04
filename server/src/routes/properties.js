// LotWise properties routes.
// GET /api/properties      - list current properties with block_name, optional filters
// GET /api/properties/:id  - one property with block_name
// Mounted behind authenticateToken in app.js, so req.user is always available.

const express = require('express');
const pool = require('../config/db');
const { escapeText, csvCell, formatDateTime } = require('../utils/csv');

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
// GET /api/properties/export/csv
// Streams a freshly generated CSV of the CURRENT properties table.
// - Joins blocks so each row has the block name.
// - Joins users TWICE (aliases u1, u2) for creator and last-editor names.
// - No deleted rows: only what is in `properties` right now.
// - No file is written to disk; the response body is the generated CSV.
//
// Route order: this MUST be declared BEFORE router.get('/:id', ...) so
// /export/csv cannot be captured by the parameterised route.
// ------------------------------------------------------------
router.get('/export/csv', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         p.property_code,
         b.block_name,
         p.lot_number,
         p.property_type,
         p.lot_area_sqm,
         p.floor_area_sqm,
         p.bedrooms,
         p.bathrooms,
         p.price,
         p.status,
         p.owner_name,
         p.description,
         u1.full_name AS created_by_name,
         u2.full_name AS updated_by_name,
         p.created_at,
         p.updated_at
       FROM properties p
       JOIN blocks b ON b.id = p.block_id
       LEFT JOIN users u1 ON u1.id = p.created_by
       LEFT JOIN users u2 ON u2.id = p.updated_by
       ORDER BY b.display_order ASC, p.lot_number ASC`
    );

    const header = [
      'property_code', 'block', 'lot_number', 'property_type',
      'lot_area_sqm', 'floor_area_sqm', 'bedrooms', 'bathrooms',
      'price', 'status', 'owner_name', 'description',
      'created_by_name', 'updated_by_name', 'created_at', 'updated_at',
    ].join(',');

    const lines = rows.map((r) =>
      [
        escapeText(r.property_code),
        escapeText(r.block_name),
        csvCell(r.lot_number),
        escapeText(r.property_type),
        csvCell(r.lot_area_sqm),
        csvCell(r.floor_area_sqm),
        csvCell(r.bedrooms),
        csvCell(r.bathrooms),
        csvCell(r.price),
        escapeText(r.status),
        escapeText(r.owner_name),
        escapeText(r.description),
        escapeText(r.created_by_name),
        escapeText(r.updated_by_name),
        csvCell(formatDateTime(r.created_at)),
        csvCell(formatDateTime(r.updated_at)),
      ].join(',')
    );

    // RFC 4180 says CRLF between rows; Excel, Sheets, and LibreOffice all
    // accept it.
    const csvBody = [header, ...lines].join('\r\n') + '\r\n';

    // UTF-8 BOM: 3 invisible bytes (EF BB BF) at the very start. It tells
    // Excel that the file is UTF-8, which preserves the "₱" symbol and any
    // "ñ" in names. A text editor shows it as a tiny "BOM" marker or as
    // nothing; it does not affect the parsed values.
    const BOM = '\uFEFF';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="subdivision_property_records.csv"'
    );
    return res.status(200).send(BOM + csvBody);
  } catch (error) {
    console.error('Failed to export CSV:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to export CSV. Please try again later.' });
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

// ------------------------------------------------------------
// POST /api/properties
// Creates a property and a matching "created" history row in one
// MySQL transaction. Actor identity comes from req.user, which was
// set by authenticateToken from the verified JWT. Never trust a
// client-supplied created_by/actor_id.
// ------------------------------------------------------------
router.post('/', async (req, res) => {
  const body = req.body || {};

  // --- required: block_id ---
  const blockId = Number(body.block_id);
  if (!Number.isInteger(blockId) || blockId <= 0) {
    return res
      .status(400)
      .json({ message: 'block_id must be a positive integer.' });
  }

  // --- required: lot_number ---
  const lotNumber = Number(body.lot_number);
  if (!Number.isInteger(lotNumber) || lotNumber <= 0) {
    return res
      .status(400)
      .json({ message: 'lot_number must be a positive integer.' });
  }

  // --- required: property_type ---
  const propertyType =
    typeof body.property_type === 'string' ? body.property_type.trim() : '';
  if (!ALLOWED_TYPES.includes(propertyType)) {
    return res.status(400).json({
      message: `property_type must be one of: ${ALLOWED_TYPES.join(', ')}.`,
    });
  }

  // --- required: lot_area_sqm ---
  const lotAreaSqm = Number(body.lot_area_sqm);
  if (!Number.isFinite(lotAreaSqm) || lotAreaSqm <= 0) {
    return res
      .status(400)
      .json({ message: 'lot_area_sqm must be a positive number.' });
  }

  // --- required: price ---
  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 0) {
    return res
      .status(400)
      .json({ message: 'price must be a non-negative number.' });
  }

  // --- required: status ---
  const status =
    typeof body.status === 'string' ? body.status.trim() : '';
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      message: `status must be one of: ${ALLOWED_STATUSES.join(', ')}.`,
    });
  }

  // --- optional house fields, enforced per property_type ---
  const provided = (v) => v !== null && v !== undefined && v !== '';
  let floorAreaSqm = null;
  let bedrooms = null;
  let bathrooms = null;

  if (propertyType === 'House & Lot') {
    if (provided(body.floor_area_sqm)) {
      const v = Number(body.floor_area_sqm);
      if (!Number.isFinite(v) || v <= 0) {
        return res.status(400).json({
          message: 'floor_area_sqm must be a positive number when provided.',
        });
      }
      floorAreaSqm = v;
    }
    if (provided(body.bedrooms)) {
      const v = Number(body.bedrooms);
      if (!Number.isInteger(v) || v < 0 || v > 255) {
        return res.status(400).json({
          message: 'bedrooms must be an integer between 0 and 255 when provided.',
        });
      }
      bedrooms = v;
    }
    if (provided(body.bathrooms)) {
      const v = Number(body.bathrooms);
      if (!Number.isInteger(v) || v < 0 || v > 255) {
        return res.status(400).json({
          message: 'bathrooms must be an integer between 0 and 255 when provided.',
        });
      }
      bathrooms = v;
    }
  } else {
    // Vacant Lot: reject if any house-specific field was sent.
    if (
      provided(body.floor_area_sqm) ||
      provided(body.bedrooms) ||
      provided(body.bathrooms)
    ) {
      return res.status(400).json({
        message:
          'Vacant Lot properties cannot have floor_area_sqm, bedrooms, or bathrooms.',
      });
    }
  }

  // --- optional text fields ---
  const ownerName =
    provided(body.owner_name) && typeof body.owner_name === 'string'
      ? body.owner_name.trim() || null
      : null;
  const description =
    provided(body.description) && typeof body.description === 'string'
      ? body.description.trim() || null
      : null;

  let connection;
  try {
    connection = await pool.getConnection();

    // Look up the block so we can build property_code like "A-01".
    const [blockRows] = await connection.query(
      'SELECT id, block_name FROM blocks WHERE id = ? LIMIT 1',
      [blockId]
    );
    if (blockRows.length === 0) {
      return res
        .status(400)
        .json({ message: 'Invalid block_id. Block does not exist.' });
    }

    const blockName = blockRows[0].block_name;
    const blockPrefix = blockName.replace(/^Block\s+/i, '').trim().toUpperCase();
    if (!blockPrefix) {
      console.error(
        `Block id ${blockId} has unexpected name "${blockName}" for code generation.`
      );
      return res
        .status(500)
        .json({ message: 'Block name is not in an expected format.' });
    }

    const propertyCode = `${blockPrefix}-${String(lotNumber).padStart(2, '0')}`;
    const summary =
      `Created property ${propertyCode} (${propertyType}) with status ${status}.`;

    await connection.beginTransaction();
    try {
      const [insertResult] = await connection.query(
        `INSERT INTO properties
           (block_id, lot_number, property_code, property_type,
            lot_area_sqm, floor_area_sqm, bedrooms, bathrooms,
            price, status, owner_name, description,
            created_by, updated_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          blockId, lotNumber, propertyCode, propertyType,
          lotAreaSqm, floorAreaSqm, bedrooms, bathrooms,
          price, status, ownerName, description,
          req.user.id, req.user.id,
        ]
      );

      const newId = insertResult.insertId;

      await connection.query(
        `INSERT INTO property_history
           (property_id, property_code, actor_user_id,
            actor_name_snapshot, actor_email_snapshot,
            action, summary, old_status, new_status)
         VALUES (?, ?, ?, ?, ?, 'created', ?, NULL, ?)`,
        [
          newId, propertyCode, req.user.id,
          req.user.full_name, req.user.email,
          summary, status,
        ]
      );

      await connection.commit();

      // Fetch the full row (joined to block_name) to return.
      const [rows] = await connection.query(
        `SELECT p.id, p.block_id, b.block_name, p.lot_number, p.property_code,
                p.property_type, p.lot_area_sqm, p.floor_area_sqm,
                p.bedrooms, p.bathrooms, p.price, p.status,
                p.owner_name, p.description,
                p.created_by, p.updated_by, p.created_at, p.updated_at
           FROM properties p
           JOIN blocks b ON b.id = p.block_id
          WHERE p.id = ?
          LIMIT 1`,
        [newId]
      );

      return res.status(201).json({
        message: 'Property created.',
        property: rows[0],
      });
    } catch (txError) {
      await connection.rollback();
      if (txError && txError.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          message:
            'A property with that property code or lot number already exists in this block.',
        });
      }
      throw txError;
    }
  } catch (error) {
    console.error('Failed to create property:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to create property. Please try again later.' });
  } finally {
    if (connection) connection.release();
  }
});

// ------------------------------------------------------------
// PUT /api/properties/:id
// Validated complete form update: the client must send all editable
// fields, exactly like the POST payload. Actor identity comes from
// req.user (verified JWT), never the body. Writes the property row
// and its history row inside one MySQL transaction.
// ------------------------------------------------------------
router.put('/:id', async (req, res) => {
  // --- validate :id ---
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ message: 'Property ID must be a positive integer.' });
  }

  const body = req.body || {};

  // --- required: block_id ---
  const blockId = Number(body.block_id);
  if (!Number.isInteger(blockId) || blockId <= 0) {
    return res
      .status(400)
      .json({ message: 'block_id must be a positive integer.' });
  }

  // --- required: lot_number ---
  const lotNumber = Number(body.lot_number);
  if (!Number.isInteger(lotNumber) || lotNumber <= 0) {
    return res
      .status(400)
      .json({ message: 'lot_number must be a positive integer.' });
  }

  // --- required: property_type ---
  const propertyType =
    typeof body.property_type === 'string' ? body.property_type.trim() : '';
  if (!ALLOWED_TYPES.includes(propertyType)) {
    return res.status(400).json({
      message: `property_type must be one of: ${ALLOWED_TYPES.join(', ')}.`,
    });
  }

  // --- required: lot_area_sqm ---
  const lotAreaSqm = Number(body.lot_area_sqm);
  if (!Number.isFinite(lotAreaSqm) || lotAreaSqm <= 0) {
    return res
      .status(400)
      .json({ message: 'lot_area_sqm must be a positive number.' });
  }

  // --- required: price ---
  const price = Number(body.price);
  if (!Number.isFinite(price) || price < 0) {
    return res
      .status(400)
      .json({ message: 'price must be a non-negative number.' });
  }

  // --- required: status ---
  const status = typeof body.status === 'string' ? body.status.trim() : '';
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      message: `status must be one of: ${ALLOWED_STATUSES.join(', ')}.`,
    });
  }

  // --- optional house fields, enforced per property_type ---
  const provided = (v) => v !== null && v !== undefined && v !== '';
  let floorAreaSqm = null;
  let bedrooms = null;
  let bathrooms = null;

  if (propertyType === 'House & Lot') {
    if (provided(body.floor_area_sqm)) {
      const v = Number(body.floor_area_sqm);
      if (!Number.isFinite(v) || v <= 0) {
        return res.status(400).json({
          message: 'floor_area_sqm must be a positive number when provided.',
        });
      }
      floorAreaSqm = v;
    }
    if (provided(body.bedrooms)) {
      const v = Number(body.bedrooms);
      if (!Number.isInteger(v) || v < 0 || v > 255) {
        return res.status(400).json({
          message:
            'bedrooms must be an integer between 0 and 255 when provided.',
        });
      }
      bedrooms = v;
    }
    if (provided(body.bathrooms)) {
      const v = Number(body.bathrooms);
      if (!Number.isInteger(v) || v < 0 || v > 255) {
        return res.status(400).json({
          message:
            'bathrooms must be an integer between 0 and 255 when provided.',
        });
      }
      bathrooms = v;
    }
  } else {
    if (
      provided(body.floor_area_sqm) ||
      provided(body.bedrooms) ||
      provided(body.bathrooms)
    ) {
      return res.status(400).json({
        message:
          'Vacant Lot properties cannot have floor_area_sqm, bedrooms, or bathrooms.',
      });
    }
  }

  // --- optional text fields ---
  const ownerName =
    provided(body.owner_name) && typeof body.owner_name === 'string'
      ? body.owner_name.trim() || null
      : null;
  const description =
    provided(body.description) && typeof body.description === 'string'
      ? body.description.trim() || null
      : null;

  let connection;
  try {
    connection = await pool.getConnection();

    // Fetch the existing property: needed for 404 and for detecting status changes.
    const [existingRows] = await connection.query(
      `SELECT id, property_code, status, block_id, lot_number
         FROM properties
        WHERE id = ?
        LIMIT 1`,
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Property not found.' });
    }
    const existing = existingRows[0];

    // Look up the (possibly new) block to regenerate property_code.
    const [blockRows] = await connection.query(
      'SELECT id, block_name FROM blocks WHERE id = ? LIMIT 1',
      [blockId]
    );
    if (blockRows.length === 0) {
      return res
        .status(400)
        .json({ message: 'Invalid block_id. Block does not exist.' });
    }

    const blockName = blockRows[0].block_name;
    const blockPrefix = blockName
      .replace(/^Block\s+/i, '')
      .trim()
      .toUpperCase();
    if (!blockPrefix) {
      console.error(
        `Block id ${blockId} has unexpected name "${blockName}" for code generation.`
      );
      return res
        .status(500)
        .json({ message: 'Block name is not in an expected format.' });
    }
    const newPropertyCode = `${blockPrefix}-${String(lotNumber).padStart(2, '0')}`;

    // Decide the action and the old/new status for the audit row.
    const statusChanged = existing.status !== status;
    const action = statusChanged ? 'status_changed' : 'updated';
    const oldStatus = statusChanged ? existing.status : null;
    const newStatus = statusChanged ? status : null;

    let summary;
    if (statusChanged) {
      summary = `Status changed from ${existing.status} to ${status} for property ${newPropertyCode}.`;
    } else {
      summary = `Updated property ${newPropertyCode}.`;
    }
    if (existing.property_code !== newPropertyCode) {
      summary += ` Property code changed from ${existing.property_code} to ${newPropertyCode}.`;
    }

    await connection.beginTransaction();
    try {
      // updated_at is set explicitly; the table also has ON UPDATE CURRENT_TIMESTAMP.
      // We do not inspect affectedRows: MySQL returns 0 for "matched but identical",
      // which is a valid no-op update and should still be audited.
      await connection.query(
        `UPDATE properties
            SET block_id = ?, lot_number = ?, property_code = ?,
                property_type = ?, lot_area_sqm = ?, floor_area_sqm = ?,
                bedrooms = ?, bathrooms = ?, price = ?, status = ?,
                owner_name = ?, description = ?,
                updated_by = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
        [
          blockId, lotNumber, newPropertyCode,
          propertyType, lotAreaSqm, floorAreaSqm,
          bedrooms, bathrooms, price, status,
          ownerName, description,
          req.user.id, id,
        ]
      );

      await connection.query(
        `INSERT INTO property_history
           (property_id, property_code, actor_user_id,
            actor_name_snapshot, actor_email_snapshot,
            action, summary, old_status, new_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, newPropertyCode, req.user.id,
          req.user.full_name, req.user.email,
          action, summary, oldStatus, newStatus,
        ]
      );

      await connection.commit();

      // Return the updated row joined to block_name, same shape as GET /:id.
      const [rows] = await connection.query(
        `SELECT p.id, p.block_id, b.block_name, p.lot_number, p.property_code,
                p.property_type, p.lot_area_sqm, p.floor_area_sqm,
                p.bedrooms, p.bathrooms, p.price, p.status,
                p.owner_name, p.description,
                p.created_by, p.updated_by, p.created_at, p.updated_at
           FROM properties p
           JOIN blocks b ON b.id = p.block_id
          WHERE p.id = ?
          LIMIT 1`,
        [id]
      );

      return res.status(200).json({
        message: 'Property updated.',
        property: rows[0],
      });
    } catch (txError) {
      await connection.rollback();
      if (txError && txError.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          message:
            'A property with that property code or lot number already exists in this block.',
        });
      }
      throw txError;
    }
  } catch (error) {
    console.error('Failed to update property:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to update property. Please try again later.' });
  } finally {
    if (connection) connection.release();
  }
});

// ------------------------------------------------------------
// DELETE /api/properties/:id
// Writes a "deleted" history row FIRST (with property_code and actor
// snapshots), then deletes the property. The schema's
// ON DELETE SET NULL on property_history.property_id then rewrites
// that row's property_id to NULL automatically; the snapshots keep
// the audit trail readable after the property is gone.
// ------------------------------------------------------------
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res
      .status(400)
      .json({ message: 'Property ID must be a positive integer.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();

    // Load the row so we have a 404 path and snapshot values.
    const [existingRows] = await connection.query(
      `SELECT id, property_code, status, block_id, lot_number
         FROM properties
        WHERE id = ?
        LIMIT 1`,
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Property not found.' });
    }
    const existing = existingRows[0];

    const summary =
      `Deleted property ${existing.property_code} (status was ${existing.status}).`;

    await connection.beginTransaction();
    try {
      // 1. Write the history row while the property still exists so the FK is valid.
      await connection.query(
        `INSERT INTO property_history
           (property_id, property_code, actor_user_id,
            actor_name_snapshot, actor_email_snapshot,
            action, summary, old_status, new_status)
         VALUES (?, ?, ?, ?, ?, 'deleted', ?, ?, NULL)`,
        [
          existing.id, existing.property_code, req.user.id,
          req.user.full_name, req.user.email,
          summary, existing.status,
        ]
      );

      // 2. Delete the property. ON DELETE SET NULL nulls the FK on the row above.
      await connection.query('DELETE FROM properties WHERE id = ?', [id]);

      await connection.commit();

      return res.status(200).json({
        message: 'Property deleted.',
        deleted: {
          id: existing.id,
          property_code: existing.property_code,
        },
      });
    } catch (txError) {
      await connection.rollback();
      throw txError;
    }
  } catch (error) {
    console.error('Failed to delete property:', error.message);
    return res
      .status(500)
      .json({ message: 'Failed to delete property. Please try again later.' });
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;