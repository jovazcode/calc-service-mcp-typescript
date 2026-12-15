import type { McpServer } from '@modelcontextprotocol/server';
import { multiply } from '../../domain/calculator.js';
import { registerBinaryOperation } from './binary-operation.js';

/** Tool name, as clients invoke it. */
export const MULTIPLY = 'multiply';

/** Registers `multiply`: the product of two numbers. */
export function registerMultiply(server: McpServer): void {
  registerBinaryOperation(server, {
    name: MULTIPLY,
    title: 'Multiplicar',
    description: 'Multiplica dos números y devuelve a × b.',
    operation: multiply,
  });
}
