import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";
import { loadContextLayers, loadSpecFile, resolve } from "@cascade/core";
import { claude, cursor, markdown, json } from "@cascade/adapters";
import type { Adapter } from "@cascade/adapters";
import { detectAgents } from "../utils/detect.js";
import * as fmt from "../utils/format.js";

const ADAPTERS: Record<string, Adapter> = {
  claude,
  cursor,
  markdown,
  json,
};

export async function emit(args: string[]): Promise<void> {
  const projectDir = resolvePath(".");

  // Parse args
  const adapterArg = getArgValue(args, "--adapter");
  const specArg = getArgValue(args, "--spec");
  const outputDir = getArgValue(args, "--output") || projectDir;

  if (args.includes("--watch")) {
    fmt.warn("--watch mode is not yet implemented. Running once.");
  }

  // Determine which adapters to use
  let adapterNames: string[];

  if (adapterArg) {
    adapterNames = adapterArg.split(",").map((s) => s.trim());
    for (const name of adapterNames) {
      if (!(name in ADAPTERS)) {
        fmt.error(`Unknown adapter: ${name}. Available: ${Object.keys(ADAPTERS).join(", ")}`);
        process.exit(1);
      }
    }
  } else {
    // Auto-detect agents
    const detected = detectAgents(projectDir);
    if (detected.length > 0) {
      adapterNames = detected;
      fmt.log(fmt.dim(`Auto-detected agents: ${detected.join(", ")}`));
    } else {
      // Default to claude + markdown
      adapterNames = ["claude", "markdown"];
      fmt.log(fmt.dim("No agents detected, defaulting to claude + markdown"));
    }
  }

  // Load context layers
  let startDir = projectDir;
  let spec;

  if (specArg) {
    const parts = specArg.split("/");
    const feature = parts.length > 1 ? parts.slice(0, -1).join("/") : undefined;
    const specName = parts[parts.length - 1];

    const candidates = [
      feature && join(projectDir, "features", feature, "specs", `${specName}.spec.ts`),
      join(projectDir, "specs", `${specArg}.spec.ts`),
      join(projectDir, `${specArg}.spec.ts`),
      join(projectDir, specArg),
    ].filter(Boolean) as string[];
    const specPath = candidates.find((c) => existsSync(c));
    if (specPath) {
      spec = await loadSpecFile(specPath);
      startDir = dirname(specPath);
    } else {
      fmt.warn(`Spec "${specArg}" not found, emitting context only.`);
    }
  }

  const layers = await loadContextLayers(startDir);

  if (layers.length === 0) {
    fmt.error(
      "No .cascade/context.ts files found.\n" +
        "  Run `cascade init` to set up your project.",
    );
    process.exit(1);
  }

  // Resolve the cascade
  const plan = resolve({ layers, spec });

  // Emit to each adapter
  fmt.heading("Emitting agent configs");
  fmt.log("");

  for (const name of adapterNames) {
    const adapter = ADAPTERS[name];
    const output = adapter.render(plan);
    const filePath = join(outputDir, adapter.defaultFilename);

    // Ensure directory exists for nested paths (e.g., .cascade/resolved.json)
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, output);

    fmt.success(`${fmt.cyan(adapter.defaultFilename)} ${fmt.dim(`(${output.length} bytes)`)}`);
  }

  fmt.log("");
}

function getArgValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}
