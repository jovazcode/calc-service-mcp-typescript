import type { McpServer } from '@modelcontextprotocol/server';
import { divide } from '../../domain/calculator.js';
import { registerBinaryOperation } from './binary-operation.js';

/** Tool name, as clients invoke it. */
export const DIVIDE = 'divide';

/** Registers `divide`: the quotient of two numbers. */
export function registerDivide(server: McpServer): void {
  registerBinaryOperation(server, {
    name: DIVIDE,
    title: 'Dividir',
    description:
      'Divide dos números y devuelve a / b. Si b es 0, responde con el error DIVISION_BY_ZERO.',
    operation: divide,
  });
}
