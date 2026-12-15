import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADD } from '../../src/mcp/tools/add.js';
import { DIVIDE } from '../../src/mcp/tools/divide.js';
import { MULTIPLY } from '../../src/mcp/tools/multiply.js';
import { SUBTRACT } from '../../src/mcp/tools/subtract.js';
import { type Harness, startHarness } from '../helpers/harness.js';

describe('calculator tools', () => {
  let harness: Harness;

  beforeEach(async () => {
    harness = await startHarness();
  });

  afterEach(async () => {
    await harness.close();
  });

  const call = (name: string, args: Record<string, unknown>) =>
    harness.client.callTool({ name, arguments: args });

  it.each([
    [ADD, 2, 3, 5],
    [ADD, -1.5, 0.5, -1],
    [SUBTRACT, 2, 3, -1],
    [SUBTRACT, 10, 0.25, 9.75],
    [MULTIPLY, 6, 7, 42],
    [MULTIPLY, -1.5, 2, -3],
    [DIVIDE, 7, 2, 3.5],
    [DIVIDE, -9, 3, -3],
  ])('%s(%d, %d) = %d', async (name, a, b, expected) => {
    const result = await call(name, { a, b });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual({ result: expected });
    expect(result.content).toEqual([{ type: 'text', text: JSON.stringify({ result: expected }) }]);
  });

  it('reports a division by zero as a DIVISION_BY_ZERO tool error', async () => {
    const result = await call(DIVIDE, { a: 1, b: 0 });
    expect(result.isError).toBe(true);
    expect(result.content).toEqual([
      { type: 'text', text: 'DIVISION_BY_ZERO: No se puede dividir entre cero.' },
    ]);
  });

  it('reports an overflow as a NON_FINITE_RESULT tool error', async () => {
    const result = await call(ADD, { a: Number.MAX_VALUE, b: Number.MAX_VALUE });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('NON_FINITE_RESULT');
  });

  it.each([[{ a: '2', b: 3 }], [{ a: 2 }]])('rejects invalid arguments %j', async (args) => {
    const result = await call(ADD, args);
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain('Input validation error');
  });
});
