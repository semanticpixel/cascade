import { init } from "./commands/init.js";
import { newResource } from "./commands/new.js";
import { resolveCmd } from "./commands/resolve.js";
import { emit } from "./commands/emit.js";
import { status } from "./commands/status.js";

const HELP = `
cascade — the context cascade for AI-native engineering

Usage:
  cascade <command> [options]

Commands:
  init                  Scaffold .cascade/ in current project (auto-detects stack)
  init --org            Create ~/.cascade/context.ts for org-wide defaults
  new context <path>    Create a feature-level context file
  new spec <path>       Create a spec file from template
  resolve [path]        Resolve the cascade and print the merged plan
  emit [--adapter X]    Emit resolved context to agent config files
  status                Show the cascade tree and active layers

Options:
  --help, -h            Show this help message
  --version, -v         Show version

Examples:
  cascade init
  cascade new spec auth/google-oauth
  cascade resolve auth/google-oauth
  cascade emit --adapter claude
  cascade emit --watch
`.trim();

const VERSION = "0.1.0";

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(HELP);
    return;
  }

  if (args.includes("--version") || args.includes("-v")) {
    console.log(VERSION);
    return;
  }

  const command = args[0];
  const rest = args.slice(1);

  switch (command) {
    case "init":
      await init(rest);
      break;
    case "new":
      await newResource(rest);
      break;
    case "resolve":
      await resolveCmd(rest);
      break;
    case "emit":
      await emit(rest);
      break;
    case "status":
      await status(rest);
      break;
    default:
      console.error(`Unknown command: ${command}\n`);
      console.log(HELP);
      process.exit(1);
  }
}

main().catch((err: Error) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
