import { defineContext } from "@cascade/core";

export default defineContext({
  layer: "feature",

  // Context specific to the "auth" feature.
  // Inherits from project-level context, can override with higher specificity.

  // stack: {
  //   styling: "css-modules",  // override project-level styling for this feature
  // },

  // conventions: {
  //   tests: "integration tests required",
  // },

  conventions: {
    tests: "integration tests with real database, never mock auth flows",
  },

  rules: [
    "All auth endpoints must use rate limiting",
    "Session tokens must be httpOnly, Secure, SameSite=Strict",
    "Never log or expose token values in error responses",
  ],
});
