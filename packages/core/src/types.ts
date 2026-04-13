/**
 * The four cascade layers, ordered by specificity (lowest to highest).
 *
 * Like CSS specificity: org < project < feature < task.
 * Higher-specificity layers override lower ones during resolution.
 */
export type LayerName = "org" | "project" | "feature" | "task";

/**
 * Numeric specificity for each layer. Used during merge resolution.
 */
export const LAYER_SPECIFICITY: Record<LayerName, number> = {
  org: 1,
  project: 2,
  feature: 3,
  task: 4,
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

/**
 * A context configuration declared via `defineContext()`.
 *
 * Context files live at each level of the cascade and declare what an AI agent
 * should know at that scope — stack info, conventions, rules, etc.
 */
export interface ContextConfig {
  /** Which cascade layer this context belongs to. */
  layer: LayerName;

  /**
   * Technology stack descriptors.
   * Keys are free-form (runtime, framework, styling, etc.).
   */
  stack?: Record<string, string>;

  /**
   * Project conventions.
   * Keys are free-form (components, tests, imports, etc.).
   */
  conventions?: Record<string, string>;

  /**
   * Rules the agent should follow.
   *
   * During cascade merge, arrays are concatenated (parent + child).
   * Prefix a rule with `!` to REMOVE a matching parent rule (like CSS `unset`).
   */
  rules?: string[];

  /**
   * Arbitrary key-value context that doesn't fit the above categories.
   * Merged with the same specificity rules as `stack` and `conventions`.
   */
  custom?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Pinning (cascade override prevention)
// ---------------------------------------------------------------------------

/**
 * Wraps a value to prevent child layers from overriding it.
 * Like CSS `!important` — use sparingly.
 *
 * ```ts
 * defineContext({
 *   layer: 'project',
 *   stack: { styling: pin('tailwind') },
 * })
 * ```
 */
export interface Pinned<T = unknown> {
  readonly __pinned: true;
  readonly value: T;
}

export function pin<T>(value: T): Pinned<T> {
  return { __pinned: true, value };
}

export function isPinned(value: unknown): value is Pinned {
  return (
    typeof value === "object" &&
    value !== null &&
    "__pinned" in value &&
    (value as Pinned).__pinned === true
  );
}

// ---------------------------------------------------------------------------
// Eval
// ---------------------------------------------------------------------------

/**
 * Evaluation criteria attached to a spec.
 *
 * The "type system" for intent — every spec should ship with evals,
 * just as every function should have a type signature.
 */
export interface EvalConfig {
  /**
   * Checked BEFORE execution.
   * Validates the plan itself (e.g., "plan must include rate limiting").
   */
  pre?: string[];

  /**
   * Checked DURING execution.
   * Guardrails the agent must not violate (e.g., "never call production API").
   */
  runtime?: string[];

  /**
   * Checked AFTER execution.
   * Acceptance criteria (e.g., "user can reset password in < 3 steps").
   */
  post?: string[];
}

// ---------------------------------------------------------------------------
// Spec
// ---------------------------------------------------------------------------

/**
 * A spec configuration declared via `defineSpec()`.
 *
 * Specs are the "components" of the framework — typed, composable units of
 * engineering intent that render into plans.
 */
export interface SpecConfig {
  /** Unique name for this spec (used in `depends` references). */
  name: string;

  /** Human-readable description of what this spec accomplishes. */
  description: string;

  /**
   * Typed properties / constraints for this spec.
   * Free-form key-value pairs — the "props" of the component.
   */
  props?: Record<string, unknown>;

  /**
   * Acceptance criteria — what "done" looks like.
   * These become post-execution evals if no explicit `eval.post` is provided.
   */
  acceptance?: string[];

  /**
   * Names of other specs this spec depends on.
   * Uses slash-separated paths (e.g., "auth/session-management").
   */
  depends?: string[];

  /** Evaluation criteria for this spec. */
  eval?: EvalConfig;
}

// ---------------------------------------------------------------------------
// Layer (resolved intermediate)
// ---------------------------------------------------------------------------

/**
 * A loaded context layer — the context config plus metadata about where it
 * was found on disk.
 */
export interface Layer {
  /** The context configuration. */
  config: ContextConfig;

  /** Absolute path to the context.ts file. */
  filePath: string;

  /** Numeric specificity derived from `config.layer`. */
  specificity: number;
}

// ---------------------------------------------------------------------------
// ResolvedPlan (the output)
// ---------------------------------------------------------------------------

/**
 * The fully resolved plan — the output of the cascade resolution algorithm.
 *
 * This is the "virtual DOM" of the framework: the intermediate representation
 * between intent (specs + context) and execution (agent actions).
 *
 * Adapters consume this to produce agent-specific output (CLAUDE.md, .cursorrules, etc.).
 */
export interface ResolvedPlan {
  /** The merged context from all cascade layers. */
  context: ResolvedContext;

  /** The spec that was resolved, if one was provided. */
  spec?: SpecConfig;

  /** Merged eval criteria from spec + context. */
  eval: EvalConfig;

  /** Metadata about the resolution process. */
  metadata: ResolutionMetadata;
}

/**
 * The merged context after cascade resolution.
 * All layers have been merged according to specificity rules.
 */
export interface ResolvedContext {
  stack: Record<string, string>;
  conventions: Record<string, string>;
  rules: string[];
  custom: Record<string, unknown>;
}

/**
 * Metadata about how the resolution was performed.
 */
export interface ResolutionMetadata {
  /** Layers that were discovered and merged, in specificity order. */
  layers: Array<{
    name: LayerName;
    filePath: string;
  }>;

  /** Absolute path to the spec file, if one was resolved. */
  specPath?: string;

  /** Timestamp of resolution. */
  resolvedAt: string;
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/**
 * Thrown when two context files at the same cascade layer define
 * conflicting values for the same key.
 */
export interface CascadeConflictError {
  type: "cascade-conflict";
  message: string;
  layer: LayerName;
  key: string;
  sources: [string, string];
}
