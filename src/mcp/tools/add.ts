import type { McpServer } from '@modelcontextprotocol/server';
import { add } from '../../domain/calculator.js';
import { registerBinaryOperation } from './binary-operation.js';

/** Tool name, as clients invoke it. */
export const ADD = 'add';

/** Registers `add`: the sum of two numbers. */
export function registerAdd(server: McpServer): void {
  registerBinaryOperation(server, {
    name: ADD,
    title: 'Sumar',
    description: 'Suma dos números y devuelve a + b.',
    operation: add,
  });
}
