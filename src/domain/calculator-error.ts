/** Stable codes of expected calculator failures. */
export type CalculatorErrorCode =
  'DIVISION_BY_ZERO' | 'NON_FINITE_RESULT' | 'UNKNOWN_CURRENCY' | 'RATES_UNAVAILABLE';

/**
 * Expected calculator failure with a stable `code` clients can interpret.
 *
 * Its `message` starts with the code (`DIVISION_BY_ZERO: ...`). A tool handler
 * can simply throw it: the SDK turns the exception into an `isError: true`
 * result whose text is the message, which is what the model reads.
 */
export class CalculatorError extends Error {
  override readonly name = 'CalculatorError';

  constructor(
    readonly code: CalculatorErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
  }
}
