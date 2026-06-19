'use strict';

const { searchPhoneByName } = require('../../src/application/usecases/SearchPhoneByName');
const repo = require('../../src/infrastructure/db/SqliteRepository');

describe('Search Query Parser and Matching', () => {
  test('debe encontrar IPHONE 15 PRO filtrando la palabra "el"', async () => {
    const results = await searchPhoneByName({ query: 'el 15 pro', phoneType: 'iphone' });
    expect(results.length).toBeGreaterThan(0);
    // Todos los resultados deben ser iphone y contener '15' y 'PRO' en el modelo
    for (const prod of results) {
      expect(prod.phoneType).toBe('iphone');
      expect(prod.model.toUpperCase()).toContain('15');
      expect(prod.model.toUpperCase()).toContain('PRO');
    }
  });

  test('debe ignorar stop words y ordenar/filtrar por phoneType', async () => {
    const resultsAndroid = await searchPhoneByName({ query: 'un redmi de 15 pro', phoneType: 'android' });
    expect(resultsAndroid.length).toBeGreaterThan(0);
    for (const prod of resultsAndroid) {
      expect(prod.phoneType).toBe('android');
      expect(prod.model.toUpperCase()).toContain('15');
      expect(prod.model.toUpperCase()).toContain('PRO');
    }
  });

  test('debe retornar resultados vacíos para consultas muy cortas', async () => {
    const results = await searchPhoneByName({ query: 'a' });
    expect(results).toEqual([]);
  });

  test('debe encontrar IPHONE 16 con búsqueda por palabras clave', async () => {
    const results = await searchPhoneByName({ query: 'iphone 16 pro 256', phoneType: 'iphone' });
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].model.toUpperCase()).toContain('IPHONE 16 PRO');
    expect(results[0].model.toUpperCase()).toContain('256');
  });

  test('debe coincidir con "13 pro +" respetando el signo más', async () => {
    const results = await searchPhoneByName({ query: '13 pro +' });
    // Debe encontrar al menos IPHONE 13 PRO +
    const match = results.some(p => p.model.toUpperCase().includes('13 PRO +') || p.model.toUpperCase().includes('13 PRO+'));
    expect(match).toBe(true);
  });
});
