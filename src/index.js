'use strict';

require('dotenv').config();
const { app, PORT } = require('./interfaces/http/server');

app.listen(PORT, () => {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log(`║  ${(process.env.BUSINESS_NAME || 'ChatBot WhatsApp').padEnd(44)} ║`);
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`\n✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📡 Webhook listo en http://localhost:${PORT}/webhook`);
  console.log('\nPara pruebas locales usa ngrok:');
  console.log('  ngrok http ' + PORT);
  console.log('\nPresiona Ctrl+C para detener.\n');
});
