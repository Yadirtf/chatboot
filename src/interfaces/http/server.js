'use strict';

require('dotenv').config();
const express = require('express');
const path = require('path');
const { handleWebhook } = require('../controllers/WebhookController');
const adminRouter = require('./routes/admin');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares ──────────────────────────────────────────────────
app.use(express.urlencoded({ extended: false, limit: '10mb' })); // Twilio envía form-encoded
app.use(express.json({ limit: '10mb' }));

// ── Rutas ────────────────────────────────────────────────────────

// Health check
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: `${process.env.BUSINESS_NAME || 'ChatBot'} WhatsApp`,
    timestamp: new Date().toISOString(),
  });
});

// Webhook de Twilio (POST)
app.post('/webhook', handleWebhook);

// API de Administración
app.use('/api/admin', adminRouter);

// Servir archivos estáticos del panel de control
const adminDistPath = path.resolve(__dirname, '../../../admin-ui/dist');
app.use('/admin', express.static(adminDistPath));

// Soporte para rutas SPA en React
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(adminDistPath, 'index.html'));
});

// ── 404 ──────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Error handler ────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Server] Error no manejado:', err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = { app, PORT };
