# Cascade — Implementation Plan

## What's Built (Phase 1 + Phase 2)

### @cascade/core — the heart
- **Type system** (`types.ts`): `ContextConfig`, `SpecConfig`, `ResolvedPlan`, `EvalConfig`, `Layer`, `pin()`
- **`defineContext()` / `defineSpec()`** — user-facing config helpers (like Vite's `defineConfig`)
- **Cascade resolver** (`cascade/resolver.ts`): sorts by specificity, validates no same-layer conflicts, deep-merges with higher-specificity-wins, `!` prefix rule removals, `pin()` override prevention
- **File parser** (`spec/parser.ts`): discovers context files by walking up directory tree, loads `.context.ts` and `.spec.ts` via dynamic import
- **21 unit tests** covering merge, specificity, rule removal, pinning, conflicts, spec attachment, full 4-layer cascade

### @cascade/adapters — the output layer
- **Claude adapter** → CLAUDE.md (Stack, Conventions, Rules, Current Task, Verification)
- **Cursor adapter** → .cursorrules
- **Markdown adapter** → AGENT.md (generic)
- **JSON adapter** → .cascade/resolved.json (machine-readable)
- **5 unit tests** for Claude adapter

### @cascade/cli — the developer interface
- `cascade init` — auto-detects stack from package.json, tsconfig, tailwind, etc.
- `cascade init --org` — creates `~/.cascade/context.ts` for org defaults
- `cascade new context <path>` — creates feature-level context with template
- `cascade new spec <path>` — creates spec with template
- `cascade resolve <spec>` — resolves full cascade, prints merged plan
- `cascade emit [--adapter X] [--spec X]` — emits to agent config files
- `cascade status` — shows discovered cascade layers

### Example: solo-react-app
- Full working example with project context + feature context + spec
- Demonstrates: auto-detection, multi-layer cascade, spec resolution, CLAUDE.md emission

---

## What's Next

### Phase 3: Emit Watch + Validate
**Goal**: Make the workflow seamless and add the eval validation layer.

- [ ] `cascade emit --watch` — watch context/spec files, re-emit on change (use `fs.watch` or `chokidar`)
- [ ] `cascade validate <spec>` — run pre-execution evals against the resolved plan
  - Parse eval criteria and check them against the plan structure
  - Output pass/fail with clear messages
  - Exit code 1 on failure (CI-friendly)
- [ ] Hierarchical emit — emit root CLAUDE.md from project context, subdirectory CLAUDE.md from feature contexts
  - Root `CLAUDE.md` = org + project layers (stable)
  - `features/auth/CLAUDE.md` = org + project + feature layers
  - Task-level specs are NOT persisted as CLAUDE.md — resolved on-demand

### Phase 4: Polish + Developer Experience
**Goal**: Make `npx cascade` work, add a Codex adapter, polish the output.

- [ ] Single `cascade` npm package that re-exports core + cli + adapters
- [ ] `npx cascade init` zero-install experience
- [ ] Codex adapter → AGENTS.md format
- [ ] Windsurf adapter → .windsurfrules format
- [ ] Better init templates — detect more stacks (Python/Django, Go, Rust)
- [ ] `cascade diff` — show what changed between two resolutions
- [ ] Error messages with suggestions (like Rust compiler errors)

### Phase 5: Advanced Features (post-MVP)
**Goal**: Build the reconciliation engine and dev tools.

- [ ] **Reconciliation engine** — when specs or context change, diff the plan and compute minimal updates. This is the React reconciler equivalent.
- [ ] **Eval runtime** — actually execute eval checks, not just declare them
  - Pre-evals: validate plan structure before agent starts
  - Runtime evals: hook into agent execution (MCP tool? Claude Code hook?)
  - Post-evals: check acceptance criteria after agent completes
- [ ] **Dev tools**:
  - Cascade inspector: visual tree of all layers and how they merge
  - Context debugger: "why did this rule appear?" (like CSS DevTools computed styles)
  - Eval dashboard: pass/fail status for all specs
- [ ] **Spec composition**: specs that import other specs, dependency resolution
- [ ] **Context variables**: like CSS custom properties, cascading through the tree
- [ ] **Community adapters**: plugin system for third-party agent adapters

### Phase 6: Ecosystem + Commercialization
**Goal**: Open-source launch and ecosystem growth.

- [ ] README.md + docs site (Astro or Vitepress)
- [ ] GitHub Actions integration (validate specs in CI)
- [ ] VS Code extension (spec authoring, cascade visualization)
- [ ] Claude Code slash command (`/cascade` to resolve and apply context)
- [ ] Open-source launch (MIT license)

---

## Architecture Decisions

| Decision | Choice | Why |
|----------|--------|-----|
| File format | TypeScript config files | IDE autocomplete, composable via imports, familiar |
| Monorepo tool | pnpm + Turborepo | Fast, workspace-native, industry standard |
| Build tool | tsup | Zero-config ESM builds with DTS |
| Test runner | Vitest | Fast, ESM-native, compatible with our stack |
| CLI framework | Hand-rolled | Only ~5 commands, no need for heavy deps |
| Agent integration | Adapter pattern | Agent-agnostic core, agent-specific pure functions |
| Cascade direction | Walk up directory tree | Matches CSS cascade (specific overrides general) |
| Emit strategy | Hierarchical | Root CLAUDE.md + subdirectory CLAUDE.md files |

## Key Files

| File | Purpose |
|------|---------|
| `packages/core/src/types.ts` | All type definitions — the public API contract |
| `packages/core/src/cascade/resolver.ts` | The cascade resolution algorithm — heart of the framework |
| `packages/core/src/spec/parser.ts` | File discovery and loading |
| `packages/core/src/cascade/resolver.test.ts` | 21 tests for the resolver |
| `packages/cli/src/commands/init.ts` | Init with auto-detection |
| `packages/cli/src/commands/emit.ts` | Core workflow: resolve → adapt → write |
| `packages/cli/src/utils/detect.ts` | Stack auto-detection from config files |
| `packages/adapters/src/claude.ts` | CLAUDE.md adapter — template for all others |

## Prompt for Continuing

If starting a new Claude session to continue work, use:

> "I'm building Cascade — an open-source framework for AI-native engineering. Read VISION.md for the concept and PLAN.md for the implementation status. The core (resolver + types + parser), CLI (init/new/resolve/emit/status), and adapters (claude/cursor/markdown/json) are built and tested. Continue with Phase 3: emit --watch, validate command, and hierarchical emit."
