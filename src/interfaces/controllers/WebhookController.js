'use strict';

const { processMessage }  = require('../../application/conversation/FlowEngine');
const { sendMessage, parseIncoming } = require('../../infrastructure/whatsapp/TwilioProvider');

/**
 * Controlador del webhook de WhatsApp (Twilio).
 * Recibe el mensaje, lo procesa con el FlowEngine y envía la respuesta.
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 */
async function handleWebhook(req, res) {
  // Responder 200 inmediatamente (Twilio requiere respuesta rápida)
  res.status(200).send('');

  const { from, body } = parseIncoming(req);

  if (!from || !body) return;

  console.log(`[IN]  ${from}: ${body.substring(0, 80)}${body.length > 80 ? '...' : ''}`);

  try {
    const response = await processMessage(from, body);

    if (response) {
      console.log(`[OUT] ${from}: ${response.substring(0, 80)}${response.length > 80 ? '...' : ''}`);
      await sendMessage(from, response);
    }
  } catch (err) {
    console.error(`[WebhookController] Error:`, err);
    try {
      await sendMessage(from, '⚠️ Ocurrió un error. Por favor intenta de nuevo en un momento.');
    } catch (fallbackErr) {
      console.error(`[WebhookController] Error enviando mensaje de error fallback:`, fallbackErr.message);
    }
  }
}

module.exports = { handleWebhook };
