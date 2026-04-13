import type { ResolvedPlan } from "@cascade/core";
import type { Adapter } from "./types.js";

/**
 * Renders a ResolvedPlan as structured JSON — machine-readable output
 * for programmatic consumption by agents or tooling.
 */
export const json: Adapter = {
  name: "json",
  defaultFilename: ".cascade/resolved.json",

  render(plan: ResolvedPlan): string {
    return JSON.stringify(plan, null, 2) + "\n";
  },
};
