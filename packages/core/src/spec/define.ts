import type { SpecConfig } from "../types.js";

/**
 * Define a spec — a typed, composable unit of engineering intent.
 *
 * ```ts
 * import { defineSpec } from '@cascade/core'
 *
 * export default defineSpec({
 *   name: 'oauth-google',
 *   description: 'Add Google OAuth sign-in',
 *   acceptance: ['User can sign in with Google'],
 * })
 * ```
 */
export function defineSpec(config: SpecConfig): SpecConfig {
  return config;
}
