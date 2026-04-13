import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { detectStack } from "../utils/detect.js";
import * as fmt from "../utils/format.js";

export async function init(args: string[]): Promise<void> {
  const isOrg = args.includes("--org");

  if (isOrg) {
    await initOrg();
  } else {
    await initProject();
  }
}

async function initOrg(): Promise<void> {
  const home = homedir();
  const cascadeDir = join(home, ".cascade");
  const contextFile = join(cascadeDir, "context.ts");

  if (existsSync(contextFile)) {
    fmt.warn(`Org context already exists at ${contextFile}`);
    return;
  }

  mkdirSync(cascadeDir, { recursive: true });

  const content = `import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "org",

  // Organization-wide rules that apply to all projects.
  // These have the lowest specificity — any project or feature can override them.
  rules: [
    // "Never hardcode secrets",
    // "Always write tests for new functionality",
    // "Use semantic commit messages",
  ],
});
`;

  writeFileSync(contextFile, content);
  fmt.success(`Created org context at ${fmt.cyan(contextFile)}`);
  fmt.log(`  This applies to all projects as the lowest-specificity layer.`);
  fmt.log(`  Edit it to add your organization-wide conventions.\n`);
}

async function initProject(): Promise<void> {
  const projectDir = resolve(".");

  // Check we're in a plausible project root
  if (!existsSync(join(projectDir, "package.json")) && !existsSync(join(projectDir, ".git"))) {
    fmt.error(
      "No package.json or .git found in current directory.\n" +
        "  Run this command from your project root.",
    );
    process.exit(1);
  }

  const cascadeDir = join(projectDir, ".cascade");
  const contextFile = join(cascadeDir, "context.ts");

  if (existsSync(contextFile)) {
    fmt.warn(`Project context already exists at ${contextFile}`);
    return;
  }

  // Auto-detect the stack
  fmt.heading("Cascade init");
  fmt.log("Detecting project stack...\n");

  const detected = detectStack(projectDir);

  // Show what we found
  if (Object.keys(detected.stack).length > 0) {
    fmt.log(fmt.bold("  Detected stack:"));
    for (const [key, value] of Object.entries(detected.stack)) {
      fmt.log(`    ${fmt.dim(key)}: ${fmt.cyan(value)}`);
    }
    fmt.log("");
  }

  if (Object.keys(detected.conventions).length > 0) {
    fmt.log(fmt.bold("  Detected conventions:"));
    for (const [key, value] of Object.entries(detected.conventions)) {
      fmt.log(`    ${fmt.dim(key)}: ${fmt.cyan(value)}`);
    }
    fmt.log("");
  }

  // Generate the context file
  mkdirSync(cascadeDir, { recursive: true });

  const stackEntries = Object.entries(detected.stack)
    .map(([k, v]) => `    ${k}: "${v}",`)
    .join("\n");

  const conventionEntries = Object.entries(detected.conventions)
    .map(([k, v]) => `    ${k}: "${v}",`)
    .join("\n");

  const content = `import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "project",

  stack: {
${stackEntries}
  },

${conventionEntries ? `  conventions: {\n${conventionEntries}\n  },\n` : "  // conventions: {},\n"}
  rules: [
    // Add project-specific rules here.
    // These override org-level rules and are inherited by features.
  ],
});
`;

  writeFileSync(contextFile, content);
  fmt.success(`Created ${fmt.cyan(".cascade/context.ts")} with detected stack`);

  // Add .cascade to .gitignore note
  const gitignorePath = join(projectDir, ".gitignore");
  if (existsSync(gitignorePath)) {
    const gitignore = await import("node:fs").then((m) =>
      m.readFileSync(gitignorePath, "utf-8"),
    );
    if (!gitignore.includes(".cascade/resolved.json")) {
      fmt.log("");
      fmt.warn(
        `Consider adding to .gitignore:\n    .cascade/resolved.json`,
      );
    }
  }

  fmt.log("");
  fmt.log("Next steps:");
  fmt.log(`  1. Edit ${fmt.cyan(".cascade/context.ts")} to refine your project context`);
  fmt.log(`  2. Run ${fmt.cyan("cascade new spec <name>")} to create your first spec`);
  fmt.log(`  3. Run ${fmt.cyan("cascade emit")} to generate agent config files`);
  fmt.log("");
}
