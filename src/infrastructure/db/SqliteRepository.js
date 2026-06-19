'use strict';

const { getDb, saveDb } = require('./connection');
const Product   = require('../../domain/entities/Product');
const Session   = require('../../domain/entities/Session');
const FlowState = require('../../domain/enums/FlowState');

// ─────────────────────────────────────────────────────────────────
// Helpers sql.js
// ─────────────────────────────────────────────────────────────────

/**
 * Ejecuta un SELECT y devuelve todas las filas como objetos.
 * @param {import('sql.js').Database} db
 * @param {string} sql
 * @param {any[]} params
 * @returns {Object[]}
 */
function _all(db, sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

/**
 * Ejecuta un SELECT y devuelve la primera fila o null.
 */
function _get(db, sql, params = []) {
  const rows = _all(db, sql, params);
  return rows[0] || null;
}

/**
 * Ejecuta un INSERT / UPDATE / DELETE.
 */
function _run(db, sql, params = []) {
  db.run(sql, params);
  saveDb();
}

// ─────────────────────────────────────────────────────────────────
// PRODUCTS
// ─────────────────────────────────────────────────────────────────

/**
 * Inserta productos en lote dentro de una transacción.
 * @param {Object[]} rows
 * @param {boolean} [autoSave=true]
 */
async function bulkUpsertProducts(rows, autoSave = true) {
  const db = await getDb();
  db.run('BEGIN');
  const sql = `
    INSERT OR REPLACE INTO products
      (model, brand, phone_type, condition, platform, price,
       price_to_bill,
       initial_10pct, initial_20pct, initial_20_nsc,
       initial_30pct, initial_30_nsc,
       initial_40pct, initial_45pct, initial_50pct)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `;
  for (const r of rows) {
    db.run(sql, [
      r.model, r.brand, r.phone_type, r.condition, r.platform, r.price,
      r.price_to_bill ?? null,
      r.initial_10pct ?? null, r.initial_20pct ?? null, r.initial_20_nsc ?? null,
      r.initial_30pct ?? null, r.initial_30_nsc ?? null,
      r.initial_40pct ?? null, r.initial_45pct ?? null, r.initial_50pct ?? null,
    ]);
  }
  db.run('COMMIT');
  if (autoSave) {
    saveDb();
  }
}

/**
 * Elimina todos los productos de una plataforma antes de reimportarlos.
 * @param {string} platform
 * @param {boolean} [autoSave=true]
 */
async function clearPlatform(platform, autoSave = true) {
  const db = await getDb();
  if (autoSave) {
    _run(db, 'DELETE FROM products WHERE platform = ?', [platform]);
  } else {
    db.run('DELETE FROM products WHERE platform = ?', [platform]);
  }
}

/**
 * Busca productos por plataforma (y opcionalmente condición).
 * @returns {Product[]}
 */
async function findByPlatform(platform, condition = null) {
  const db = await getDb();
  let sql = 'SELECT * FROM products WHERE platform = ?';
  const p = [platform];
  if (condition) { sql += ' AND condition = ?'; p.push(condition); }
  sql += ' ORDER BY price ASC';
  return _all(db, sql, p).map(rowToProduct);
}

/**
 * Busca productos por tipo de teléfono y plataforma.
 * @returns {Product[]}
 */
async function findByPhoneTypeAndPlatform(phoneType, platform, condition = null) {
  const db = await getDb();
  let sql = 'SELECT * FROM products WHERE phone_type = ? AND platform = ?';
  const p = [phoneType, platform];
  if (condition) { sql += ' AND condition = ?'; p.push(condition); }
  sql += ' ORDER BY price ASC';
  return _all(db, sql, p).map(rowToProduct);
}

/**
 * Búsqueda parcial de modelo en todas las plataformas.
 * @returns {Product[]}
 */
async function searchByModel(query, platform = null, phoneType = null) {
  const db = await getDb();
  
  // Limpiar y dividir la consulta en términos individuales
  const rawTerms = query.trim().split(/\s+/);
  const stopWords = new Set([
    'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 
    'de', 'del', 'con', 'para', 'en', 'y', 'a', 'o', 'u',
    'celular', 'telefono', 'teléfono', 'celulares', 'telefonos', 'teléfonos'
  ]);
  
  const terms = rawTerms
    .map(t => t.replace(/[^a-zA-Z0-9+]/g, '').trim()) // remove punctuation except '+'
    .filter(t => t.length > 0 && !stopWords.has(t.toLowerCase()));

  // Si no quedan términos válidos tras el filtro, usar los términos originales
  const finalTerms = terms.length > 0 ? terms : rawTerms.filter(t => t.trim().length > 0);

  let sql = "SELECT * FROM products WHERE 1=1";
  const p = [];

  for (const term of finalTerms) {
    sql += " AND UPPER(model) LIKE ?";
    p.push(`%${term.toUpperCase()}%`);
  }

  if (platform) {
    sql += ' AND platform = ?';
    p.push(platform);
  }

  if (phoneType) {
    sql += ' AND phone_type = ?';
    p.push(phoneType);
  }

  sql += ' ORDER BY platform, price ASC';
  return _all(db, sql, p).map(rowToProduct);
}

function rowToProduct(row) {
  return new Product({
    id:           row.id,
    model:        row.model,
    brand:        row.brand,
    phoneType:    row.phone_type,
    condition:    row.condition,
    platform:     row.platform,
    price:        row.price,
    priceToBill:  row.price_to_bill,
    initial10pct: row.initial_10pct,
    initial20pct: row.initial_20pct,
    initial20nsc: row.initial_20_nsc,
    initial30pct: row.initial_30pct,
    initial30nsc: row.initial_30_nsc,
    initial40pct: row.initial_40pct,
    initial45pct: row.initial_45pct,
    initial50pct: row.initial_50pct,
  });
}

// ─────────────────────────────────────────────────────────────────
// SESSIONS
// ─────────────────────────────────────────────────────────────────

async function getOrCreateSession(phoneNumber) {
  const db = await getDb();
  let row = _get(db, 'SELECT * FROM sessions WHERE phone_number = ?', [phoneNumber]);
  if (!row) {
    _run(db, `
      INSERT INTO sessions (phone_number, state, context, lead_data, is_handed_off)
      VALUES (?, ?, ?, ?, 0)
    `, [phoneNumber, FlowState.WELCOME, '{}', '{}']);
    row = _get(db, 'SELECT * FROM sessions WHERE phone_number = ?', [phoneNumber]);
  }
  return rowToSession(row);
}

async function saveSession(session) {
  const db = await getDb();
  _run(db, `
    UPDATE sessions
    SET state = ?, context = ?, lead_data = ?, is_handed_off = ?
    WHERE phone_number = ?
  `, [
    session.state,
    JSON.stringify(session.context),
    JSON.stringify(session.leadData),
    session.isHandedOff ? 1 : 0,
    session.phoneNumber,
  ]);
}

function rowToSession(row) {
  return new Session({
    phoneNumber:  row.phone_number,
    state:        row.state,
    context:      JSON.parse(row.context || '{}'),
    leadData:     JSON.parse(row.lead_data || '{}'),
    isHandedOff:  row.is_handed_off === 1,
  });
}

async function getAllProducts({ limit = 50, offset = 0, model, platform, phoneType, condition, brand } = {}) {
  const db = await getDb();
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (model) {
    sql += ' AND model LIKE ?';
    params.push(`%${model}%`);
  }
  if (platform) {
    sql += ' AND platform = ?';
    params.push(platform);
  }
  if (phoneType) {
    sql += ' AND phone_type = ?';
    params.push(phoneType);
  }
  if (condition) {
    sql += ' AND condition = ?';
    params.push(condition);
  }
  if (brand) {
    sql += ' AND brand = ?';
    params.push(brand);
  }
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  return _all(db, sql, params).map(rowToProduct);
}

async function countProducts({ model, platform, phoneType, condition, brand } = {}) {
  const db = await getDb();
  let sql = 'SELECT COUNT(*) as count FROM products WHERE 1=1';
  const params = [];
  if (model) {
    sql += ' AND model LIKE ?';
    params.push(`%${model}%`);
  }
  if (platform) {
    sql += ' AND platform = ?';
    params.push(platform);
  }
  if (phoneType) {
    sql += ' AND phone_type = ?';
    params.push(phoneType);
  }
  if (condition) {
    sql += ' AND condition = ?';
    params.push(condition);
  }
  if (brand) {
    sql += ' AND brand = ?';
    params.push(brand);
  }
  const row = _get(db, sql, params);
  return row ? row.count : 0;
}

async function createProduct(r) {
  const db = await getDb();
  const sql = `
    INSERT INTO products
      (model, brand, phone_type, condition, platform, price,
       price_to_bill,
       initial_10pct, initial_20pct, initial_20_nsc,
       initial_30pct, initial_30_nsc,
       initial_40pct, initial_45pct, initial_50pct)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `;
  _run(db, sql, [
    r.model, r.brand || null, r.phoneType || r.phone_type, r.condition || 'new', r.platform, r.price,
    r.priceToBill ?? r.price_to_bill ?? null,
    r.initial10pct ?? r.initial_10pct ?? null, r.initial20pct ?? r.initial_20pct ?? null, r.initial20nsc ?? r.initial_20_nsc ?? null,
    r.initial30pct ?? r.initial_30pct ?? null, r.initial30nsc ?? r.initial_30_nsc ?? null,
    r.initial40pct ?? r.initial_40pct ?? null, r.initial45pct ?? r.initial_45pct ?? null, r.initial50pct ?? r.initial_50pct ?? null,
  ]);
  const row = _get(db, 'SELECT last_insert_rowid() as id');
  return row ? row.id : null;
}

async function updateProduct(id, r) {
  const db = await getDb();
  const sql = `
    UPDATE products
    SET model = ?, brand = ?, phone_type = ?, condition = ?, platform = ?, price = ?,
        price_to_bill = ?,
        initial_10pct = ?, initial_20pct = ?, initial_20_nsc = ?,
        initial_30pct = ?, initial_30_nsc = ?,
        initial_40pct = ?, initial_45pct = ?, initial_50pct = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  _run(db, sql, [
    r.model, r.brand || null, r.phoneType || r.phone_type, r.condition || 'new', r.platform, r.price,
    r.priceToBill ?? r.price_to_bill ?? null,
    r.initial10pct ?? r.initial_10pct ?? null, r.initial20pct ?? r.initial_20pct ?? null, r.initial20nsc ?? r.initial_20_nsc ?? null,
    r.initial30pct ?? r.initial_30pct ?? null, r.initial30nsc ?? r.initial_30_nsc ?? null,
    r.initial40pct ?? r.initial_40pct ?? null, r.initial45pct ?? r.initial_45pct ?? null, r.initial50pct ?? r.initial_50pct ?? null,
    id
  ]);
}

async function deleteProduct(id) {
  const db = await getDb();
  _run(db, 'DELETE FROM products WHERE id = ?', [id]);
}

async function getAllSessions() {
  const db = await getDb();
  return _all(db, 'SELECT * FROM sessions ORDER BY updated_at DESC').map(rowToSession);
}

async function deleteSession(phoneNumber) {
  const db = await getDb();
  _run(db, 'DELETE FROM sessions WHERE phone_number = ?', [phoneNumber]);
}

async function getStats() {
  const db = await getDb();
  const totalProductsRow = _get(db, 'SELECT COUNT(*) as count FROM products');
  const totalProducts = totalProductsRow ? totalProductsRow.count : 0;
  
  const totalSessionsRow = _get(db, 'SELECT COUNT(*) as count FROM sessions');
  const totalSessions = totalSessionsRow ? totalSessionsRow.count : 0;
  
  const handedOffLeadsRow = _get(db, 'SELECT COUNT(*) as count FROM sessions WHERE is_handed_off = 1');
  const handedOffLeads = handedOffLeadsRow ? handedOffLeadsRow.count : 0;
  
  const sessionsByState = _all(db, 'SELECT state, COUNT(*) as count FROM sessions GROUP BY state');
  const productsByBrand = _all(db, 'SELECT brand, COUNT(*) as count FROM products WHERE brand IS NOT NULL AND brand != \'\' GROUP BY brand ORDER BY count DESC LIMIT 5');
  const productsByPlatform = _all(db, 'SELECT platform, COUNT(*) as count FROM products GROUP BY platform');
  
  return {
    totalProducts,
    totalSessions,
    handedOffLeads,
    sessionsByState,
    productsByBrand,
    productsByPlatform
  };
}

async function getLowestInitialPaymentProducts(phoneType, modelQuery = null) {
  const db = await getDb();
  let sql = `
    SELECT *, COALESCE(initial_10pct, initial_20pct, initial_30pct) AS lowest_initial_val
    FROM products
    WHERE phone_type = ?
      AND platform NOT IN ('android_contado', 'iphone_contado', 'addi_sistecredito', 'banco_bogota')
      AND lowest_initial_val IS NOT NULL
      AND lowest_initial_val > 0
  `;
  const params = [phoneType];

  if (modelQuery) {
    const cleanQuery = modelQuery.trim().replace(/\s+/g, '%');
    sql += " AND UPPER(model) LIKE UPPER(?)";
    params.push(`%${cleanQuery}%`);
  }

  sql += " ORDER BY lowest_initial_val ASC LIMIT 5";
  return _all(db, sql, params).map(rowToProduct);
}

module.exports = {
  bulkUpsertProducts,
  clearPlatform,
  findByPlatform,
  findByPhoneTypeAndPlatform,
  searchByModel,
  getLowestInitialPaymentProducts,
  getOrCreateSession,
  saveSession,
  getAllProducts,
  countProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllSessions,
  deleteSession,
  getStats,
};
