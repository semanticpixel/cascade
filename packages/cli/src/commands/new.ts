import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import * as fmt from "../utils/format.js";

export async function newResource(args: string[]): Promise<void> {
  const type = args[0];
  const path = args[1];

  if (!type || !path) {
    fmt.error("Usage: cascade new <context|spec> <path>");
    fmt.log("  cascade new context auth        → .cascade/features/auth/context.ts");
    fmt.log("  cascade new spec auth/login     → specs/auth/login.spec.ts");
    process.exit(1);
  }

  switch (type) {
    case "context":
      await newContext(path);
      break;
    case "spec":
      await newSpec(path);
      break;
    default:
      fmt.error(`Unknown resource type: ${type}. Use "context" or "spec".`);
      process.exit(1);
  }
}

async function newContext(path: string): Promise<void> {
  const projectDir = resolve(".");
  const filePath = join(projectDir, path, ".cascade", "context.ts");

  if (existsSync(filePath)) {
    fmt.warn(`Context already exists at ${filePath}`);
    return;
  }

  mkdirSync(dirname(filePath), { recursive: true });

  // Derive a readable name from the path
  const featureName = path.split("/").pop() || path;

  const content = `import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "feature",

  // Context specific to the "${featureName}" feature.
  // Inherits from project-level context, can override with higher specificity.

  // stack: {
  //   styling: "css-modules",  // override project-level styling for this feature
  // },

  // conventions: {
  //   tests: "integration tests required",
  // },

  rules: [
    // Add feature-specific rules here.
    // Example: "All ${featureName} endpoints require authentication",
  ],
});
`;

  writeFileSync(filePath, content);
  fmt.success(`Created feature context at ${fmt.cyan(filePath)}`);
}

async function newSpec(path: string): Promise<void> {
  const projectDir = resolve(".");
  const filePath = join(projectDir, "specs", `${path}.spec.ts`);

  if (existsSync(filePath)) {
    fmt.warn(`Spec already exists at ${filePath}`);
    return;
  }

  mkdirSync(dirname(filePath), { recursive: true });

  // Derive name from the last segment of the path
  const name = path.split("/").pop() || path;

  const content = `import { defineSpec } from "@cascade/core";

export default defineSpec({
  name: "${name}",
  description: "", // What does this spec accomplish?

  props: {
    // Typed constraints for this task.
    // Example: provider: "google", maxRetries: 3
  },

  acceptance: [
    // What does "done" look like?
    // Example: "User can sign in with Google"
  ],

  // depends: ["other/spec-name"],

  eval: {
    pre: [
      // Checked BEFORE execution — validates the plan.
      // Example: "Plan must include error handling"
    ],
    // runtime: [
    //   // Guardrails DURING execution.
    //   // Example: "Never modify production database directly"
    // ],
    // post: [
    //   // Checked AFTER execution. If omitted, acceptance criteria are used.
    // ],
  },
});
`;

  writeFileSync(filePath, content);
  fmt.success(`Created spec at ${fmt.cyan(filePath)}`);
  fmt.log(`  Edit it to define your task's intent, then run:`);
  fmt.log(`  ${fmt.cyan(`cascade resolve ${path}`)}`);
  fmt.log("");
}
