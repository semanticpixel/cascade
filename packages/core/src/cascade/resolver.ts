import {
  type ContextConfig,
  type EvalConfig,
  type Layer,
  type LayerName,
  LAYER_SPECIFICITY,
  type ResolvedContext,
  type ResolvedPlan,
  type ResolutionMetadata,
  type SpecConfig,
  isPinned,
} from "../types.js";

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface ResolveOptions {
  /** Context layers to resolve, in any order (will be sorted by specificity). */
  layers: Layer[];

  /** Optional spec to attach to the resolved plan. */
  spec?: SpecConfig;

  /** Absolute path to the spec file, for metadata. */
  specPath?: string;
}

/**
 * Resolve the cascade: merge context layers by specificity, attach spec,
 * and produce a `ResolvedPlan`.
 *
 * This is the core algorithm — the equivalent of React's reconciler.
 *
 * Algorithm:
 * 1. Sort layers by specificity (lowest first)
 * 2. Validate no same-layer conflicts exist
 * 3. Deep-merge layers: higher specificity wins for objects, arrays concatenate
 * 4. Process `!` prefix removals in rule arrays
 * 5. Unpin `pin()` wrapped values
 * 6. Attach spec and merge evals
 * 7. Return ResolvedPlan
 */
export function resolve(options: ResolveOptions): ResolvedPlan {
  const { layers, spec, specPath } = options;

  // 1. Sort by specificity (lowest first — org, project, feature, task)
  const sorted = [...layers].sort((a, b) => a.specificity - b.specificity);

  // 2. Validate no same-layer conflicts
  validateNoSameLayerConflicts(sorted);

  // 3 + 4 + 5. Merge layers
  const context = mergeLayers(sorted);

  // 6. Merge evals from spec
  const mergedEval = mergeEvals(
    sorted.flatMap((l) => []), // context layers don't have evals (yet)
    spec?.eval,
    spec?.acceptance,
  );

  // 7. Build metadata
  const metadata: ResolutionMetadata = {
    layers: sorted.map((l) => ({
      name: l.config.layer,
      filePath: l.filePath,
    })),
    specPath,
    resolvedAt: new Date().toISOString(),
  };

  return { context, spec, eval: mergedEval, metadata };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/**
 * Ensure no two layers at the same specificity level define conflicting
 * values for the same key. Same-layer conflicts are always an error.
 */
function validateNoSameLayerConflicts(sorted: Layer[]): void {
  const seen = new Map<LayerName, Layer>();

  for (const layer of sorted) {
    const existing = seen.get(layer.config.layer);
    if (existing) {
      // Two layers at the same level — check for key conflicts
      const conflicts = findKeyConflicts(existing.config, layer.config);
      if (conflicts.length > 0) {
        const conflictList = conflicts
          .map(
            (c) =>
              `  - "${c.key}" in ${c.category}: "${c.valueA}" vs "${c.valueB}"`,
          )
          .join("\n");

        throw new CascadeConflictError(
          `Conflicting values at the "${layer.config.layer}" layer:\n${conflictList}\n` +
            `Sources:\n  1. ${existing.filePath}\n  2. ${layer.filePath}\n\n` +
            `Same-layer conflicts are not allowed. Either merge these into one ` +
            `context file or move one to a different layer.`,
          layer.config.layer,
          conflicts[0].key,
          [existing.filePath, layer.filePath],
        );
      }
    }
    seen.set(layer.config.layer, layer);
  }
}

interface KeyConflict {
  category: string;
  key: string;
  valueA: string;
  valueB: string;
}

function findKeyConflicts(a: ContextConfig, b: ContextConfig): KeyConflict[] {
  const conflicts: KeyConflict[] = [];

  for (const category of ["stack", "conventions", "custom"] as const) {
    const objA = a[category] as Record<string, unknown> | undefined;
    const objB = b[category] as Record<string, unknown> | undefined;
    if (!objA || !objB) continue;

    for (const key of Object.keys(objB)) {
      if (key in objA && stringify(objA[key]) !== stringify(objB[key])) {
        conflicts.push({
          category,
          key,
          valueA: stringify(objA[key]),
          valueB: stringify(objB[key]),
        });
      }
    }
  }

  return conflicts;
}

function stringify(value: unknown): string {
  return JSON.stringify(value) ?? "undefined";
}

// ---------------------------------------------------------------------------
// Merging
// ---------------------------------------------------------------------------

/**
 * Merge an array of layers (sorted by specificity) into a single resolved context.
 *
 * Merge rules:
 * - Object fields (stack, conventions, custom): deep merge, higher specificity wins
 * - Array fields (rules): concatenate, then process `!` prefix removals
 * - Pinned values: cannot be overridden by child layers
 */
function mergeLayers(sorted: Layer[]): ResolvedContext {
  const result: ResolvedContext = {
    stack: {},
    conventions: {},
    rules: [],
    custom: {},
  };

  // Track which keys are pinned and by which layer
  const pinned = new Set<string>();

  for (const layer of sorted) {
    const config = layer.config;

    // Merge object fields
    mergeObjectField(result.stack, config.stack, pinned, "stack");
    mergeObjectField(
      result.conventions,
      config.conventions,
      pinned,
      "conventions",
    );
    mergeObjectField(result.custom, config.custom, pinned, "custom");

    // Accumulate rules
    if (config.rules) {
      result.rules.push(...config.rules);
    }
  }

  // Process rule removals: rules prefixed with `!` remove matching parent rules
  result.rules = processRuleRemovals(result.rules);

  return result;
}

/**
 * Merge a source object into a target object, respecting pinned values.
 *
 * Higher-specificity layers override lower ones (since we iterate in order).
 * If a key is pinned, it cannot be overridden.
 */
function mergeObjectField(
  target: Record<string, unknown>,
  source: Record<string, unknown> | undefined,
  pinned: Set<string>,
  prefix: string,
): void {
  if (!source) return;

  for (const [key, value] of Object.entries(source)) {
    const qualifiedKey = `${prefix}.${key}`;

    // If this key was pinned by a lower-specificity layer, skip override
    if (pinned.has(qualifiedKey)) continue;

    if (isPinned(value)) {
      // This layer is pinning the value — set it and mark as pinned
      target[key] = value.value;
      pinned.add(qualifiedKey);
    } else {
      // Normal merge — higher specificity wins (later in iteration = higher)
      target[key] = value;
    }
  }
}

/**
 * Process `!` prefix removals in a rule array.
 *
 * A rule like `"!Never use default exports"` removes any previously-declared
 * rule that matches `"Never use default exports"`. The negation rule itself
 * is also removed from the final output.
 */
function processRuleRemovals(rules: string[]): string[] {
  const removals = new Set<string>();
  const kept: string[] = [];

  // First pass: collect all removals
  for (const rule of rules) {
    if (rule.startsWith("!")) {
      removals.add(rule.slice(1));
    }
  }

  // Second pass: filter out removed rules and the removal directives themselves
  for (const rule of rules) {
    if (rule.startsWith("!")) continue; // skip the negation directive
    if (removals.has(rule)) continue; // skip the removed rule
    kept.push(rule);
  }

  return kept;
}

// ---------------------------------------------------------------------------
// Eval merging
// ---------------------------------------------------------------------------

/**
 * Merge eval configs. Spec evals take highest priority.
 * If no explicit `eval.post` is provided, `acceptance` criteria become post-evals.
 */
function mergeEvals(
  _contextEvals: EvalConfig[],
  specEval?: EvalConfig,
  acceptance?: string[],
): EvalConfig {
  const result: EvalConfig = {
    pre: [],
    runtime: [],
    post: [],
  };

  // Spec evals
  if (specEval) {
    if (specEval.pre) result.pre!.push(...specEval.pre);
    if (specEval.runtime) result.runtime!.push(...specEval.runtime);
    if (specEval.post) result.post!.push(...specEval.post);
  }

  // If no explicit post-evals, use acceptance criteria
  if (result.post!.length === 0 && acceptance) {
    result.post!.push(...acceptance);
  }

  return result;
}

// ---------------------------------------------------------------------------
// Error class
// ---------------------------------------------------------------------------

export class CascadeConflictError extends Error {
  readonly type = "cascade-conflict" as const;
  readonly layer: LayerName;
  readonly key: string;
  readonly sources: [string, string];

  constructor(
    message: string,
    layer: LayerName,
    key: string,
    sources: [string, string],
  ) {
    super(message);
    this.name = "CascadeConflictError";
    this.layer = layer;
    this.key = key;
    this.sources = sources;
  }
}
