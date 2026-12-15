/** A named mathematical constant. */
export interface MathConstant {
  /** Identifier used in the resource URI (`calc://constants/<name>`). */
  name: string;
  title: string;
  description: string;
  value: number;
}

/** Constants the server publishes. */
export const MATH_CONSTANTS: readonly MathConstant[] = [
  {
    name: 'pi',
    title: 'Número pi (π)',
    description: 'Relación entre la longitud de una circunferencia y su diámetro.',
    value: Math.PI,
  },
  {
    name: 'e',
    title: 'Número e',
    description: 'Base de los logaritmos naturales.',
    value: Math.E,
  },
  {
    name: 'phi',
    title: 'Número áureo (φ)',
    description: 'Proporción áurea: (1 + √5) / 2.',
    value: (1 + Math.sqrt(5)) / 2,
  },
  {
    name: 'sqrt2',
    title: 'Raíz cuadrada de 2 (√2)',
    description: 'Diagonal de un cuadrado de lado 1.',
    value: Math.SQRT2,
  },
  {
    name: 'ln2',
    title: 'Logaritmo natural de 2',
    description: 'ln(2).',
    value: Math.LN2,
  },
  {
    name: 'ln10',
    title: 'Logaritmo natural de 10',
    description: 'ln(10).',
    value: Math.LN10,
  },
];

/** The constant called `name`, or `undefined` if there is none. */
export function findConstant(name: string): MathConstant | undefined {
  return MATH_CONSTANTS.find((constant) => constant.name === name);
}

/** Names of the constants that start with `prefix`, ignoring case, in catalogue order. */
export function constantNamesStartingWith(prefix: string): string[] {
  const lower = prefix.toLowerCase();
  return MATH_CONSTANTS.map(({ name }) => name).filter((name) => name.startsWith(lower));
}
