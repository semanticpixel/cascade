import { existsSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";
import { loadContextLayers, loadSpecFile, resolve } from "@cascade/core";
import * as fmt from "../utils/format.js";

export async function resolveCmd(args: string[]): Promise<void> {
  const specArg = args[0];
  const projectDir = resolvePath(".");

  // If a spec path is given, resolve with that spec
  let specPath: string | undefined;
  let startDir: string;

  if (specArg) {
    // Try a few common locations for the spec
    // Search multiple conventional locations for the spec.
    // Split the arg into feature/name to support nested lookups.
    const parts = specArg.split("/");
    const feature = parts.length > 1 ? parts.slice(0, -1).join("/") : undefined;
    const specName = parts[parts.length - 1];

    const candidates = [
      // features/<feature>/specs/<name>.spec.ts (recommended layout)
      feature && join(projectDir, "features", feature, "specs", `${specName}.spec.ts`),
      // specs/<full-path>.spec.ts (flat layout)
      join(projectDir, "specs", `${specArg}.spec.ts`),
      // <full-path>.spec.ts (root-relative)
      join(projectDir, `${specArg}.spec.ts`),
      // Exact path
      join(projectDir, specArg),
    ].filter(Boolean) as string[];

    specPath = candidates.find((c) => existsSync(c));

    if (!specPath) {
      fmt.error(`Spec not found. Tried:\n${candidates.map((c) => `  ${c}`).join("\n")}`);
      process.exit(1);
    }

    startDir = dirname(specPath);
  } else {
    startDir = projectDir;
  }

  // Load context layers
  const layers = await loadContextLayers(startDir);

  if (layers.length === 0 && !specPath) {
    fmt.error(
      "No .cascade/context.ts files found.\n" +
        "  Run `cascade init` to set up your project.",
    );
    process.exit(1);
  }

  // Load spec if provided
  const spec = specPath ? await loadSpecFile(specPath) : undefined;

  // Resolve the cascade
  const plan = resolve({ layers, spec, specPath });

  // Print the resolved plan
  fmt.heading("Resolved Plan");
  fmt.log("");

  // Layers
  fmt.log(fmt.bold("Layers") + fmt.dim(` (${plan.metadata.layers.length} merged)`));
  for (const layer of plan.metadata.layers) {
    fmt.log(`  ${fmt.cyan(layer.name.padEnd(8))} ${fmt.dim(layer.filePath)}`);
  }

  // Stack
  if (Object.keys(plan.context.stack).length > 0) {
    fmt.log("");
    fmt.log(fmt.bold("Stack"));
    for (const [key, value] of Object.entries(plan.context.stack)) {
      fmt.log(`  ${fmt.dim(key)}: ${value}`);
    }
  }

  // Conventions
  if (Object.keys(plan.context.conventions).length > 0) {
    fmt.log("");
    fmt.log(fmt.bold("Conventions"));
    for (const [key, value] of Object.entries(plan.context.conventions)) {
      fmt.log(`  ${fmt.dim(key)}: ${value}`);
    }
  }

  // Rules
  if (plan.context.rules.length > 0) {
    fmt.log("");
    fmt.log(fmt.bold("Rules"));
    for (const rule of plan.context.rules) {
      fmt.log(`  • ${rule}`);
    }
  }

  // Spec
  if (plan.spec) {
    fmt.log("");
    fmt.log(fmt.bold("Spec") + ` ${fmt.cyan(plan.spec.name)}`);
    fmt.log(`  ${plan.spec.description}`);

    if (plan.spec.props && Object.keys(plan.spec.props).length > 0) {
      fmt.log("");
      fmt.log("  " + fmt.dim("Props:"));
      for (const [key, value] of Object.entries(plan.spec.props)) {
        fmt.log(`    ${key}: ${JSON.stringify(value)}`);
      }
    }

    if (plan.spec.acceptance && plan.spec.acceptance.length > 0) {
      fmt.log("");
      fmt.log("  " + fmt.dim("Acceptance:"));
      for (const criterion of plan.spec.acceptance) {
        fmt.log(`    ☐ ${criterion}`);
      }
    }
  }

  // Evals
  const hasEvals =
    (plan.eval.pre?.length ?? 0) > 0 ||
    (plan.eval.runtime?.length ?? 0) > 0 ||
    (plan.eval.post?.length ?? 0) > 0;

  if (hasEvals) {
    fmt.log("");
    fmt.log(fmt.bold("Evals"));
    if (plan.eval.pre?.length) {
      fmt.log("  " + fmt.dim("Pre:"));
      for (const e of plan.eval.pre) fmt.log(`    • ${e}`);
    }
    if (plan.eval.runtime?.length) {
      fmt.log("  " + fmt.dim("Runtime:"));
      for (const e of plan.eval.runtime) fmt.log(`    • ${e}`);
    }
    if (plan.eval.post?.length) {
      fmt.log("  " + fmt.dim("Post:"));
      for (const e of plan.eval.post) fmt.log(`    ☐ ${e}`);
    }
  }

  fmt.log("");
}
