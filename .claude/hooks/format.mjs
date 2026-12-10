// PostToolUse hook: format the file Claude just edited with the project's Prettier.
// Never blocks an edit; silent on success so it costs no tokens.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

let raw = "";
process.stdin.on("data", (chunk) => {
  raw += chunk;
});
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw);
    const file = input?.tool_input?.file_path;
    if (!file || !/\.(ts|tsx|js|mjs|cjs|css|json|md)$/.test(file)) return;
    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const bin = path.join(root, "node_modules", "prettier", "bin", "prettier.cjs");
    if (!existsSync(bin) || !existsSync(file)) return;
    execFileSync(process.execPath, [bin, "--write", "--log-level", "silent", file], {
      cwd: root,
      stdio: "ignore",
      timeout: 20000,
    });
  } catch {
    // Formatting problems must never interrupt editing.
  }
});
