#!/usr/bin/env node
/**
 * Entry point: serves the MCP server over stdio and closes it cleanly on
 * SIGINT/SIGTERM.
 *
 * stdout carries JSON-RPC, so diagnostics go to stderr. Keep logic out of
 * this file: it only wires things together and is not covered by unit tests
 * (`test/stdio.e2e.test.ts` exercises it against `dist/index.js`).
 */
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createServer, SERVER_NAME, SERVER_VERSION } from './server.js';
import { createMoneyConvertProvider } from './services/moneyconvert.js';

// One provider for the whole process, so its cache outlives each server.
const rates = createMoneyConvertProvider();
const handle = serveStdio(() => createServer({ rates }));

// Close the connection cleanly on Ctrl+C or when the host stops the server.
// Registering these listeners disables Node's default exit, so a timer
// forces it if something still keeps the event loop alive.
function shutdown(signal: NodeJS.Signals): void {
  console.error(`${SERVER_NAME} received ${signal}, shutting down`);
  setTimeout(() => process.exit(), 2000).unref();
  handle.close().catch((error: unknown) => {
    console.error(`${SERVER_NAME}: error while closing:`, error);
    process.exitCode = 1;
  });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

// Printed last: once it is out, the signal handlers above are in place.
console.error(`${SERVER_NAME} ${SERVER_VERSION} running on stdio`);

// No uncaughtException/unhandledRejection handlers: Node's default (stack
// trace on stderr, exit code 1) is the right behaviour for a crash.
