/**
 * Simple terminal formatting utilities.
 * No external dependencies — just ANSI escape codes.
 */

const isColorSupported =
  process.env["NO_COLOR"] === undefined &&
  process.env["TERM"] !== "dumb" &&
  process.stdout.isTTY;

function wrap(code: number, resetCode: number) {
  return (text: string): string =>
    isColorSupported ? `\x1b[${code}m${text}\x1b[${resetCode}m` : text;
}

export const bold = wrap(1, 22);
export const dim = wrap(2, 22);
export const green = wrap(32, 39);
export const yellow = wrap(33, 39);
export const cyan = wrap(36, 39);
export const red = wrap(31, 39);

export function log(message: string): void {
  console.log(message);
}

export function success(message: string): void {
  console.log(`${green("✓")} ${message}`);
}

export function warn(message: string): void {
  console.log(`${yellow("!")} ${message}`);
}

export function error(message: string): void {
  console.error(`${red("✗")} ${message}`);
}

export function heading(message: string): void {
  console.log(`\n${bold(message)}`);
}
