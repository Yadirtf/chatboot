'use strict';

const { getDb } = require('./src/infrastructure/db/connection');

async function run() {
  const db = await getDb();
  console.log('Database connected.');
  
  const stmt = db.prepare("SELECT * FROM products WHERE UPPER(model) LIKE '%S22%' OR UPPER(model) LIKE '%PIXEL%' OR UPPER(model) LIKE '%ONEPLUS%'");
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  
  console.log('Results count:', rows.length);
  console.log(JSON.stringify(rows, null, 2));
}

run().catch(console.error);
