import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { convert, exchangeRate, normalizeCode } from '../../domain/currency.js';
import { RATES_SOURCE, type RatesProvider } from '../../services/moneyconvert.js';
import { NETWORK_READ_ANNOTATIONS } from '../annotations.js';
import { currencyCode } from './currency-code.js';

/** Tool name, as clients invoke it. */
export const CONVERT_CURRENCY = 'convert_currency';

const InputSchema = z.object({
  amount: z
    .number()
    .nonnegative()
    .describe('Importe que se quiere convertir, en la divisa `from`.'),
  from: currencyCode('Código ISO 4217 de la divisa de origen (p. ej. EUR).'),
  to: currencyCode('Código ISO 4217 de la divisa de destino (p. ej. MXN).'),
});

const OutputSchema = z.object({
  amount: z.number().describe('Importe de origen.'),
  from: z.string().describe('Código de la divisa de origen.'),
  to: z.string().describe('Código de la divisa de destino.'),
  result: z.number().describe('Importe convertido, en la divisa `to` y sin redondear.'),
  rate: z.number().describe('Tasa aplicada: cuántas unidades de `to` vale 1 unidad de `from`.'),
  updatedAt: z.string().describe('Fecha y hora (ISO 8601) de las tasas de cambio.'),
  source: z.string().describe('Origen de los datos.'),
});

/** Registers `convert_currency`: an amount of one currency expressed in another. */
export function registerConvertCurrency(server: McpServer, rates: RatesProvider): void {
  server.registerTool(
    CONVERT_CURRENCY,
    {
      title: 'Convertir entre divisas',
      description:
        'Convierte un importe de la divisa `from` a la divisa `to` con la tasa de cambio actual. ' +
        'Las divisas se indican con su código ISO 4217 (EUR, USD, MXN…); la lista completa está ' +
        'en el recurso calc://currencies. Si un código no existe, responde con el error UNKNOWN_CURRENCY.',
      inputSchema: InputSchema,
      outputSchema: OutputSchema,
      annotations: NETWORK_READ_ANNOTATIONS,
    },
    async ({ amount, from, to }) => {
      const table = await rates.getRates();
      const result = {
        amount,
        from: normalizeCode(from),
        to: normalizeCode(to),
        result: convert(table, amount, from, to),
        rate: exchangeRate(table, from, to),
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
