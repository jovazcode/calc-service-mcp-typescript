import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer, type ServerDeps } from '../../src/server.js';
import type { RatesProvider } from '../../src/services/moneyconvert.js';
import { RATE_TABLE } from '../fixtures/rates.js';

/** An in-process client connected to the server, plus its teardown. */
export interface Harness {
  client: Client;
  close: () => Promise<void>;
}

/** A rates provider that answers with the fixture table: no network in tests. */
export const fakeRates = (): RatesProvider => ({ getRates: async () => RATE_TABLE });

/**
 * Connects a real `Client` to `createServer` in-process through
 * `createMcpHandler`: no port, no socket, same handler as production HTTP,
 * negotiating the newest protocol revision (2026-07-28).
 *
 * The server gets `deps`; by default, exchange rates come from {@link fakeRates}.
 */
export async function startHarness(deps: ServerDeps = { rates: fakeRates() }): Promise<Harness> {
  const handler = createMcpHandler(() => createServer(deps));
  const transport = new StreamableHTTPClientTransport(new URL('http://test.local/mcp'), {
    fetch: (url, init) => handler.fetch(new Request(url, init)),
  });
  const client = new Client(
    { name: 'test-harness', version: '1.0.0' },
    { versionNegotiation: { mode: 'auto' } },
  );
  await client.connect(transport);
  return {
    client,
    close: async () => {
      await client.close();
      await handler.close();
    },
  };
}
