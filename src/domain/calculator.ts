import { CalculatorError } from './calculator-error.js';

/** Fails when an operation overflows to ±Infinity. */
function finite(result: number): number {
  if (!Number.isFinite(result)) {
    throw new CalculatorError(
      'NON_FINITE_RESULT',
      'El resultado no es un número finito (desbordamiento).',
    );
  }
  return result;
}

/** Returns `a + b`. */
export function add(a: number, b: number): number {
  return finite(a + b);
}

/** Returns `a - b`. */
export function subtract(a: number, b: number): number {
  return finite(a - b);
}

/** Returns `a / b`; fails with `DIVISION_BY_ZERO` when `b` is 0. */
export function divide(a: number, b: number): number {
  if (b === 0) {
    throw new CalculatorError('DIVISION_BY_ZERO', 'No se puede dividir entre cero.');
  }
  return finite(a / b);
}

/** Returns `a * b`. */
export function multiply(a: number, b: number): number {
  return finite(a * b);
}
