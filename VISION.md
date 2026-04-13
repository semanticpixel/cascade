# Cascade — The React for AI-Native Software Engineering

## The Core Insight

React's fundamental insight was: **UI is a pure function of state.** You describe what you want, React figures out how to get there. Before React, you imperatively mutated the DOM. After React, you declared intent and the framework reconciled.

Cascade is the same paradigm shift, one layer up:

**Before:** Engineers write code → Frameworks help them write better code
**Now:** Engineers express intent → Cascade helps them express better intent

The missing framework is: **Engineering outcomes are a pure function of intent and context.**

Or to say it more sharply: **Intent is the new code. Cascade is the runtime for intent.**

## The Three Primitives

Cascade's three primitives map perfectly to the three things React gave us, just at a higher level of abstraction:

| React World | Cascade | What it does |
|---|---|---|
| **Component** | **Spec** | Composable, typed unit with interfaces |
| **Context API + CSS** | **Context Cascade** | Scoped data that flows through the tree |
| **TypeScript** | **Eval** | Continuous verification as a first-class citizen |

And the runtime beneath them:

| React Runtime | Cascade Runtime | What it does |
|---|---|---|
| Virtual DOM | **Plan** | Intermediate representation between intent and execution |
| Reconciler | **Reconciler** | Diffs desired state vs current state, computes minimal actions |
| DOM mutations | **Agent Actions** | Managed side effects with lifecycle awareness |

## 1. Specs Are Components

A React component encapsulates UI + behavior. A **Spec** encapsulates **intent + constraints + acceptance criteria**. And crucially, specs compose:

```
FeatureSpec
├── imports APISpec (contract it depends on)
├── imports DesignSpec (visual constraints)
├── imports DataSpec (schema requirements)
├── props: { audience, platform, deadline }
├── constraints: [ "must not break existing auth flow" ]
└── acceptance: [ "user can reset password in < 3 steps" ]
```

Just as `<Button>` renders to DOM nodes, a `FeatureSpec` renders to a **Plan** — the sequence of actions an agent should take. You don't write the plan. You write the spec. The framework renders.

## 2. Context Cascade Is CSS for What Agents Know

Right now, context for AI agents is like inline styles in 2010 — everything is flat, manually curated, and doesn't compose. CLAUDE.md files, conversation history, tool descriptions, codebase knowledge — it's all one unscoped pile.

What if context had the same formal model as CSS?

```
@layer org {
  /* conventions, hard rules, security policies */
  /* specificity: lowest */
}

@layer project {
  /* tech stack, patterns, architecture decisions */
  /* inherits from org, can override */
}

@layer feature {
  /* specific requirements, related specs */
  /* inherits from project, can override */
}

@layer task {
  /* current step, immediate constraints */
  /* specificity: highest */
}
```

With rules like:
- **Specificity**: task > feature > project > org (just like inline > ID > class > element)
- **Inheritance**: sub-tasks inherit context from parent tasks unless overridden
- **Scoping**: a spec declares what context it needs AND what it excludes
- **Variables**: shared context that cascades through the spec tree (like CSS custom properties)
- **`@layer`**: explicit ordering of context sources

This solves the single biggest problem in AI-native engineering today: **agents either know too much (noise) or too little (missing context), and there's no formal model for getting it right.** Cascade gives engineers the same precision over agent context that CSS gives designers over visual properties.

## 3. Evals Are The Type System

In TypeScript, every function has a type signature. The compiler checks it continuously. Type errors prevent compilation. Types compose.

In Cascade, every spec has an **eval**. The framework runs it continuously. Eval failures prevent execution (or flag for human review). Evals compose — a feature eval includes its sub-spec evals.

Most frameworks treat tests as an afterthought. In Cascade: **the eval IS the spec's type signature.** A spec without an eval is like an `any` type — it technically works but you've opted out of the safety system.

## The Developer Experience Shift

**Today** (jQuery-era of AI orchestration):
1. Write an ad-hoc prompt
2. Manually curate context (paste files, write CLAUDE.md, hope)
3. Run the agent and hope
4. Manually verify output
5. Specs change → start over from scratch

**With Cascade** (React-era of AI orchestration):
1. Write a Spec (typed, composable, with explicit interfaces)
2. Context auto-resolves via cascade rules
3. Framework renders spec + context → Plan → Agent executes
4. Evals run continuously, catching drift early
5. Specs change → framework reconciles, diffs the plan, re-runs only what changed

## What Cascade Is NOT

- It's **not a prompt library** (LangChain, etc.) — those are jQuery. Convenient imperative wrappers. No paradigm shift.
- It's **not an agent** (Cursor, Claude Code, Devin) — those are the browser runtime. Cascade is what people build *on top of* them.
- It's **not a project management tool** (Linear, Jira) — those track work. Cascade *expresses* work as executable, composable, verifiable artifacts.
