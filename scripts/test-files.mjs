import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const TEST_DIRS = new Set([
  "__tests__", "__snapshots__", "__mocks__", "test", "tests", "spec", "e2e", "cypress", "fixtures"
]);

export function isTestFile(filePath) {
  const normalized = String(filePath).replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  const base = parts.pop() || "";
  if (/\.(test|spec)\.[^/]+$/.test(base) || base.endsWith(".snap")) return true;
  if (/^test_.*\.py$/.test(base) || /_test\.(py|go)$/.test(base) || /_spec\.rb$/.test(base) || base === "conftest.py") return true;
  return parts.some((part) => TEST_DIRS.has(part));
}

export function git(args, cwd) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: result.status === 0, out: (result.stdout || "").trim(), raw: result.stdout || "", err: (result.stderr || "").trim() };
}

export function repoRoot(start) {
  const result = git(["rev-parse", "--show-toplevel"], start);
  return result.ok ? result.out : null;
}

export function currentBranch(root) {
  const result = git(["branch", "--show-current"], root);
  return result.ok ? result.out : "";
}

export function lockPath(root) {
  return path.join(root, ".devflow", "test-lock.json");
}

export function readLock(root, explicitPath) {
  const file = explicitPath ? path.resolve(root, explicitPath) : lockPath(root);
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}
