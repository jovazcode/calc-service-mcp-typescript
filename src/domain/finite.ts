import { CalculatorError } from './calculator-error.js';

/** Returns `result`, or fails with `NON_FINITE_RESULT` when it overflowed to ±Infinity (or is NaN). */
export function finite(result: number): number {
  if (!Number.isFinite(result)) {
    throw new CalculatorError(
      'NON_FINITE_RESULT',
      'El resultado no es un número finito (desbordamiento).',
    );
  }
  return result;
}
