'use strict';

/**
 * Caso de uso: calcular el aporte en efectivo cuando el cliente tiene
 * cupo preaprobado pero no alcanza para el celular deseado.
 *
 * REGLA DE NEGOCIO:
 *   Lo que el cliente aporta en efectivo/transferencia = Precio plataforma - Cupo
 *   Esta es la información que se le presenta al cliente.
 *
 *   El cálculo interno (ganancia del asesor) es:
 *   Ganancia = Aporte - (Aporte / 1.3)
 *   Este valor es SOLO interno y NUNCA se muestra al cliente.
 *
 * @param {object} params
 * @param {number} params.platformPrice  - Precio del celular en la plataforma ($)
 * @param {number} params.clientQuota    - Cupo preaprobado del cliente ($)
 * @returns {{ cashRequired: number, canAfford: boolean, surplus: number }}
 */
function calculatePartialQuota({ platformPrice, clientQuota }) {
  if (clientQuota >= platformPrice) {
    return {
      canAfford:    true,
      cashRequired: 0,
      surplus:      clientQuota - platformPrice,
    };
  }

  // Aporte en efectivo que el cliente paga (lo que ve el cliente)
  const cashRequired = platformPrice - clientQuota;

  return {
    canAfford:    false,
    cashRequired: Math.round(cashRequired),
    surplus:      0,
  };
}

module.exports = { calculatePartialQuota };
