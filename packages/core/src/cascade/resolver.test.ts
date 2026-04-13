import { describe, expect, it } from "vitest";
import { resolve, CascadeConflictError } from "./resolver.js";
import { type Layer, type SpecConfig, LAYER_SPECIFICITY, pin } from "../types.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeLayer(
  layer: Layer["config"]["layer"],
  config: Partial<Layer["config"]>,
  filePath = `/mock/${layer}/context.ts`,
): Layer {
  return {
    config: { layer, ...config },
    filePath,
    specificity: LAYER_SPECIFICITY[layer],
  };
}

// ---------------------------------------------------------------------------
// Basic resolution
// ---------------------------------------------------------------------------

describe("resolve", () => {
  it("merges layers by specificity — higher wins for object fields", () => {
    const org = makeLayer("org", {
      stack: { runtime: "node@18", framework: "express" },
    });
    const project = makeLayer("project", {
      stack: { runtime: "node@20", styling: "tailwind" },
    });

    const plan = resolve({ layers: [project, org] }); // intentionally out of order

    expect(plan.context.stack).toEqual({
      runtime: "node@20", // project overrides org
      framework: "express", // inherited from org
      styling: "tailwind", // only in project
    });
  });

  it("returns empty defaults when no layers are provided", () => {
    const plan = resolve({ layers: [] });

    expect(plan.context.stack).toEqual({});
    expect(plan.context.conventions).toEqual({});
    expect(plan.context.rules).toEqual([]);
    expect(plan.context.custom).toEqual({});
  });

  it("concatenates rules from all layers", () => {
    const org = makeLayer("org", {
      rules: ["Never hardcode secrets"],
    });
    const project = makeLayer("project", {
      rules: ["Use strict TypeScript"],
    });
    const feature = makeLayer("feature", {
      rules: ["All auth routes need rate limiting"],
    });

    const plan = resolve({ layers: [feature, org, project] });

    expect(plan.context.rules).toEqual([
      "Never hardcode secrets",
      "Use strict TypeScript",
      "All auth routes need rate limiting",
    ]);
  });

  it("merges conventions across layers", () => {
    const project = makeLayer("project", {
      conventions: { components: "src/components/${name}.tsx", tests: "colocated" },
    });
    const feature = makeLayer("feature", {
      conventions: { tests: "separate __tests__ dir" },
    });

    const plan = resolve({ layers: [project, feature] });

    expect(plan.context.conventions).toEqual({
      components: "src/components/${name}.tsx", // inherited
      tests: "separate __tests__ dir", // feature overrides project
    });
  });

  it("merges custom context", () => {
    const org = makeLayer("org", {
      custom: { security: { level: "high" } },
    });
    const project = makeLayer("project", {
      custom: { security: { level: "medium" }, team: "platform" },
    });

    const plan = resolve({ layers: [org, project] });

    expect(plan.context.custom).toEqual({
      security: { level: "medium" }, // project overrides
      team: "platform",
    });
  });
});

// ---------------------------------------------------------------------------
// Rule removals (! prefix)
// ---------------------------------------------------------------------------

describe("rule removals", () => {
  it("removes parent rules when child prefixes with !", () => {
    const org = makeLayer("org", {
      rules: ["Never use default exports", "Always use strict mode"],
    });
    const feature = makeLayer("feature", {
      rules: ["!Never use default exports"],
    });

    const plan = resolve({ layers: [org, feature] });

    expect(plan.context.rules).toEqual(["Always use strict mode"]);
  });

  it("removal with no matching parent rule is silently ignored", () => {
    const project = makeLayer("project", {
      rules: ["!Some rule that does not exist"],
    });

    const plan = resolve({ layers: [project] });

    expect(plan.context.rules).toEqual([]);
  });

  it("multiple removals work", () => {
    const org = makeLayer("org", {
      rules: ["Rule A", "Rule B", "Rule C"],
    });
    const feature = makeLayer("feature", {
      rules: ["!Rule A", "!Rule C", "Rule D"],
    });

    const plan = resolve({ layers: [org, feature] });

    expect(plan.context.rules).toEqual(["Rule B", "Rule D"]);
  });
});

