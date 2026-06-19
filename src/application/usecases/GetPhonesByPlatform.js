'use strict';

const repo = require('../../infrastructure/db/SqliteRepository');

/**
 * Caso de uso: obtener productos filtrados por plataforma y tipo de teléfono.
 *
 * @param {object} params
 * @param {string} params.platform   - Valor de Platform enum
 * @param {string} [params.phoneType] - 'android' | 'iphone'
 * @param {string} [params.condition] - 'new' | 'open_box'
 * @param {number} [params.page]      - Página (cada 10 resultados)
 * @returns {{ products: Product[], total: number, hasMore: boolean }}
 */
async function getPhonesByPlatform({ platform, phoneType = null, condition = null, page = 1 }) {
  const PAGE_SIZE = 10;

  let products = phoneType
    ? await repo.findByPhoneTypeAndPlatform(phoneType, platform, condition)
    : await repo.findByPlatform(platform, condition);

  const total   = products.length;
  const start   = (page - 1) * PAGE_SIZE;
  const paged   = products.slice(start, start + PAGE_SIZE);
  const hasMore = start + PAGE_SIZE < total;

  return { products: paged, total, hasMore, page };
}

module.exports = { getPhonesByPlatform };
