import { describe, expect, it } from 'vitest';
import {
  constantNamesStartingWith,
  findConstant,
  MATH_CONSTANTS,
} from '../../src/domain/constants.js';

describe('math constants', () => {
  it('have the expected values', () => {
    expect(Object.fromEntries(MATH_CONSTANTS.map(({ name, value }) => [name, value]))).toEqual({
      pi: Math.PI,
      e: Math.E,
      phi: 1.618033988749895,
      sqrt2: Math.SQRT2,
      ln2: Math.LN2,
      ln10: Math.LN10,
    });
  });

  it('have unique names, a title and a description', () => {
    const names = MATH_CONSTANTS.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    for (const { title, description } of MATH_CONSTANTS) {
      expect(title).toBeTruthy();
      expect(description).toBeTruthy();
    }
  });

  it('finds a constant by its exact name', () => {
    expect(findConstant('pi')?.value).toBe(Math.PI);
    expect(findConstant('PI')).toBeUndefined();
    expect(findConstant('tau')).toBeUndefined();
  });

  it('completes names by prefix, ignoring case', () => {
    expect(constantNamesStartingWith('l')).toEqual(['ln2', 'ln10']);
    expect(constantNamesStartingWith('P')).toEqual(['pi', 'phi']);
    expect(constantNamesStartingWith('')).toEqual(MATH_CONSTANTS.map(({ name }) => name));
    expect(constantNamesStartingWith('x')).toEqual([]);
  });
});
