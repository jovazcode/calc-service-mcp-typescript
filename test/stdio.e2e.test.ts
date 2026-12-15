import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterEach, describe, expect, it } from 'vitest';
import { SERVER_NAME } from '../src/server.js';

// Requires `npm run build` (run automatically by `pretest`).
const entry = fileURLToPath(new URL('../dist/index.js', import.meta.url));

describe('stdio entry point', () => {
  let client: Client | undefined;

  afterEach(async () => {
    await client?.close();
  });

  it('completes the handshake and calls a tool over stdio', async () => {
    client = new Client({ name: 'e2e', version: '1.0.0' });
    await client.connect(
      new StdioClientTransport({ command: process.execPath, args: [entry], stderr: 'ignore' }),
    );
    expect(client.getServerVersion()?.name).toBe(SERVER_NAME);
    const result = await client.callTool({ name: 'add', arguments: { a: 40, b: 2 } });
    expect(result.structuredContent).toEqual({ result: 42 });
  });

  it.each(['SIGTERM', 'SIGINT'] as const)(
    'closes cleanly and exits with code 0 on %s',
    async (signal) => {
      // stdin stays open, so only the signal handler can end the process.
      const child = spawn(process.execPath, [entry], { stdio: ['pipe', 'ignore', 'pipe'] });
      const [chunk] = (await once(child.stderr, 'data')) as [Buffer];
      expect(chunk.toString()).toContain('running on stdio');
      const started = Date.now();
      child.kill(signal);
      const [code, killedBy] = (await once(child, 'exit')) as [number | null, string | null];
      expect({ code, killedBy }).toEqual({ code: 0, killedBy: null });
      expect(Date.now() - started).toBeLessThan(2000);
    },
  );
});
