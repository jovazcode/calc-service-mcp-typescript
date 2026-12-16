import * as z from 'zod/v4';

/** Input schema of a currency code; the domain normalizes its case. */
export const currencyCode = (description: string) =>
  z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2,10}$/, 'Código de divisa no válido: usa uno como EUR, USD o MXN.')
    .describe(description);