// ---------------------------------------------------------------------------
// Pinning (override prevention)
// ---------------------------------------------------------------------------

describe("pin()", () => {
  it("prevents child layers from overriding a pinned value", () => {
    const project = makeLayer("project", {
      stack: { styling: pin("tailwind") as unknown as string },
    });
    const feature = makeLayer("feature", {
      stack: { styling: "css-modules" },
    });

    const plan = resolve({ layers: [project, feature] });

    expect(plan.context.stack.styling).toBe("tailwind");
  });

  it("unpins the value in the final output", () => {
    const project = makeLayer("project", {
      stack: { styling: pin("tailwind") as unknown as string },
    });

    const plan = resolve({ layers: [project] });

    // The output should be the raw value, not a Pinned wrapper
    expect(plan.context.stack.styling).toBe("tailwind");
    expect(typeof plan.context.stack.styling).toBe("string");
  });

  it("non-pinned values can still be overridden", () => {
    const project = makeLayer("project", {
      stack: { styling: pin("tailwind") as unknown as string, runtime: "node@18" },
    });
    const feature = makeLayer("feature", {
      stack: { styling: "css-modules", runtime: "node@20" },
    });

    const plan = resolve({ layers: [project, feature] });

    expect(plan.context.stack.styling).toBe("tailwind"); // pinned
    expect(plan.context.stack.runtime).toBe("node@20"); // overridden
  });
});

// ---------------------------------------------------------------------------
// Same-layer conflict detection
// ---------------------------------------------------------------------------

describe("same-layer conflicts", () => {
  it("throws CascadeConflictError when same-layer contexts conflict", () => {
    const projectA = makeLayer(
      "project",
      { stack: { runtime: "node@18" } },
      "/path/a/context.ts",
    );
    const projectB = makeLayer(
      "project",
      { stack: { runtime: "node@20" } },
      "/path/b/context.ts",
    );

    expect(() => resolve({ layers: [projectA, projectB] })).toThrow(
      CascadeConflictError,
    );
  });

  it("allows same-layer contexts with non-overlapping keys", () => {
    const projectA = makeLayer(
      "project",
      { stack: { runtime: "node@20" } },
      "/path/a/context.ts",
    );
    const projectB = makeLayer(
      "project",
      { stack: { styling: "tailwind" } },
      "/path/b/context.ts",
    );

    const plan = resolve({ layers: [projectA, projectB] });

    expect(plan.context.stack).toEqual({
      runtime: "node@20",
      styling: "tailwind",
    });
  });

  it("conflict error contains useful details", () => {
    const projectA = makeLayer(
      "project",
      { stack: { runtime: "node@18" } },
      "/repo/.cascade/context.ts",
    );
    const projectB = makeLayer(
      "project",
      { stack: { runtime: "node@20" } },
      "/repo/infra/.cascade/context.ts",
    );

    try {
      resolve({ layers: [projectA, projectB] });
      expect.fail("Should have thrown");
    } catch (e) {
      const err = e as CascadeConflictError;
      expect(err.layer).toBe("project");
      expect(err.key).toBe("runtime");
      expect(err.sources).toEqual([
        "/repo/.cascade/context.ts",
        "/repo/infra/.cascade/context.ts",
      ]);
    }
  });
});

// ---------------------------------------------------------------------------
// Spec attachment
// ---------------------------------------------------------------------------

