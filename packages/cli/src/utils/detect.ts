import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

interface DetectedStack {
  runtime?: string;
  framework?: string;
  language?: string;
  styling?: string;
  testRunner?: string;
  linter?: string;
  packageManager?: string;
}

interface DetectedConventions {
  [key: string]: string;
}

export interface DetectionResult {
  stack: DetectedStack;
  conventions: DetectedConventions;
}

/**
 * Auto-detect the project's tech stack by reading config files.
 * Reads package.json, tsconfig, and common config files to infer the stack.
 */
export function detectStack(projectDir: string): DetectionResult {
  const stack: DetectedStack = {};
  const conventions: DetectedConventions = {};

  // Read package.json
  const pkgPath = join(projectDir, "package.json");
  let pkg: Record<string, unknown> = {};
  if (existsSync(pkgPath)) {
    try {
      pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
    } catch {
      // ignore malformed package.json
    }
  }

  const allDeps = {
    ...(pkg["dependencies"] as Record<string, string> | undefined),
    ...(pkg["devDependencies"] as Record<string, string> | undefined),
  };

  // Language
  if (existsSync(join(projectDir, "tsconfig.json")) || allDeps["typescript"]) {
    stack.language = "typescript";
  } else {
    stack.language = "javascript";
  }

  // Runtime
  const engines = pkg["engines"] as Record<string, string> | undefined;
  if (engines?.["node"]) {
    stack.runtime = `node@${engines["node"]}`;
  } else if (allDeps["node"]) {
    stack.runtime = `node@${allDeps["node"]}`;
  } else {
    stack.runtime = "node";
  }

  // Framework detection (order matters — more specific first)
  if (allDeps["next"]) {
    stack.framework = `next@${stripRange(allDeps["next"])}`;
  } else if (allDeps["nuxt"]) {
    stack.framework = `nuxt@${stripRange(allDeps["nuxt"])}`;
  } else if (allDeps["@remix-run/node"] || allDeps["@remix-run/react"]) {
    stack.framework = "remix";
  } else if (allDeps["astro"]) {
    stack.framework = `astro@${stripRange(allDeps["astro"])}`;
  } else if (allDeps["svelte"]) {
    stack.framework = "svelte";
  } else if (allDeps["vue"]) {
    stack.framework = `vue@${stripRange(allDeps["vue"])}`;
  } else if (allDeps["react"]) {
    stack.framework = `react@${stripRange(allDeps["react"])}`;
  } else if (allDeps["express"]) {
    stack.framework = "express";
  } else if (allDeps["fastify"]) {
    stack.framework = "fastify";
  } else if (allDeps["hono"]) {
    stack.framework = "hono";
  }

  // Styling
  if (
    existsSync(join(projectDir, "tailwind.config.ts")) ||
    existsSync(join(projectDir, "tailwind.config.js")) ||
    allDeps["tailwindcss"]
  ) {
    stack.styling = "tailwind";
  } else if (allDeps["styled-components"]) {
    stack.styling = "styled-components";
  } else if (allDeps["@emotion/react"] || allDeps["@emotion/styled"]) {
    stack.styling = "emotion";
  }

  // Test runner
  if (
    existsSync(join(projectDir, "vitest.config.ts")) ||
    existsSync(join(projectDir, "vitest.config.js")) ||
    allDeps["vitest"]
  ) {
    stack.testRunner = "vitest";
  } else if (
    existsSync(join(projectDir, "jest.config.ts")) ||
    existsSync(join(projectDir, "jest.config.js")) ||
    allDeps["jest"]
  ) {
    stack.testRunner = "jest";
  } else if (allDeps["playwright"] || allDeps["@playwright/test"]) {
    stack.testRunner = "playwright";
  }

  // Linter
  if (
    existsSync(join(projectDir, "biome.json")) ||
    existsSync(join(projectDir, "biome.jsonc")) ||
    allDeps["@biomejs/biome"]
  ) {
    stack.linter = "biome";
  } else if (
    existsSync(join(projectDir, ".eslintrc.js")) ||
    existsSync(join(projectDir, ".eslintrc.json")) ||
    existsSync(join(projectDir, "eslint.config.js")) ||
    existsSync(join(projectDir, "eslint.config.ts")) ||
    allDeps["eslint"]
  ) {
    stack.linter = "eslint";
  }

  // Package manager
  if (existsSync(join(projectDir, "pnpm-lock.yaml")) || existsSync(join(projectDir, "pnpm-workspace.yaml"))) {
    stack.packageManager = "pnpm";
  } else if (existsSync(join(projectDir, "yarn.lock"))) {
    stack.packageManager = "yarn";
  } else if (existsSync(join(projectDir, "bun.lockb")) || existsSync(join(projectDir, "bun.lock"))) {
    stack.packageManager = "bun";
  } else if (existsSync(join(projectDir, "package-lock.json"))) {
    stack.packageManager = "npm";
  }

  // Conventions: module type
  if (pkg["type"] === "module") {
    conventions["modules"] = "ESM (type: module)";
  }

  return { stack: filterUndefined(stack), conventions };
}

/**
 * Detect which AI agents are configured in the project.
 */
export function detectAgents(projectDir: string): string[] {
  const agents: string[] = [];

  if (
    existsSync(join(projectDir, ".claude")) ||
    existsSync(join(projectDir, "CLAUDE.md"))
  ) {
    agents.push("claude");
  }

  if (existsSync(join(projectDir, ".cursorrules"))) {
    agents.push("cursor");
  }

  if (existsSync(join(projectDir, "AGENTS.md"))) {
    agents.push("codex");
  }

  return agents;
}

function stripRange(version: string): string {
  return version.replace(/^[\^~>=<]+/, "");
}

function filterUndefined(obj: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}
