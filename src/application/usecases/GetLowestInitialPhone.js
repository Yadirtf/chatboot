'use strict';

const repo = require('../../infrastructure/db/SqliteRepository');

/**
 * Caso de uso: obtener celulares ordenados por cuota inicial más baja para un tipo de teléfono.
 *
 * @param {object} params
 * @param {string} params.phoneType  - 'android' | 'iphone'
 * @param {string} [params.query]     - Nombre del modelo a buscar (opcional)
 * @returns {Promise<Product[]>}
 */
async function getLowestInitialPhone({ phoneType, query = null }) {
  if (!phoneType) return [];
  return repo.getLowestInitialPaymentProducts(phoneType, query);
}

module.exports = { getLowestInitialPhone };
