export { defineContext } from "./context.js";
export { defineSpec } from "./spec/define.js";
export { resolve } from "./cascade/resolver.js";
export { CascadeConflictError } from "./cascade/resolver.js";
export {
  discoverContextFiles,
  loadContextFile,
  loadContextLayers,
  loadSpecFile,
} from "./spec/parser.js";
export { pin, isPinned } from "./types.js";

export type {
  ContextConfig,
  SpecConfig,
  ResolvedPlan,
  EvalConfig,
  Layer,
  LayerName,
  Pinned,
  ResolvedContext,
  ResolutionMetadata,
} from "./types.js";

export type { ResolveOptions } from "./cascade/resolver.js";
