import * as z from 'zod/v4';
import { CalculatorError } from '../domain/calculator-error.js';
import type { RateTable } from '../domain/currency.js';

/** Endpoint with the latest rates of every currency, relative to USD. */
export const MONEYCONVERT_URL = 'https://cdn.moneyconvert.net/api/latest.json';

/** Name of the data source, as the tools report it. */
export const RATES_SOURCE = 'moneyconvert.net';

/** The API answers with `cache-control: max-age=300`. */
const DEFAULT_TTL_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 5000;

/** The part of the API response the server uses. */
const ResponseSchema = z.object({
  base: z.string(),
  ts: z.string(),
  rates: z.record(z.string(), z.number().positive()),
});

/** Source of exchange rates. Tools depend on this, so tests can replace the network. */
export interface RatesProvider {
  /** Returns the current rates; fails with `RATES_UNAVAILABLE`. */
  getRates(): Promise<RateTable>;
}

/** Options of {@link createMoneyConvertProvider}; tests replace `fetch` and `now`. */
export interface MoneyConvertOptions {
  fetch?: typeof globalThis.fetch;
  now?: () => number;
  url?: string;
  ttlMs?: number;
}

/**
 * Builds a {@link RatesProvider} backed by the moneyconvert.net API.
 *
 * It keeps the last table for `ttlMs` (5 minutes, like the API's own cache
 * header). When a refresh fails it keeps serving the previous table, whose
 * `updatedAt` tells how old it is, and only fails with `RATES_UNAVAILABLE`
 * when it has none.
 */
export function createMoneyConvertProvider(options: MoneyConvertOptions = {}): RatesProvider {
  const {
    fetch = globalThis.fetch,
    now = Date.now,
    url = MONEYCONVERT_URL,
    ttlMs = DEFAULT_TTL_MS,
  } = options;
  let cached: { table: RateTable; fetchedAt: number } | undefined;

  async function download(): Promise<RateTable> {
    const response = await fetch(url, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const parsed = ResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new Error('unexpected response format');
    }
    return { base: parsed.data.base, rates: parsed.data.rates, updatedAt: parsed.data.ts };
  }

  return {
    async getRates() {
      if (cached && now() - cached.fetchedAt < ttlMs) {
        return cached.table;
      }
      try {
        cached = { table: await download(), fetchedAt: now() };
      } catch (error) {
        if (!cached) {
          throw new CalculatorError(
            'RATES_UNAVAILABLE',
            `No se han podido obtener las tasas de cambio de ${RATES_SOURCE} (${String(error)}).`,
          );
        }
        console.error(
          `${RATES_SOURCE}: refresh failed, serving rates of ${cached.table.updatedAt}:`,
          error,
        );
      }
      return cached.table;
    },
  };
}
