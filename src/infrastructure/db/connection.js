'use strict';

const path    = require('path');
const fs      = require('fs');
const initSqlJs = require('sql.js');
require('dotenv').config();

const DB_PATH     = process.env.DB_PATH || './data/database.sqlite';
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let _db    = null;
let _dirty = false;

/**
 * Inicializa y devuelve la instancia de sql.js Database.
 * Carga desde archivo si existe, crea nuevo si no.
 * @returns {Promise<import('sql.js').Database>}
 */
async function getDb() {
  if (_db) return _db;

  const SQL = await initSqlJs();

  // Crear directorio si no existe
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Cargar DB existente o crear nueva
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }

  // Aplicar schema (CREATE TABLE IF NOT EXISTS es idempotente)
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  _db.run(schema);

  return _db;
}

/**
 * Persiste el estado actual de la DB en disco.
 */
function saveDb() {
  if (!_db) return;
  const data = _db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

module.exports = { getDb, saveDb };
