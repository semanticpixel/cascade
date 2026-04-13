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
    "New users get a record in the users table",
    "Existing users get their session refreshed, not duplicated",
  ],

  depends: ["auth/session-management"],

  eval: {
    pre: [
      "Plan must include CSRF protection for the OAuth callback",
      "Callback route must not conflict with existing routes",
    ],
    runtime: [
      "Never store raw OAuth tokens in client-accessible cookies",
      "Never log token values, even at debug level",
    ],
  },
});
