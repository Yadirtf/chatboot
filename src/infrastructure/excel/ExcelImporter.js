'use strict';

const XLSX    = require('xlsx');
const path    = require('path');
const repo    = require('../db/SqliteRepository');
const Platform = require('../../domain/enums/Platform');
const { saveDb } = require('../db/connection');

/**
 * Lee el archivo PRECIOS_INVENTARIO.xlsx y carga todos los productos
 * en la base de datos SQLite.
 *
 * Las hojas procesadas son:
 *   1. ANDROID CONTADO
 *   2. KREDIYA-PAYJOY
 *   3. SISTECREDITO ADDI
 *   4. BANCO_BOGOTA-CONFIAMOS
 *   5. CREDIMOVIL
 *   6. UNO+1
 *   7. IPHONE CONTADO
 *
 * @param {string} excelPath - Ruta absoluta al archivo .xlsx
 * @returns {{ total: number, byPlatform: Object }}
 */
async function importExcel(excelPath) {
  const wb = XLSX.readFile(excelPath);
  const stats = { total: 0, byPlatform: {} };

  await _importAndroidContado(wb, stats, false);
  await _importKrediyaPayjoy(wb, stats, false);
  await _importSistecreditoAddi(wb, stats, false);
  await _importBancoBogota(wb, stats, false);
  await _importCredimovil(wb, stats, false);
  await _importUnoMasUno(wb, stats, false);
  await _importIphoneContado(wb, stats, false);

  saveDb();

  return stats;
}

