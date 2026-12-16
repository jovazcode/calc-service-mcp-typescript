import type { RateTable } from '../../src/domain/currency.js';

/** Extract of a real answer of the moneyconvert.net API (2026-12-16). */
export const API_RESPONSE = {
  base: 'USD',
  disclaimer: 'Usage subject to terms: https://moneyconvert.net/company/terms/',
  license: 'https://moneyconvert.net/company/license/',
  rates: {
    BTC: 0.00002277,
    DOLARBLUE: 1695,
    EUR: 0.93424228,
    GBP: 0.78354016,
    JPY: 162.08245499,
    MXN: 19.91034792,
    USD: 1,
    XAU: 0.00027339,
  },
  source: 'FEX',
  ts: '2026-12-16T11:38:01.081837Z',
} as const;

/** The table the provider builds from {@link API_RESPONSE}. */
export const RATE_TABLE: RateTable = {
  base: API_RESPONSE.base,
  rates: API_RESPONSE.rates,
  updatedAt: API_RESPONSE.ts,
};
