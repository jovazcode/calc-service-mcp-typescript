import { createRequire } from 'node:module';
import { McpServer } from '@modelcontextprotocol/server';
import { registerConstants } from './mcp/resources/constants.js';
import { registerCurrencies } from './mcp/resources/currencies.js';
import { registerAdd } from './mcp/tools/add.js';
import { registerConvertCurrency } from './mcp/tools/convert-currency.js';
import { registerDivide } from './mcp/tools/divide.js';
import { registerGetExchangeRate } from './mcp/tools/get-exchange-rate.js';
import { registerMultiply } from './mcp/tools/multiply.js';
import { registerSubtract } from './mcp/tools/subtract.js';
import { createMoneyConvertProvider, type RatesProvider } from './services/moneyconvert.js';

interface PackageInfo {
  name: string;
  version: string;
  bin: Record<string, string>;
}

// package.json sits one level above both src/ (tsx, tests) and dist/ (build).
const pkg = createRequire(import.meta.url)('../package.json') as PackageInfo;

/**
 * Name the server reports to clients in `serverInfo`: the client-facing name,
 * which is the `bin` key in package.json (`calc-service-mcp`). The package
 * name (`calc-service-mcp-typescript`) also names the implementation
 * technology and is only used internally (folder, package, repository).
 */
export const SERVER_NAME = String(Object.keys(pkg.bin)[0]);

/** Version the server reports to clients in `serverInfo`, taken from package.json. */
export const SERVER_VERSION = pkg.version;

/** Instructions for the model. */
export const SERVER_INSTRUCTIONS =
  'Calculadora de pruebas. Usa add, subtract, multiply y divide para operar con dos números (a y b). ' +
  'divide responde con el error DIVISION_BY_ZERO si b es 0. ' +
  'Las constantes matemáticas (pi, e, phi, sqrt2, ln2, ln10) están en los recursos ' +
  'calc://constants/{name}. ' +
  'Para divisas, get_exchange_rate da el valor actual de una divisa (por defecto en EUR) y ' +
  'convert_currency convierte un importe entre dos divisas. Ambas reciben códigos ISO 4217: ' +
  'si el usuario nombra un país, usa el código de su divisa (México → MXN). ' +
  'El recurso calc://currencies lista los códigos disponibles.';

/** What the server needs from outside. */
export interface ServerDeps {
  /** Source of exchange rates for the currency tools. */
  rates: RatesProvider;
}

/**
 * Builds a new MCP calculator server.
 *
 * Transports build one server per connection (`serveStdio`) or per request
 * (`createMcpHandler`), so it holds no shared mutable state: the rates
 * provider, which caches, comes from outside. Transports hand their own
 * context to the factory, so wrap the call: `() => createServer(deps)`.
 *
 * Each tool or resource lives in its own module under `src/mcp/tools|resources/`
 * and is registered here.
 */
export function createServer(
  { rates }: ServerDeps = { rates: createMoneyConvertProvider() },
): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: SERVER_INSTRUCTIONS },
  );
  registerAdd(server);
  registerSubtract(server);
  registerMultiply(server);
  registerDivide(server);
  registerConstants(server);
  registerGetExchangeRate(server, rates);
  registerConvertCurrency(server, rates);
  registerCurrencies(server, rates);
  return server;
}
