import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { PURE_ANNOTATIONS } from '../annotations.js';

/** Input shared by every two-operand tool. */
export const OperandsSchema = z.object({
  a: z.number().describe('Primer operando.'),
  b: z.number().describe('Segundo operando.'),
});

/** Output shared by every two-operand tool. */
export const ResultSchema = z.object({
  result: z.number().describe('Resultado de la operación.'),
});

/** Description of a two-operand tool. */
export interface BinaryOperationTool {
  name: string;
  title: string;
  description: string;
  operation: (a: number, b: number) => number;
}

/**
 * Registers a tool that applies `operation` to `a` and `b`.
 *
 * A `CalculatorError` thrown by `operation` becomes an `isError` result.
 */
export function registerBinaryOperation(server: McpServer, tool: BinaryOperationTool): void {
  server.registerTool(
    tool.name,
    {
      title: tool.title,
      description: tool.description,
      inputSchema: OperandsSchema,
      outputSchema: ResultSchema,
      annotations: PURE_ANNOTATIONS,
    },
    async ({ a, b }) => {
      const result = { result: tool.operation(a, b) };
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }],
        structuredContent: result,
      };
    },
  );
}
