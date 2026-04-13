import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "project",

  stack: {
    language: "typescript",
    runtime: "node@>=20",
    framework: "next@15.1.0",
    styling: "tailwind",
    testRunner: "vitest",
  },

  conventions: {
    modules: "ESM (type: module)",
  },

  rules: [
    "Use server components by default, client components only for interactivity",
    "All API routes return typed Response objects",
    "Use server actions over API routes when possible",
    "Colocate tests next to the files they test",
  ],
});
