# Cascade

**The context cascade for AI-native engineering.**

Cascade gives you a formal model for what your AI agent should know — with scoping, inheritance, and specificity rules inspired by CSS. Write typed specs. Define layered context. Emit to any agent.

```
Plan = f(Spec, Context)
```

## The Problem

Right now, context for AI coding agents is a mess. CLAUDE.md files, .cursorrules, scattered instructions — it's all flat, manually curated, and doesn't compose. You either give the agent too much context (noise) or too little (missing information).

There's no scoping. No inheritance. No cascade.

Cascade fixes this.

## How It Works

### 1. Define context at each layer

```ts
// .cascade/context.ts (project level)
import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "project",
  stack: {
    framework: "next@15",
    language: "typescript",
    styling: "tailwind",
  },
  rules: [
    "Use server components by default",
    "All API routes return typed Response objects",
  ],
});
```

```ts
// features/auth/.cascade/context.ts (feature level — higher specificity)
import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "feature",
  rules: [
    "All auth endpoints must use rate limiting",
    "Session tokens must be httpOnly, Secure, SameSite=Strict",
  ],
});
```

### 2. Write a spec for your task

```ts
// features/auth/specs/google-oauth.spec.ts
import { defineSpec } from "@cascade/core";

export default defineSpec({
  name: "google-oauth",
  description: "Add Google OAuth sign-in to the authentication flow",
  props: {
    provider: "google",
    scopes: ["email", "profile"],
    callbackRoute: "/api/auth/callback/google",
  },
  acceptance: [
    "User can click 'Sign in with Google' on /login",
    "OAuth flow completes and creates a session cookie",
  ],
  eval: {
    pre: ["Plan must include CSRF protection for the OAuth callback"],
    runtime: ["Never store raw OAuth tokens in client-accessible cookies"],
  },
});
```

### 3. Resolve and emit

```bash
cascade resolve auth/google-oauth   # merge all layers + spec into a plan
cascade emit --adapter claude        # generate a scoped CLAUDE.md
```

The cascade merges project context + feature context + spec into a single resolved plan, then emits it in the format your agent expects. Your agent now has precisely the right context — not everything, not nothing, but exactly what it needs for this task.

## The Cascade Model

Context flows through four layers, ordered by specificity:

```
org         → lowest specificity (company-wide defaults)
  project   → tech stack, patterns, conventions  
    feature → feature-specific rules and context
      task  → highest specificity (the current spec)
```

Higher-specificity layers override lower ones. Rules accumulate. Prefix a rule with `!` to remove a parent rule. Wrap a value in `pin()` to prevent child layers from overriding it.

This is CSS specificity, but for what your AI agent knows.

## Quick Start

```bash
# In your project
npx cascade init                    # auto-detects your stack
cascade new spec auth/login         # create a spec
cascade resolve auth/login          # see the merged plan
cascade emit                        # generate agent config files
```

`cascade init` reads your `package.json`, `tsconfig.json`, `tailwind.config.*`, and other config files to auto-detect your stack and generate a starting context.

## CLI Commands

| Command | Description |
|---------|-------------|
| `cascade init` | Scaffold `.cascade/context.ts` with auto-detected stack |
| `cascade init --org` | Create `~/.cascade/context.ts` for org-wide defaults |
| `cascade new context <path>` | Create a feature-level context file |
| `cascade new spec <path>` | Create a spec from template |
| `cascade resolve [spec]` | Resolve the cascade and print the merged plan |
| `cascade emit [--adapter X]` | Emit resolved context to agent config files |
| `cascade status` | Show the cascade tree and active layers |

## Agent Adapters

Cascade is agent-agnostic. It emits to whatever agent you use:

| Adapter | Output | Agent |
|---------|--------|-------|
| `claude` | `CLAUDE.md` | Claude Code |
| `cursor` | `.cursorrules` | Cursor |
| `markdown` | `AGENT.md` | Any agent |
| `json` | `.cascade/resolved.json` | Programmatic use |

Auto-detection: if `.claude/` exists in your project, Cascade emits CLAUDE.md. If `.cursorrules` exists, it emits that. Override with `--adapter`.

## Three Primitives

| Primitive | Analogy | Purpose |
|-----------|---------|---------|
| **Spec** | React Component | Typed, composable unit of engineering intent |
| **Context Cascade** | CSS Cascade | Scoped, inherited context with specificity rules |
| **Eval** | TypeScript | Continuous verification shipped with every spec |

Read [VISION.md](./VISION.md) for the full conceptual framing.

## Project Structure

```
packages/
  @cascade/core       # Resolver, parser, types (zero external deps)
  @cascade/cli        # CLI commands
  @cascade/adapters   # Agent output adapters
```

## Development

```bash
pnpm install
pnpm turbo build      # build all packages
pnpm turbo test       # run tests
```

## License

MIT
