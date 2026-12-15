import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer, SERVER_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from '../src/server.js';
import { type Harness, startHarness } from './helpers/harness.js';

describe('createServer', () => {
  let harness: Harness;

  beforeEach(async () => {
    harness = await startHarness();
  });

  afterEach(async () => {
    await harness.close();
  });

  it('builds a new instance on every call', () => {
    expect(createServer()).not.toBe(createServer());
  });

  it('reports its name and version from package.json', () => {
    expect(SERVER_NAME).toBe('calc-service-mcp');
    expect(harness.client.getServerVersion()).toMatchObject({
      name: SERVER_NAME,
      version: SERVER_VERSION,
    });
  });

  it('sends instructions to the model', () => {
    expect(harness.client.getInstructions()).toBe(SERVER_INSTRUCTIONS);
    expect(SERVER_INSTRUCTIONS).toContain('calc://constants/{name}');
  });

  it('registers the four calculator tools as pure, titled tools', async () => {
    const { tools } = await harness.client.listTools();
    expect(tools.map(({ name }) => name).sort()).toEqual(['add', 'divide', 'multiply', 'subtract']);
    for (const tool of tools) {
      expect(tool.title).toBeTruthy();
      expect(tool).toMatchObject({
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false },
        inputSchema: { required: ['a', 'b'] },
        outputSchema: { required: ['result'] },
      });
    }
  });
});
