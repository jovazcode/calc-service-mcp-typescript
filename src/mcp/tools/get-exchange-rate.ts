import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { currencyName, exchangeRate, normalizeCode } from '../../domain/currency.js';
import { RATES_SOURCE, type RatesProvider } from '../../services/moneyconvert.js';
import { NETWORK_READ_ANNOTATIONS } from '../annotations.js';
import { currencyCode } from './currency-code.js';

/** Tool name, as clients invoke it. */
export const GET_EXCHANGE_RATE = 'get_exchange_rate';

/** Currency a value is expressed in when the caller names none. */
export const DEFAULT_BASE = 'EUR';

const InputSchema = z.object({
  currency: currencyCode(
    'Código ISO 4217 de la divisa cuyo valor se quiere conocer (p. ej. USD, MXN, JPY).',
  ),
  base: currencyCode(
    'Código de la divisa en la que se expresa el valor. Por defecto, EUR.',
  ).default(DEFAULT_BASE),
});

const OutputSchema = z.object({
  currency: z.string().describe('Código de la divisa consultada.'),
  currencyName: z.string().describe('Nombre de la divisa consultada.'),
  base: z.string().describe('Código de la divisa en la que se expresa el valor.'),
  baseName: z.string().describe('Nombre de la divisa en la que se expresa el valor.'),
  rate: z.number().describe('Cuántas unidades de `base` vale 1 unidad de `currency`.'),
  updatedAt: z.string().describe('Fecha y hora (ISO 8601) de las tasas de cambio.'),
  source: z.string().describe('Origen de los datos.'),
});

/** Registers `get_exchange_rate`: the current value of one currency in another. */
export function registerGetExchangeRate(server: McpServer, rates: RatesProvider): void {
  server.registerTool(
    GET_EXCHANGE_RATE,
    {
      title: 'Valor actual de una divisa',
      description:
        'Devuelve el valor actual de una divisa: cuántas unidades de `base` (por defecto EUR) vale ' +
        '1 unidad de `currency`. Las divisas se indican con su código ISO 4217 (USD, MXN, JPY…); ' +
        'la lista completa está en el recurso calc://currencies. ' +
        'Si un código no existe, responde con el error UNKNOWN_CURRENCY.',
      inputSchema: InputSchema,
      outputSchema: OutputSchema,
      annotations: NETWORK_READ_ANNOTATIONS,
    },
    async ({ currency, base }) => {
      const table = await rates.getRates();
      const result = {
        currency: normalizeCode(currency),
        currencyName: currencyName(currency),
        base: normalizeCode(base),
        baseName: currencyName(base),
        rate: exchangeRate(table, currency, base),
        updatedAt: table.updatedAt,
        source: RATES_SOURCE,
      };
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
        structuredContent: result,
      };
    },
  );
}