describe("spec attachment", () => {
  it("attaches spec to the resolved plan", () => {
    const spec: SpecConfig = {
      name: "oauth-google",
      description: "Add Google OAuth",
      acceptance: ["User can sign in with Google"],
    };

    const plan = resolve({
      layers: [makeLayer("project", { stack: { framework: "next@14" } })],
      spec,
      specPath: "/project/specs/oauth.spec.ts",
    });

    expect(plan.spec).toEqual(spec);
    expect(plan.metadata.specPath).toBe("/project/specs/oauth.spec.ts");
  });

  it("uses acceptance criteria as post-evals when no explicit eval.post", () => {
    const spec: SpecConfig = {
      name: "test",
      description: "Test spec",
      acceptance: ["Criterion A", "Criterion B"],
    };

    const plan = resolve({ layers: [], spec });

    expect(plan.eval.post).toEqual(["Criterion A", "Criterion B"]);
  });

  it("prefers explicit eval.post over acceptance criteria", () => {
    const spec: SpecConfig = {
      name: "test",
      description: "Test spec",
      acceptance: ["Acceptance criterion"],
      eval: {
        post: ["Explicit eval"],
      },
    };

    const plan = resolve({ layers: [], spec });

    expect(plan.eval.post).toEqual(["Explicit eval"]);
  });

  it("includes all eval phases from spec", () => {
    const spec: SpecConfig = {
      name: "test",
      description: "Test spec",
      eval: {
        pre: ["Pre check"],
        runtime: ["Runtime guard"],
        post: ["Post verify"],
      },
    };

    const plan = resolve({ layers: [], spec });

    expect(plan.eval.pre).toEqual(["Pre check"]);
    expect(plan.eval.runtime).toEqual(["Runtime guard"]);
    expect(plan.eval.post).toEqual(["Post verify"]);
  });
});

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

describe("metadata", () => {
  it("records layers in specificity order", () => {
    const feature = makeLayer("feature", {}, "/project/features/auth/context.ts");
    const org = makeLayer("org", {}, "/home/.cascade/context.ts");
    const project = makeLayer("project", {}, "/project/.cascade/context.ts");

    const plan = resolve({ layers: [feature, org, project] });

    expect(plan.metadata.layers.map((l) => l.name)).toEqual([
      "org",
      "project",
      "feature",
    ]);
  });

  it("includes resolvedAt timestamp", () => {
    const plan = resolve({ layers: [] });

    expect(plan.metadata.resolvedAt).toBeDefined();
    expect(() => new Date(plan.metadata.resolvedAt)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Full cascade (org -> project -> feature -> task)
// ---------------------------------------------------------------------------

describe("full cascade", () => {
  it("resolves a complete 4-layer cascade", () => {
    const org = makeLayer("org", {
      rules: ["Never hardcode secrets", "Always write tests"],
      stack: { language: "typescript" },
    });
    const project = makeLayer("project", {
      stack: { language: "typescript", framework: "next@14", styling: "tailwind" },
      conventions: { tests: "colocated", components: "src/components/${name}" },
      rules: ["Use server components by default"],
    });
    const feature = makeLayer("feature", {
      stack: { styling: "css-modules" },
      conventions: { tests: "separate __tests__" },
      rules: ["All auth routes need rate limiting", "!Always write tests"],
    });
    const task = makeLayer("task", {
      custom: { deadline: "2026-04-15" },
    });

    const spec: SpecConfig = {
      name: "oauth-google",
      description: "Add Google OAuth sign-in",
      props: { provider: "google", scopes: ["email", "profile"] },
      acceptance: ["User can sign in with Google"],
      eval: { pre: ["Must include CSRF protection"] },
    };

    const plan = resolve({
      layers: [task, feature, org, project], // intentionally scrambled
      spec,
    });

    // Stack: feature overrides project styling, project overrides org language (same value)
    expect(plan.context.stack).toEqual({
      language: "typescript",
      framework: "next@14",
      styling: "css-modules", // feature overrides project
    });

    // Conventions: feature overrides project tests
    expect(plan.context.conventions).toEqual({
      tests: "separate __tests__",
      components: "src/components/${name}",
    });

    // Rules: org + project + feature, minus "Always write tests" (removed by feature)
    expect(plan.context.rules).toEqual([
      "Never hardcode secrets",
      "Use server components by default",
      "All auth routes need rate limiting",
    ]);

    // Custom from task layer
    expect(plan.context.custom).toEqual({ deadline: "2026-04-15" });

    // Spec attached
    expect(plan.spec?.name).toBe("oauth-google");

    // Evals: pre from spec, post falls back to acceptance
    expect(plan.eval.pre).toEqual(["Must include CSRF protection"]);
    expect(plan.eval.post).toEqual(["User can sign in with Google"]);

    // Metadata: 4 layers in order
    expect(plan.metadata.layers).toHaveLength(4);
    expect(plan.metadata.layers.map((l) => l.name)).toEqual([
      "org",
      "project",
      "feature",
      "task",
    ]);
  });
});
