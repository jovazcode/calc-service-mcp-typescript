import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createServer, SERVER_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from '../src/server.js';
import { type Harness, startHarness } from './helpers/harness.js';

const CURRENCY_TOOLS = ['convert_currency', 'get_exchange_rate'];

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
    expect(SERVER_INSTRUCTIONS).toContain('get_exchange_rate');
    expect(SERVER_INSTRUCTIONS).toContain('convert_currency');
  });

  it('registers the four calculator tools as pure, titled tools', async () => {
    const { tools } = await harness.client.listTools();
    const calculator = tools.filter(({ name }) => !CURRENCY_TOOLS.includes(name));
    expect(calculator.map(({ name }) => name).sort()).toEqual([
      'add',
      'divide',
      'multiply',
      'subtract',
    ]);
    for (const tool of calculator) {
      expect(tool.title).toBeTruthy();
      expect(tool).toMatchObject({
        annotations: { readOnlyHint: true, idempotentHint: true, destructiveHint: false },
        inputSchema: { required: ['a', 'b'] },
        outputSchema: { required: ['result'] },
      });
    }
  });
  it('registers the two currency tools', async () => {
    const { tools } = await harness.client.listTools();
    expect(tools.map(({ name }) => name)).toEqual(expect.arrayContaining(CURRENCY_TOOLS));
    expect(tools).toHaveLength(6);
  });
});
