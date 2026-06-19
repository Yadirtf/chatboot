'use strict';

require('dotenv').config();
const path = require('path');
const { importExcel } = require('../src/infrastructure/excel/ExcelImporter');

const EXCEL_PATH = process.env.EXCEL_PATH || './data/PRECIOS_INVENTARIO.xlsx';
const absPath    = path.resolve(EXCEL_PATH);

console.log('╔══════════════════════════════════════════════════╗');
console.log('║  Importador de Excel → SQLite                   ║');
console.log('╚══════════════════════════════════════════════════╝');
console.log(`\nArchivo: ${absPath}\n`);

(async () => {
  try {
    const stats = await importExcel(absPath);

    console.log('✅ Importación completada:\n');
    for (const [platform, count] of Object.entries(stats.byPlatform)) {
      const pad = platform.padEnd(25);
      console.log(`   ${pad} → ${count} productos`);
    }
    console.log(`\n   ${'TOTAL'.padEnd(25)} → ${stats.total} productos\n`);
    console.log('Base de datos actualizada correctamente 🎉');
  } catch (err) {
    console.error('\n❌ Error durante la importación:');
    console.error(err.message);
    process.exit(1);
  }
})();

