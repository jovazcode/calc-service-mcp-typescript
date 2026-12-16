import { CalculatorError } from './calculator-error.js';
import { finite } from './finite.js';

/** Exchange rates at a point in time, all relative to one base currency. */
export interface RateTable {
  /** Currency the rates are relative to (`USD`). */
  base: string;
  /** Units of each currency that one unit of `base` buys, keyed by upper-case code. */
  rates: Readonly<Record<string, number>>;
  /** When the source last updated the rates (ISO 8601). */
  updatedAt: string;
}

/** A currency of a rate table, with its Spanish name. */
export interface Currency {
  code: string;
  name: string;
}

// `fallback: 'none'` makes `of()` return undefined for codes it has no name for.
const names = new Intl.DisplayNames(['es'], { type: 'currency', fallback: 'none' });

/** Returns `code` as the tables key it: trimmed and in upper case. */
export function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

/**
 * Returns the Spanish name of a currency (`EUR` → `euro`), or its normalized
 * code when there is none: cryptocurrencies (`BTC`) and the source's own
 * codes (`DOLARBLUE`), which `Intl` rejects because they are not 3 letters.
 */
export function currencyName(code: string): string {
  const normalized = normalizeCode(code);
  try {
    return names.of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}

/** Units of `code` that one unit of the table's base buys; fails with `UNKNOWN_CURRENCY`. */
function unitsPerBase(table: RateTable, code: string): number {
  const normalized = normalizeCode(code);
  const units = table.rates[normalized];
  if (units === undefined) {
    throw new CalculatorError(
      'UNKNOWN_CURRENCY',
      `No existe la divisa ${normalized}. Consulta las disponibles en calc://currencies.`,
    );
  }
  return units;
}

/** Returns how many units of `to` one unit of `from` is worth. */
export function exchangeRate(table: RateTable, from: string, to: string): number {
  return finite(unitsPerBase(table, to) / unitsPerBase(table, from));
}

/** Returns `amount` units of `from` expressed in `to`. */
export function convert(table: RateTable, amount: number, from: string, to: string): number {
  return finite(amount * exchangeRate(table, from, to));
}

/** Returns every currency of the table, sorted by code. */
export function listCurrencies(table: RateTable): Currency[] {
  return Object.keys(table.rates)
    .sort()
    .map((code) => ({ code, name: currencyName(code) }));
}