// ─────────────────────────────────────────────────────────────────
// 1. ANDROID CONTADO
//    Columnas: REFERENCIA EQUIPO | PRECIO PUBLICO
// ─────────────────────────────────────────────────────────────────
async function _importAndroidContado(wb, stats, autoSave = true) {
  const platform = Platform.ANDROID_CONTADO;
  const rows = _getRows(wb, 'ANDROID CONTADO');
  await repo.clearPlatform(platform, autoSave);

  const records = [];
  for (const row of rows) {
    const model = _str(row[0]);
    const price = _num(row[1]);
    if (!model || !price) continue;

    records.push(_baseRow({
      model, price, platform,
      phoneType: 'android',
    }));
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// 2. KREDIYA y PAYJOY  (misma hoja, mismos precios)
//    Cols: REFERENCIA | PRECIO A FACTURAR | PRECIO PLATAFORMA |
//          INICIAL 30% | INICIAL 40% | INICIAL 45% | INICIAL 50%
// ─────────────────────────────────────────────────────────────────
async function _importKrediyaPayjoy(wb, stats, autoSave = true) {
  const rows = _getRows(wb, 'KREDIYA-PAYJOY');
  await repo.clearPlatform(Platform.KREDIYA, autoSave);
  await repo.clearPlatform(Platform.PAYJOY, autoSave);

  const krediya = [];
  const payjoy  = [];

  for (const row of rows) {
    const model        = _str(row[0]);
    const priceToBill  = _num(row[1]);
    const price        = _num(row[2]);
    const ini30        = _num(row[3]);
    const ini40        = _num(row[4]);
    const ini45        = _num(row[5]);
    const ini50        = _num(row[6]);
    if (!model || !price) continue;

    const common = {
      model, price, phoneType: 'android',
      priceToBill, ini30, ini40, ini45, ini50,
    };

    krediya.push(_baseRow({ ...common, platform: Platform.KREDIYA }));
    payjoy.push(_baseRow({ ...common, platform: Platform.PAYJOY }));
  }

  await repo.bulkUpsertProducts(krediya, autoSave);
  await repo.bulkUpsertProducts(payjoy, autoSave);
  stats.byPlatform[Platform.KREDIYA] = krediya.length;
  stats.byPlatform[Platform.PAYJOY]  = payjoy.length;
  stats.total += krediya.length + payjoy.length;
}

// ─────────────────────────────────────────────────────────────────
// 3. SISTECREDITO ADDI
//    Columnas: REFERENCIA EQUIPO | PRECIO
//    Contiene tanto Android como iPhone (detectado por nombre)
// ─────────────────────────────────────────────────────────────────
async function _importSistecreditoAddi(wb, stats, autoSave = true) {
  const platform = Platform.ADDI_SISTECREDITO;
  const rows = _getRows(wb, 'SISTECREDITO ADDI');
  await repo.clearPlatform(platform, autoSave);

  const records = [];
  for (const row of rows) {
    const model = _str(row[0]);
    const price = _num(row[1]);
    if (!model || !price) continue;

    const { phoneType, condition } = _detectPhoneType(model);
    records.push(_baseRow({ model, price, platform, phoneType, condition }));
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// 4. BANCO_BOGOTA-CONFIAMOS
//    Columnas: REFERENCIA EQUIPO | VALOR VENTA PLATAFORMA
// ─────────────────────────────────────────────────────────────────
async function _importBancoBogota(wb, stats, autoSave = true) {
  const platform = Platform.BANCO_BOGOTA;
  const rows = _getRows(wb, 'BANCO_BOGOTA-CONFIAMOS');
  await repo.clearPlatform(platform, autoSave);

  const records = [];
  for (const row of rows) {
    const model = _str(row[0]);
    const price = _num(row[1]);
    if (!model || !price) continue;

    const { phoneType, condition } = _detectPhoneType(model);
    records.push(_baseRow({ model, price, platform, phoneType, condition }));
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// 5. CREDIMOVIL
//    Cols: REFERENCIA | PRECIO PLATAFORM | 10% | 20% | 30% | 40% | 50%
// ─────────────────────────────────────────────────────────────────
async function _importCredimovil(wb, stats, autoSave = true) {
  const platform = Platform.CREDIMOVIL;
  const rows = _getRows(wb, 'CREDIMOVIL');
  await repo.clearPlatform(platform, autoSave);

  const records = [];
  for (const row of rows) {
    const model  = _str(row[0]);
    const price  = _num(row[1]);
    const ini10  = _num(row[2]);
    const ini20  = _num(row[3]);
    const ini30  = _num(row[4]);
    const ini40  = _num(row[5]);
    const ini50  = _num(row[6]);
    if (!model || !price) continue;

    records.push(_baseRow({
      model, price, platform, phoneType: 'android',
      ini10, ini20, ini30, ini40, ini50,
    }));
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// 6. UNO+1 (solo iPhone)
//    Cols: REFERENCIA | (vacía) | PRECIO PLATAFORMA |
//          INICIAL 20 | 20 NSC | INICIAL 30 | 30 NSC
// ─────────────────────────────────────────────────────────────────
async function _importUnoMasUno(wb, stats, autoSave = true) {
  const platform = Platform.UNO_MAS_UNO;
  const rows = _getRows(wb, 'UNO+1');
  await repo.clearPlatform(platform, autoSave);

  const records = [];
  for (const row of rows) {
    const model    = _str(row[0]);
    const price    = _num(row[2]);   // col índice 2 = PRECIO PLATAFORMA
    const ini20    = _num(row[3]);   // INICIAL 20
    const ini20nsc = _num(row[4]);   // 20 NSC (interno)
    const ini30    = _num(row[5]);   // INICIAL 30
    const ini30nsc = _num(row[6]);   // 30 NSC (interno)
    if (!model || !price) continue;

    records.push(_baseRow({
      model, price, platform, phoneType: 'iphone',
      ini20, ini20nsc, ini30, ini30nsc,
    }));
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// 7. IPHONE CONTADO
//    La hoja tiene dos bloques side-by-side:
//      Cols 0-2: Seminuevo (MODELO | DETALLES | PRECIO)
//      Cols 4-6: Nuevo     (MODELO | DETALLES | PRECIO)
//    El bloque se repite a partir de la fila 49 (actualización de precios)
//    Solo tomamos el ÚLTIMO bloque (precio más reciente).
// ─────────────────────────────────────────────────────────────────
async function _importIphoneContado(wb, stats, autoSave = true) {
  const platform = Platform.IPHONE_CONTADO;
  const ws   = wb.Sheets['IPHONE CONTADO'];
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  await repo.clearPlatform(platform, autoSave);

  const records = [];

  // Encontrar los bloques de encabezado (filas con "MODELO" en col 0)
  const headerRows = data
    .map((row, i) => ({ row, i }))
    .filter(({ row }) => _str(row[0]).toUpperCase() === 'MODELO');

  // Tomar solo el ÚLTIMO bloque (precios más recientes)
  const lastHeader = headerRows[headerRows.length - 1];
  if (!lastHeader) return;

  const startRow = lastHeader.i + 1;

  for (let i = startRow; i < data.length; i++) {
    const row = data[i];

    // Bloque Seminuevo (cols 0, 1, 2)
    const modelSemi  = _str(row[0]);
    const detailSemi = _str(row[1]);
    const priceSemi  = _num(row[2]);
    if (modelSemi && priceSemi) {
      records.push(_baseRow({
        model:     `${modelSemi}${detailSemi ? ' ' + detailSemi : ''}`.trim(),
        price:     priceSemi,
        platform,
        phoneType: 'iphone',
        condition: 'open_box',
      }));
    }

    // Bloque Nuevo (cols 4, 5, 6)
    const modelNew  = _str(row[4]);
    const detailNew = _str(row[5]);
    const priceNew  = _num(row[6]);
    if (modelNew && priceNew) {
      records.push(_baseRow({
        model:     `${modelNew}${detailNew ? ' ' + detailNew : ''}`.trim(),
        price:     priceNew,
        platform,
        phoneType: 'iphone',
        condition: 'new',
      }));
    }
  }

  await repo.bulkUpsertProducts(records, autoSave);
  stats.byPlatform[platform] = records.length;
  stats.total += records.length;
}

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Lee una hoja del libro y devuelve filas como arrays, saltando
 * la primera fila (cabecera) y las filas vacías.
 */
function _getRows(wb, sheetName) {
  const ws   = wb.Sheets[sheetName];
  if (!ws) throw new Error(`Hoja no encontrada: "${sheetName}"`);
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  return data.slice(1).filter(row => row.some(c => c !== ''));
}

/** Convierte a string limpio o vacío. */
function _str(val) {
  return String(val ?? '').replace(/\s+/g, ' ').trim();
}

/** Convierte a número o null si no es válido. */
function _num(val) {
  const n = Number(val);
  return isFinite(n) && n > 0 ? n : null;
}

/**
 * Detecta si el modelo es iPhone o Android por el nombre.
 * También detecta si es Open Box.
 */
function _detectPhoneType(model) {
  const upper = model.toUpperCase();
  const isIphone = upper.includes('IPHONE');
  // Regex flexible: detecta "OB" o "OPEN BOX" con límites de palabra, comas, guiones o precedidos por números pegados (ej. 128OB)
  const isOpenBox = /(?:^|[\s,\-\d])(OB|OPEN\s+BOX)(?:$|[\s,\-])/i.test(model);
  return {
    phoneType: isIphone ? 'iphone' : 'android',
    condition: isOpenBox ? 'open_box' : 'new',
  };
}

/**
 * Detecta la marca a partir del nombre del modelo.
 */
function _detectBrand(model) {
  const upper = model.toUpperCase();
  const brands = ['SAMSUNG', 'APPLE', 'IPHONE', 'XIAOMI', 'REDMI', 'INFINIX',
                  'HONOR', 'OPPO', 'REALME', 'TECNO', 'MOTOROLA', 'HUAWEI'];
  for (const b of brands) {
    if (upper.includes(b)) {
      return b === 'IPHONE' ? 'Apple' : _capitalize(b);
    }
  }
  return null;
}

function _capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Construye el objeto base para insertar en la DB.
 */
function _baseRow({
  model, price, platform, phoneType = null, condition = null,
  priceToBill = null,
  ini10 = null, ini20 = null, ini20nsc = null,
  ini30 = null, ini30nsc = null,
  ini40 = null, ini45 = null, ini50 = null,
}) {
  const detected = _detectPhoneType(model);
  return {
    model:          model,
    brand:          _detectBrand(model),
    phone_type:     phoneType || detected.phoneType,
    condition:      condition || detected.condition,
    platform:       platform,
    price:          price,
    price_to_bill:  priceToBill,
    initial_10pct:  ini10,
    initial_20pct:  ini20,
    initial_20_nsc: ini20nsc,
    initial_30pct:  ini30,
    initial_30_nsc: ini30nsc,
    initial_40pct:  ini40,
    initial_45pct:  ini45,
    initial_50pct:  ini50,
  };
}

module.exports = { importExcel };
