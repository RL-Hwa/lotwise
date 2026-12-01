-- ============================================================
-- LotWise: Subdivision Lot & Property Management System
-- Database: lotwise_db
-- Safe to re-run: uses CREATE ... IF NOT EXISTS and INSERT IGNORE.
-- Do NOT drop the database or delete existing data in this file.
-- ============================================================

CREATE DATABASE IF NOT EXISTS lotwise_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE lotwise_db;

-- ------------------------------------------------------------
-- 1. users (administrators only; sign up through the app)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'admin',
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  CONSTRAINT chk_users_role CHECK (role = 'admin')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 2. blocks
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS blocks (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  block_name    VARCHAR(50)  NOT NULL,
  display_order INT          NOT NULL DEFAULT 0,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_blocks_block_name (block_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 3. properties
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS properties (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  block_id       INT UNSIGNED NOT NULL,
  lot_number     INT          NOT NULL,
  property_code  VARCHAR(20)  NOT NULL,
  property_type  ENUM('Vacant Lot','House & Lot') NOT NULL,
  lot_area_sqm   DECIMAL(10,2) NOT NULL,
  floor_area_sqm DECIMAL(10,2) NULL,
  bedrooms       TINYINT UNSIGNED NULL,
  bathrooms      TINYINT UNSIGNED NULL,
  price          DECIMAL(14,2) NOT NULL,
  status         ENUM('Available','Reserved','Sold') NOT NULL DEFAULT 'Available',
  owner_name     VARCHAR(120) NULL,
  description    TEXT         NULL,
  created_by     INT UNSIGNED NULL,
  updated_by     INT UNSIGNED NULL,
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_properties_property_code (property_code),
  UNIQUE KEY uq_properties_block_lot (block_id, lot_number),
  KEY idx_properties_block  (block_id),
  KEY idx_properties_status (status),
  KEY idx_properties_type   (property_type),
  CONSTRAINT fk_properties_block
    FOREIGN KEY (block_id) REFERENCES blocks(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_properties_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_properties_updated_by
    FOREIGN KEY (updated_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_properties_lot_number  CHECK (lot_number > 0),
  CONSTRAINT chk_properties_lot_area    CHECK (lot_area_sqm > 0),
  CONSTRAINT chk_properties_floor_area  CHECK (floor_area_sqm IS NULL OR floor_area_sqm > 0),
  CONSTRAINT chk_properties_price       CHECK (price >= 0),
  CONSTRAINT chk_properties_bedrooms    CHECK (bedrooms IS NULL OR bedrooms >= 0),
  CONSTRAINT chk_properties_bathrooms   CHECK (bathrooms IS NULL OR bathrooms >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4. property_history (audit trail; snapshots survive deletions)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS property_history (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id         INT UNSIGNED NULL,
  property_code       VARCHAR(20)  NOT NULL,
  actor_user_id       INT UNSIGNED NULL,
  actor_name_snapshot VARCHAR(120) NULL,
  actor_email_snapshot VARCHAR(160) NULL,
  action              ENUM('created','updated','status_changed','deleted') NOT NULL,
  summary             VARCHAR(500) NOT NULL,
  old_status          ENUM('Available','Reserved','Sold') NULL,
  new_status          ENUM('Available','Reserved','Sold') NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_history_property (property_id),
  KEY idx_history_actor    (actor_user_id),
  KEY idx_history_created  (created_at),
  CONSTRAINT fk_history_property
    FOREIGN KEY (property_id) REFERENCES properties(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_history_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- SEED DATA (idempotent; no users, no history rows)
-- ============================================================

INSERT IGNORE INTO blocks (block_name, display_order) VALUES
  ('Block A', 1),
  ('Block B', 2),
  ('Block C', 3);

-- Resolve block ids by name so the script does not depend on auto-increment values.
SET @block_a = (SELECT id FROM blocks WHERE block_name = 'Block A');
SET @block_b = (SELECT id FROM blocks WHERE block_name = 'Block B');
SET @block_c = (SELECT id FROM blocks WHERE block_name = 'Block C');

INSERT IGNORE INTO properties
  (block_id, lot_number, property_code, property_type,
   lot_area_sqm, floor_area_sqm, bedrooms, bathrooms,
   price, status, owner_name, description)
VALUES
  -- Block A
  (@block_a, 1, 'A-01', 'House & Lot', 120.00,  85.00, 3, 2, 4500000.00, 'Sold',      'Maria Santos',  'Two-storey single-detached house with carport'),
  (@block_a, 2, 'A-02', 'Vacant Lot',  150.00,   NULL, NULL, NULL, 1800000.00, 'Available', NULL,         'Corner vacant lot near the entrance'),
  (@block_a, 3, 'A-03', 'House & Lot', 100.00,  72.50, 2, 1, 3200000.00, 'Reserved',  'Jose Reyes',    'Single-storey bungalow with front garden'),
  (@block_a, 4, 'A-04', 'Vacant Lot',  200.00,   NULL, NULL, NULL, 2400000.00, 'Available', NULL,         'Rectangular lot suitable for a family home'),
  (@block_a, 5, 'A-05', 'House & Lot', 130.00,  95.00, 4, 3, 5750000.00, 'Available', NULL,         'Two-storey house with balcony and garage'),

  -- Block B
  (@block_b, 1, 'B-01', 'Vacant Lot',  180.00,   NULL, NULL, NULL, 2100000.00, 'Sold',      'Ana Cruz',      'Flat lot beside the community park'),
  (@block_b, 2, 'B-02', 'House & Lot', 110.00,  80.00, 3, 2, 3950000.00, 'Available', NULL,            'Modern two-storey house with laundry area'),
  (@block_b, 3, 'B-03', 'Vacant Lot',  165.00,   NULL, NULL, NULL, 1950000.00, 'Reserved',  'Pedro Lim',     'Inner lot with easy access to the main road'),
  (@block_b, 4, 'B-04', 'House & Lot', 140.00, 110.00, 4, 2, 6200000.00, 'Sold',      'Liza Tan',      'Two-storey family house with covered patio'),

  -- Block C
  (@block_c, 1, 'C-01', 'House & Lot', 125.00,  90.00, 3, 2, 4100000.00, 'Reserved',  'Ramon Diaz',    'Renovated house with extended kitchen'),
  (@block_c, 2, 'C-02', 'Vacant Lot',  210.00,   NULL, NULL, NULL, 2650000.00, 'Available', NULL,            'Large lot at the end of a quiet street'),
  (@block_c, 3, 'C-03', 'House & Lot', 115.00,  78.00, 2, 2, 3500000.00, 'Available', NULL,            'Compact two-bedroom house with fenced yard'),
  (@block_c, 4, 'C-04', 'Vacant Lot',  190.00,   NULL, NULL, NULL, 2300000.00, 'Sold',      'Grace Villanueva', 'Well-drained lot near the subdivision exit');

-- No seed rows for users or property_history on purpose:
-- administrators sign up through the app, and history rows are written
-- only by the API using the authenticated administrator's identity.