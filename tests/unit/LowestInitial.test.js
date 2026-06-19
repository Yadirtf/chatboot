'use strict';

const Product = require('../../src/domain/entities/Product');
const Platform = require('../../src/domain/enums/Platform');

describe('Product.getLowestInitial', () => {
  test('debe retornar la cuota del 10% para Credimovil si existe', () => {
    const prod = new Product({
      model: 'Redmi A5',
      platform: Platform.CREDIMOVIL,
      price: 630000,
      initial10pct: 63000,
      initial30pct: 189000,
      initial50pct: 315000,
    });
    const lowest = prod.getLowestInitial();
    expect(lowest).toEqual({ pct: 10, val: 63000 });
  });

  test('debe retornar la cuota del 20% para Uno+1 en iPhone si existe', () => {
    const prod = new Product({
      model: 'iPhone 11',
      platform: Platform.UNO_MAS_UNO,
      price: 1800000,
      initial20pct: 360000,
      initial30pct: 540000,
    });
    const lowest = prod.getLowestInitial();
    expect(lowest).toEqual({ pct: 20, val: 360000 });
  });

  test('debe retornar la cuota del 30% si es la única disponible', () => {
    const prod = new Product({
      model: 'Xiaomi Poco',
      platform: Platform.KREDIYA,
      price: 1200000,
      initial30pct: 360000,
    });
    const lowest = prod.getLowestInitial();
    expect(lowest).toEqual({ pct: 30, val: 360000 });
  });

  test('debe retornar null si no hay cuotas iniciales configuradas', () => {
    const prod = new Product({
      model: 'Samsung Contado',
      platform: Platform.ANDROID_CONTADO,
      price: 1500000,
    });
    const lowest = prod.getLowestInitial();
    expect(lowest).toBeNull();
  });
});
