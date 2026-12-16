import { afterEach, describe, expect, it } from 'vitest';
import { CalculatorError } from '../../src/domain/calculator-error.js';
import { CURRENCIES_URI } from '../../src/mcp/resources/currencies.js';
import { CONVERT_CURRENCY } from '../../src/mcp/tools/convert-currency.js';
import { GET_EXCHANGE_RATE } from '../../src/mcp/tools/get-exchange-rate.js';
import type { RatesProvider } from '../../src/services/moneyconvert.js';
import { API_RESPONSE } from '../fixtures/rates.js';
import { type Harness, startHarness } from '../helpers/harness.js';

const UPDATED_AT = API_RESPONSE.ts;
const SOURCE = 'moneyconvert.net';

/** A provider with no rates, like the real one when the API is down. */
const brokenRates: RatesProvider = {
  getRates: async () => {
    throw new CalculatorError('RATES_UNAVAILABLE', 'sin conexión.');
  },
};

describe('currency tools', () => {
  let harness: Harness;

  const start = async (rates?: RatesProvider) => {
    harness = await startHarness(rates && { rates });
  };

  const call = (name: string, args: Record<string, unknown>) =>
    harness.client.callTool({ name, arguments: args });

  const errorText = (result: Awaited<ReturnType<typeof call>>) =>
    (result.content as { text: string }[])[0]?.text;

  afterEach(async () => {
    await harness.close();
  });

  it('are listed as read-only tools that reach an external service', async () => {
    await start();
    const { tools } = await harness.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    expect(byName.get(GET_EXCHANGE_RATE)).toMatchObject({
      title: 'Valor actual de una divisa',
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
      inputSchema: { required: ['currency'], properties: { base: { default: 'EUR' } } },
      outputSchema: { required: expect.arrayContaining(['currency', 'base', 'rate', 'updatedAt']) },
    });
    expect(byName.get(CONVERT_CURRENCY)).toMatchObject({
      title: 'Convertir entre divisas',
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true },
      inputSchema: { required: ['amount', 'from', 'to'] },
      outputSchema: { required: expect.arrayContaining(['result', 'rate', 'updatedAt']) },
    });
  });

  describe(GET_EXCHANGE_RATE, () => {
    it('values a currency in EUR by default', async () => {
      await start();
      const result = await call(GET_EXCHANGE_RATE, { currency: 'USD' });
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent).toEqual({
        currency: 'USD',
        currencyName: 'dólar estadounidense',
        base: 'EUR',
        baseName: 'euro',
        rate: 0.93424228,
        updatedAt: UPDATED_AT,
        source: SOURCE,
      });
      expect(result.content).toEqual([
        { type: 'text', text: JSON.stringify(result.structuredContent) },
      ]);
    });

    it('values a currency in the base asked for, whatever the case of the codes', async () => {
      await start();
      const result = await call(GET_EXCHANGE_RATE, { currency: 'eur', base: ' mxn ' });
      expect(result.structuredContent).toMatchObject({
        currency: 'EUR',
        currencyName: 'euro',
        base: 'MXN',
        baseName: 'peso mexicano',
        rate: 19.91034792 / 0.93424228,
      });
    });

    it('reports an unknown currency as an UNKNOWN_CURRENCY tool error', async () => {
      await start();
      const result = await call(GET_EXCHANGE_RATE, { currency: 'XYZ' });
      expect(result.isError).toBe(true);
      expect(errorText(result)).toBe(
        'UNKNOWN_CURRENCY: No existe la divisa XYZ. Consulta las disponibles en calc://currencies.',
      );
    });

    it.each(['', 'E', 'EU-R', 'México, peso'])(
      'rejects the malformed code %j',
      async (currency) => {
        await start();
        const result = await call(GET_EXCHANGE_RATE, { currency });
        expect(result.isError).toBe(true);
        expect(errorText(result)).toContain('Código de divisa no válido');
      },
    );

    it('reports a provider failure as a RATES_UNAVAILABLE tool error', async () => {
      await start(brokenRates);
      const result = await call(GET_EXCHANGE_RATE, { currency: 'USD' });
      expect(result.isError).toBe(true);
      expect(errorText(result)).toBe('RATES_UNAVAILABLE: sin conexión.');
    });
  });

  describe(CONVERT_CURRENCY, () => {
    it('converts an amount between two currencies', async () => {
      await start();
      const result = await call(CONVERT_CURRENCY, { amount: 100, from: 'eur', to: 'MXN' });
      const rate = 19.91034792 / 0.93424228;
      expect(result.isError).toBeFalsy();
      expect(result.structuredContent).toEqual({
        amount: 100,
        from: 'EUR',
        to: 'MXN',
        result: 100 * rate,
        rate,
        updatedAt: UPDATED_AT,
        source: SOURCE,
      });
      expect(result.content).toEqual([
        { type: 'text', text: JSON.stringify(result.structuredContent) },
      ]);
    });

    it('reports an unknown currency as an UNKNOWN_CURRENCY tool error', async () => {
      await start();
      const result = await call(CONVERT_CURRENCY, { amount: 1, from: 'EUR', to: 'XYZ' });
      expect(result.isError).toBe(true);
      expect(errorText(result)).toMatch(/^UNKNOWN_CURRENCY: No existe la divisa XYZ/);
    });

    it('rejects a negative amount', async () => {
      await start();
      const result = await call(CONVERT_CURRENCY, { amount: -5, from: 'EUR', to: 'USD' });
      expect(result.isError).toBe(true);
    });

    it('reports a provider failure as a RATES_UNAVAILABLE tool error', async () => {
      await start(brokenRates);
      const result = await call(CONVERT_CURRENCY, { amount: 1, from: 'EUR', to: 'USD' });
      expect(result.isError).toBe(true);
      expect(errorText(result)).toBe('RATES_UNAVAILABLE: sin conexión.');
    });
  });

  describe(CURRENCIES_URI, () => {
    it('is listed as a JSON resource', async () => {
      await start();
      const { resources } = await harness.client.listResources();
      expect(resources).toContainEqual(
        expect.objectContaining({
          uri: CURRENCIES_URI,
          name: 'currencies',
          title: 'Divisas disponibles',
          mimeType: 'application/json',
        }),
      );
    });

    it('returns the available currencies with their names', async () => {
      await start();
      const { contents } = await harness.client.readResource({ uri: CURRENCIES_URI });
      expect(contents).toHaveLength(1);
      expect(contents[0]).toMatchObject({ uri: CURRENCIES_URI, mimeType: 'application/json' });
      const body = JSON.parse((contents[0] as { text: string }).text);
      expect(body).toMatchObject({ updatedAt: UPDATED_AT, source: SOURCE });
      expect(body.currencies).toHaveLength(Object.keys(API_RESPONSE.rates).length);
      expect(body.currencies).toContainEqual({ code: 'MXN', name: 'peso mexicano' });
    });

    it('fails to read when there are no rates', async () => {
      await start(brokenRates);
      await expect(harness.client.readResource({ uri: CURRENCIES_URI })).rejects.toThrow();
    });
  });
});
