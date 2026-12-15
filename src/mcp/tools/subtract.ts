import type { McpServer } from '@modelcontextprotocol/server';
import { subtract } from '../../domain/calculator.js';
import { registerBinaryOperation } from './binary-operation.js';

/** Tool name, as clients invoke it. */
export const SUBTRACT = 'subtract';

/** Registers `subtract`: the difference of two numbers. */
export function registerSubtract(server: McpServer): void {
  registerBinaryOperation(server, {
    name: SUBTRACT,
    title: 'Restar',
    description: 'Resta dos números y devuelve a - b.',
    operation: subtract,
  });
}
