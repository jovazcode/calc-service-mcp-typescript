import { describe, expect, it } from 'vitest';
import { CalculatorError } from '../../src/domain/calculator-error.js';
import {
  convert,
  currencyName,
  exchangeRate,
  listCurrencies,
  normalizeCode,
} from '../../src/domain/currency.js';
import { RATE_TABLE } from '../fixtures/rates.js';

describe('normalizeCode', () => {
  it('trims and upper-cases the code', () => {
    expect(normalizeCode(' mxn ')).toBe('MXN');
  });
});

describe('currencyName', () => {
  it.each([
    ['EUR', 'euro'],
    ['mxn', 'peso mexicano'],
    ['USD', 'dólar estadounidense'],
  ])('names %s in Spanish: %s', (code, name) => {
    expect(currencyName(code)).toBe(name);
  });

  it('falls back to the code when Intl has no name for it', () => {
    expect(currencyName('btc')).toBe('BTC');
  });

  it('falls back to the code when Intl rejects it', () => {
    expect(currencyName('DOLARBLUE')).toBe('DOLARBLUE');
  });
});

describe('exchangeRate', () => {
  it('is the table rate when converting from the base', () => {
    expect(exchangeRate(RATE_TABLE, 'USD', 'EUR')).toBe(0.93424228);
  });

  it('is the inverse when converting to the base', () => {
    expect(exchangeRate(RATE_TABLE, 'EUR', 'USD')).toBeCloseTo(1.070386, 6);
  });

  it('crosses two currencies through the base', () => {
    // 1 MXN = 0.93424228 / 19.91034792 EUR
    expect(exchangeRate(RATE_TABLE, 'MXN', 'EUR')).toBeCloseTo(0.046922, 6);
    expect(exchangeRate(RATE_TABLE, 'MXN', 'EUR')).toBe(0.93424228 / 19.91034792);
  });

  it('is 1 for the same currency', () => {
    expect(exchangeRate(RATE_TABLE, 'JPY', 'JPY')).toBe(1);
  });

  it('accepts codes in any case and with spaces', () => {
    expect(exchangeRate(RATE_TABLE, ' usd', 'eur ')).toBe(0.93424228);
  });

  it('handles currencies that are not ISO 4217', () => {
    expect(exchangeRate(RATE_TABLE, 'USD', 'DOLARBLUE')).toBe(1695);
    expect(exchangeRate(RATE_TABLE, 'BTC', 'USD')).toBeCloseTo(43917.435, 2);
  });

  it.each([
    ['XYZ', 'EUR'],
    ['EUR', 'XYZ'],
  ])('rejects an unknown currency (%s → %s)', (from, to) => {
    expect(() => exchangeRate(RATE_TABLE, from, to)).toThrow(CalculatorError);
    expect(() => exchangeRate(RATE_TABLE, from, to)).toThrow(
      'UNKNOWN_CURRENCY: No existe la divisa XYZ. Consulta las disponibles en calc://currencies.',
    );
  });
});

describe('convert', () => {
  it('multiplies the amount by the exchange rate', () => {
    // 100 EUR = 100 * 19.91034792 / 0.93424228 MXN
    expect(convert(RATE_TABLE, 100, 'EUR', 'MXN')).toBeCloseTo(2131.1761, 4);
  });

  it('keeps the amount for the same currency', () => {
    expect(convert(RATE_TABLE, 12.5, 'GBP', 'GBP')).toBe(12.5);
  });

  it('converts zero to zero', () => {
    expect(convert(RATE_TABLE, 0, 'EUR', 'JPY')).toBe(0);
  });

  it('rejects a result that overflows', () => {
    expect(() => convert(RATE_TABLE, Number.MAX_VALUE, 'BTC', 'DOLARBLUE')).toThrow(
      /^NON_FINITE_RESULT/,
    );
  });
});

describe('listCurrencies', () => {
  it('lists every currency sorted by code, with its name', () => {
    expect(listCurrencies(RATE_TABLE)).toEqual([
      { code: 'BTC', name: 'BTC' },
      { code: 'DOLARBLUE', name: 'DOLARBLUE' },
      { code: 'EUR', name: 'euro' },
      // The exact names of these come from the ICU data of each Node version.
      { code: 'GBP', name: expect.stringContaining('libra') },
      { code: 'JPY', name: expect.stringContaining('yen') },
      { code: 'MXN', name: 'peso mexicano' },
      { code: 'USD', name: 'dólar estadounidense' },
      { code: 'XAU', name: expect.any(String) },
    ]);
  });
});
