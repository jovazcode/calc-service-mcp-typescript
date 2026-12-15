import { describe, expect, it } from 'vitest';
import { add, divide, multiply, subtract } from '../../src/domain/calculator.js';
import { CalculatorError } from '../../src/domain/calculator-error.js';

describe('calculator', () => {
  it('adds', () => {
    expect(add(2, 3)).toBe(5);
    expect(add(-2, 0.5)).toBe(-1.5);
  });

  it('subtracts', () => {
    expect(subtract(2, 3)).toBe(-1);
    expect(subtract(0.5, -0.25)).toBe(0.75);
  });

  it('multiplies', () => {
    expect(multiply(6, 7)).toBe(42);
    expect(multiply(-1.5, 2)).toBe(-3);
  });

  it('divides', () => {
    expect(divide(7, 2)).toBe(3.5);
    expect(divide(-9, 3)).toBe(-3);
  });

  it('fails with DIVISION_BY_ZERO when dividing by zero', () => {
    expect(() => divide(1, 0)).toThrow(CalculatorError);
    expect(() => divide(1, -0)).toThrow('DIVISION_BY_ZERO: No se puede dividir entre cero.');
  });

  it('fails with NON_FINITE_RESULT on overflow', () => {
    try {
      add(Number.MAX_VALUE, Number.MAX_VALUE);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(CalculatorError);
      expect(error).toMatchObject({ name: 'CalculatorError', code: 'NON_FINITE_RESULT' });
    }
    expect(() => subtract(-Number.MAX_VALUE, Number.MAX_VALUE)).toThrow('NON_FINITE_RESULT');
    expect(() => multiply(Number.MAX_VALUE, 2)).toThrow('NON_FINITE_RESULT');
    expect(() => divide(Number.MAX_VALUE, 0.5)).toThrow('NON_FINITE_RESULT');
  });
});
