import { resolve as resolvePath } from "node:path";
import { loadContextLayers } from "@cascade/core";
import * as fmt from "../utils/format.js";

const LAYER_COLORS: Record<string, (s: string) => string> = {
  org: fmt.dim,
  project: fmt.cyan,
  feature: fmt.green,
  task: fmt.yellow,
};

export async function status(_args: string[]): Promise<void> {
  const projectDir = resolvePath(".");

  fmt.heading("Cascade Status");
  fmt.log("");

  // Discover and load context files
  const layers = await loadContextLayers(projectDir);

  if (layers.length === 0) {
    fmt.warn("No .cascade/context.ts files found.");
    fmt.log(`  Run ${fmt.cyan("cascade init")} to set up your project.`);
    fmt.log("");
    return;
  }

  // Sort by specificity for display
  const sorted = [...layers].sort((a, b) => a.specificity - b.specificity);

  fmt.log(fmt.bold("Context layers") + fmt.dim(` (${sorted.length} found)`));
  fmt.log("");

  for (const layer of sorted) {
    const colorFn = LAYER_COLORS[layer.config.layer] || fmt.dim;
    fmt.log(`  ${colorFn(layer.config.layer.padEnd(10))} ${fmt.dim(layer.filePath)}`);
  }

  fmt.log("");
}
