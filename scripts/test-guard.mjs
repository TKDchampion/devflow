#!/usr/bin/env node
// PreToolUse hook. While .devflow/test-lock.json exists for the current branch, reject edits to
// test files and Bash commands that overwrite snapshots or obviously write to test files.
// Exit code 2 blocks the tool call and shows stderr to Claude. This is a guardrail against
// accidents, not a sandbox; test-integrity.mjs is the gate that runs on the staged patch.

import fs from "node:fs";
import path from "node:path";
import { isTestFile, repoRoot, currentBranch, readLock } from "./test-files.mjs";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);

let payload;
try {
  payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
} catch {
  process.exit(0);
}

const start = payload?.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
const root = repoRoot(start);
if (!root) process.exit(0);
const lock = readLock(root);
if (!lock) process.exit(0);
if (lock.branch && lock.branch !== currentBranch(root)) process.exit(0);

const tool = payload?.tool_name || "";
const input = payload?.tool_input || {};

function block(reason) {
  process.stderr.write(
    `devflow 測試鎖（計畫 ${lock.plan}）：${reason}\n` +
    "實作階段不能修改測試或測試的預期結果。測試失敗時請修正實作；認為測試本身違反需求時，" +
    "停下來回報「測試疑義」（附測試、需求與證據），由使用者決定。不要自己刪除 .devflow/test-lock.json。\n"
  );
  process.exit(2);
}

function relativeToRoot(filePath) {
  const absolute = path.resolve(start, filePath);
  return path.relative(root, absolute);
}

if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(tool)) {
  const target = input.file_path || input.notebook_path;
  if (typeof target === "string") {
    const relative = relativeToRoot(target);
    if (!relative.startsWith("..") && isTestFile(relative)) block(`拒絕修改測試檔 ${relative}。`);
  }
  process.exit(0);
}

if (tool !== "Bash") process.exit(0);
const command = String(input.command || "");

const SNAPSHOT_FLAG = /(^|\s)(-u|--updateSnapshot|--update-snapshots?)(\s|$)/;
const TEST_RUNNER = /\b(jest|vitest|playwright|cypress|nx\s+test|react-scripts\s+test)\b/;
const snapshotMode = Boolean(lock.snapshotMode);
if (!snapshotMode && TEST_RUNNER.test(command) && SNAPSHOT_FLAG.test(command)) {
  block("拒絕更新 snapshot（-u / --updateSnapshot）：snapshot 改變就是預期結果改變。");
}

const scriptCall = snapshotMode ? null : command.match(/\b(?:yarn(?:\s+run)?|npm\s+run|pnpm(?:\s+run)?)\s+([\w:.-]+)/);
if (scriptCall) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    const script = pkg?.scripts?.[scriptCall[1]];
    if (typeof script === "string" && TEST_RUNNER.test(script) && SNAPSHOT_FLAG.test(` ${script} `)) {
      block(`拒絕執行 ${scriptCall[1]}：這個 script 會更新 snapshot（${script}）。請改用不帶 -u 的指令。`);
    }
  } catch {
    // no package.json or unreadable: nothing to check
  }
}

const tokens = command.split(/[\s;&|()]+/).filter(Boolean).map((token) => token.replace(/^['"]|['"]$/g, ""));
const testTokens = tokens.filter((token) => /[./]/.test(token) && isTestFile(token));
if (testTokens.length) {
  const redirectTargets = [...command.matchAll(/>{1,2}\s*['"]?([^\s'";&|]+)/g)].map((match) => match[1]);
  if (redirectTargets.some((target) => isTestFile(target))) block("拒絕用重新導向寫入測試檔。");
  if (/\b(sed|perl)\s+-[a-zA-Z]*i/.test(command) || /\b(rm|truncate|unlink)\b/.test(command)) {
    block(`拒絕用指令修改或刪除測試檔（${testTokens.join("、")}）。`);
  }
  if (/\btee\b/.test(command)) block("拒絕用 tee 寫入測試檔。");
  if (/\bgit\s+(checkout|restore|rm|mv)\b/.test(command)) block("拒絕用 git 還原、刪除或搬移測試檔。");
  if (/\b(mv|cp)\b/.test(command) && isTestFile(tokens[tokens.length - 1])) block("拒絕覆寫測試檔。");
}

process.exit(0);
