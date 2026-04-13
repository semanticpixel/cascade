# Cascade

An open-source framework for AI-native software engineering — the "React for the post-code era."

**Core thesis**: `Plan = f(Spec, Context)` — engineering outcomes are a pure function of intent and context.

## Quick Reference

- **VISION.md** — the conceptual framing (what Cascade is, why it exists, the React analogy)
- **PLAN.md** — implementation status, remaining phases, architecture decisions, key files

## Project Structure

```
packages/
  core/       @cascade/core — resolver, parser, types (zero external deps)
  cli/        @cascade/cli — init, new, resolve, emit, status commands
  adapters/   @cascade/adapters — claude, cursor, markdown, json output adapters
examples/
  solo-react-app/  Working example with multi-layer cascade
```

## Commands

```bash
pnpm install              # install deps
pnpm turbo build          # build all packages
pnpm turbo test           # run all tests (26 tests)
pnpm turbo build test     # both
```

## Development

- TypeScript 6, ESM only, tsup for builds, Vitest for tests
- The cascade resolver (`packages/core/src/cascade/resolver.ts`) is the heart
- All adapters are pure functions: `(ResolvedPlan) => string`
- CLI is hand-rolled (no framework dep), entry at `packages/cli/src/index.ts`
- Run the CLI locally: `node packages/cli/dist/index.js <command>`

## Current Status

Phase 1 (Foundation) and Phase 2 (CLI + Adapters) are complete. See PLAN.md for Phase 3+.
