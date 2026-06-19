'use strict';

/**
 * Entidad de dominio: Producto (celular).
 * Representa un celular con su precio y plataforma de venta.
 */
class Product {
  constructor({
    id,
    model,
    brand,
    phoneType,
    condition = 'new',
    platform,
    price,
    priceToBill = null,
    initial10pct = null,
    initial20pct = null,
    initial20nsc = null,
    initial30pct = null,
    initial30nsc = null,
    initial40pct = null,
    initial45pct = null,
    initial50pct = null,
  }) {
    this.id = id;
    this.model = model;
    this.brand = brand;
    this.phoneType = phoneType;
    this.condition = condition;
    this.platform = platform;
    this.price = price;
    this.priceToBill = priceToBill;
    this.initial10pct = initial10pct;
    this.initial20pct = initial20pct;
    this.initial20nsc = initial20nsc;
    this.initial30pct = initial30pct;
    this.initial30nsc = initial30nsc;
    this.initial40pct = initial40pct;
    this.initial45pct = initial45pct;
    this.initial50pct = initial50pct;
  }

  /**
   * Devuelve el precio de cuota inicial para un porcentaje dado.
   * @param {number} pct - 10, 20, 30, 40, 45 o 50
   * @returns {number|null}
   */
  getInitialByPct(pct) {
    const map = {
      10: this.initial10pct,
      20: this.initial20pct,
      30: this.initial30pct,
      40: this.initial40pct,
      45: this.initial45pct,
      50: this.initial50pct,
    };
    return map[pct] ?? null;
  }

  /**
   * Devuelve la cuota inicial más baja disponible para este producto y su porcentaje.
   * @returns {{ pct: number, val: number }|null}
   */
  getLowestInitial() {
    const options = [
      { pct: 10, val: this.initial10pct },
      { pct: 20, val: this.initial20pct },
      { pct: 30, val: this.initial30pct },
      { pct: 40, val: this.initial40pct },
      { pct: 45, val: this.initial45pct },
      { pct: 50, val: this.initial50pct },
    ].filter(o => o.val !== null && o.val > 0);

    if (options.length === 0) return null;
    options.sort((a, b) => a.val - b.val);
    return options[0];
  }

  /**
   * Formatea el precio como moneda colombiana (COP).
   * @param {number} value
   * @returns {string}
   */
  static formatCOP(value) {
    if (!value && value !== 0) return 'N/A';
    return `$${Math.round(value).toLocaleString('es-CO')}`;
  }
}

module.exports = Product;
