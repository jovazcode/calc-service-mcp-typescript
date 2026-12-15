import type { ToolAnnotations } from '@modelcontextprotocol/server';

/** Hints for pure computations: no side effects, same input gives same output. */
export const PURE_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const satisfies ToolAnnotations;
