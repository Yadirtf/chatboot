'use strict';

const repo     = require('../../infrastructure/db/SqliteRepository');

/**
 * Caso de uso: buscar un modelo específico por nombre en todas las plataformas.
 *
 * @param {object} params
 * @param {string} params.query      - Texto del modelo a buscar
 * @param {string} [params.platform] - Filtrar por plataforma (opcional)
 * @returns {Product[]}
 */
async function searchPhoneByName({ query, platform = null }) {
  if (!query || query.trim().length < 2) return [];
  return repo.searchByModel(query.trim(), platform);
}

module.exports = { searchPhoneByName };
