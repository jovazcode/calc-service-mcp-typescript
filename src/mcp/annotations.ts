import type { ToolAnnotations } from '@modelcontextprotocol/server';

/** Hints for pure computations: no side effects, same input gives same output. */
export const PURE_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const satisfies ToolAnnotations;

/** Hints for tools that read live data from an external service and change nothing. */
export const NETWORK_READ_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const satisfies ToolAnnotations;
