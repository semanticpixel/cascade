import type { ContextConfig } from "./types.js";

/**
 * Define a context configuration for a cascade layer.
 *
 * This is the primary API for authoring `.cascade/context.ts` files.
 *
 * ```ts
 * import { defineContext } from '@cascade/core'
 *
 * export default defineContext({
 *   layer: 'project',
 *   stack: { framework: 'next@14', styling: 'tailwind' },
 *   rules: ['Use server components by default'],
 * })
 * ```
 */
export function defineContext(config: ContextConfig): ContextConfig {
  return config;
}
