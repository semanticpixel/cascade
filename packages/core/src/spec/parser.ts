import { existsSync } from "node:fs";
import { dirname, join, resolve as resolvePath } from "node:path";
import { pathToFileURL } from "node:url";
import {
  type ContextConfig,
  type Layer,
  LAYER_SPECIFICITY,
  type SpecConfig,
} from "../types.js";

// ---------------------------------------------------------------------------
// Context discovery
// ---------------------------------------------------------------------------

/**
 * Walk up the directory tree from `startDir`, collecting every `.cascade/context.ts`
 * (or `context.ts` in a `.cascade` directory). Stop at the repo root (detected by `.git`).
 *
 * Optionally include the org-level context from `~/.cascade/context.ts`.
 */
export async function discoverContextFiles(
  startDir: string,
  options: { includeOrg?: boolean } = {},
): Promise<string[]> {
  const paths: string[] = [];
  let current = resolvePath(startDir);

  // Walk up until we hit the filesystem root or a .git boundary
  while (true) {
    const cascadeDir = join(current, ".cascade");
    const contextFile = join(cascadeDir, "context.ts");

    if (existsSync(contextFile)) {
      paths.push(contextFile);
    }

    // Stop at repo root
    if (existsSync(join(current, ".git"))) break;

    const parent = dirname(current);
    if (parent === current) break; // filesystem root
    current = parent;
  }

  // Org-level context from ~/.cascade/context.ts
  if (options.includeOrg !== false) {
    const home =
      process.env["HOME"] || process.env["USERPROFILE"] || "/tmp";
    const orgContext = join(home, ".cascade", "context.ts");
    if (existsSync(orgContext)) {
      paths.push(orgContext);
    }
  }

  return paths;
}

/**
 * Load a context.ts file via dynamic import and return the default export.
 */
export async function loadContextFile(filePath: string): Promise<Layer> {
  const fileUrl = pathToFileURL(resolvePath(filePath)).href;
  const mod = await import(fileUrl);
  const config = mod.default as ContextConfig;

  if (!config || !config.layer) {
    throw new Error(
      `Context file "${filePath}" must export a default defineContext() config with a "layer" field.`,
    );
  }

  return {
    config,
    filePath: resolvePath(filePath),
    specificity: LAYER_SPECIFICITY[config.layer],
  };
}

/**
 * Discover and load all context layers for a given directory.
 */
export async function loadContextLayers(
  startDir: string,
  options: { includeOrg?: boolean } = {},
): Promise<Layer[]> {
  const files = await discoverContextFiles(startDir, options);
  return Promise.all(files.map(loadContextFile));
}

// ---------------------------------------------------------------------------
// Spec loading
// ---------------------------------------------------------------------------

/**
 * Load a .spec.ts file via dynamic import and return the default export.
 */
export async function loadSpecFile(filePath: string): Promise<SpecConfig> {
  const fileUrl = pathToFileURL(resolvePath(filePath)).href;
  const mod = await import(fileUrl);
  const config = mod.default as SpecConfig;

  if (!config || !config.name) {
    throw new Error(
      `Spec file "${filePath}" must export a default defineSpec() config with a "name" field.`,
    );
  }

  return config;
}
