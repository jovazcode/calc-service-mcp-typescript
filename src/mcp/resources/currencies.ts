import type { McpServer } from '@modelcontextprotocol/server';
import { listCurrencies } from '../../domain/currency.js';
import { RATES_SOURCE, type RatesProvider } from '../../services/moneyconvert.js';

/** URI of the list of currencies, as clients see it. */
export const CURRENCIES_URI = 'calc://currencies';

const MIME_TYPE = 'application/json';

/**
 * Registers `calc://currencies`: the codes and Spanish names of every
 * currency the rates provider knows, as JSON.
 */
export function registerCurrencies(server: McpServer, rates: RatesProvider): void {
  server.registerResource(
    'currencies',
    CURRENCIES_URI,
    {
      title: 'Divisas disponibles',
      description:
        'Códigos y nombres de las divisas que aceptan get_exchange_rate y convert_currency, en JSON.',
      mimeType: MIME_TYPE,
    },
    async (uri) => {
      const table = await rates.getRates();
      const body = {
        updatedAt: table.updatedAt,
        source: RATES_SOURCE,
        currencies: listCurrencies(table),
      };
      return { contents: [{ uri: uri.href, mimeType: MIME_TYPE, text: JSON.stringify(body) }] };
    },
  );
}
