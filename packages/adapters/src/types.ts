import type { ResolvedPlan } from "@cascade/core";

/**
 * An adapter is a pure function that transforms a ResolvedPlan into
 * an agent-specific string format (CLAUDE.md, .cursorrules, etc.).
 */
export interface Adapter {
  /** Short identifier for this adapter (e.g., "claude", "cursor"). */
  name: string;

  /** Default output filename (e.g., "CLAUDE.md", ".cursorrules"). */
  defaultFilename: string;

  /** Transform a resolved plan into the agent's expected format. */
  render(plan: ResolvedPlan): string;
}
