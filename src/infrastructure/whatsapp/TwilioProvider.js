'use strict';

require('dotenv').config();
const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

const FROM_NUMBER = process.env.TWILIO_WHATSAPP_NUMBER;

/**
 * Envía un mensaje de WhatsApp a través de Twilio.
 * @param {string} to      - Número destino en formato "whatsapp:+57XXXXXXXXXX"
 * @param {string} body    - Texto del mensaje
 * @returns {Promise<void>}
 */
async function sendMessage(to, body) {
  if (!body) return;

  // WhatsApp limita mensajes a 4096 caracteres
  const chunks = _splitMessage(body, 4000);

  for (const chunk of chunks) {
    await client.messages.create({
      from: FROM_NUMBER,
      to,
      body: chunk,
    });
  }
}

/**
 * Extrae el número de teléfono y el texto de una request de Twilio.
 * @param {import('express').Request} req
 * @returns {{ from: string, body: string }}
 */
function parseIncoming(req) {
  return {
    from: req.body.From || '',
    body: (req.body.Body || '').trim(),
  };
}

/**
 * Valida que la solicitud venga de Twilio.
 * @param {import('express').Request} req
 * @returns {boolean}
 */
function validateRequest(req) {
  const authToken  = process.env.TWILIO_AUTH_TOKEN;
  const signature  = req.headers['x-twilio-signature'] || '';
  const url        = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  return twilio.validateRequest(authToken, signature, url, req.body);
}

/** Divide un mensaje largo en fragmentos sin cortar palabras. */
function _splitMessage(text, maxLen) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    let end = start + maxLen;
    if (end < text.length) {
      const lastSpace = text.lastIndexOf('\n', end);
      if (lastSpace > start) end = lastSpace;
    }
    chunks.push(text.slice(start, end).trim());
    start = end;
  }
  return chunks;
}

module.exports = { sendMessage, parseIncoming, validateRequest };
