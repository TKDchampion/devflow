#!/usr/bin/env node
// Usage:
//   node test-lock.mjs lock --plan <n> [--allowed <path>[,<path>...]]
//   node test-lock.mjs verify              (exit 1 if a recorded test changed or a new test change appeared)
//   node test-lock.mjs snapshots --begin   (allow snapshot writes; other test files stay locked)
//   node test-lock.mjs snapshots --end     (verify, then record the new .snap contents)
//   node test-lock.mjs unlock
//   node test-lock.mjs status
// The lock records the blob hash of every test file that differs from HEAD at lock time
// (the existing tests devflow:write-tests just adjusted), so test-integrity.mjs can tell them apart
// from test edits made later during implementation.

import fs from "node:fs";
import path from "node:path";
import { isTestFile, git, repoRoot, currentBranch, lockPath, readLock } from "./test-files.mjs";

const [command, ...rest] = process.argv.slice(2);
const options = {};
for (let i = 0; i < rest.length; i += 1) {
  if (rest[i].startsWith("--")) {
    options[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : true;
  }
}

const root = repoRoot(process.cwd());
if (!root) {
  console.error("測試鎖：目前目錄不在 git repository 內。");
  process.exit(2);
}
const file = lockPath(root);

function ensureExcluded() {
  const exclude = git(["rev-parse", "--git-path", "info/exclude"], root);
  if (!exclude.ok) return;
  const excludePath = path.resolve(root, exclude.out);
  const content = fs.existsSync(excludePath) ? fs.readFileSync(excludePath, "utf8") : "";
  if (!content.split(/\r?\n/).includes(".devflow/")) {
    fs.mkdirSync(path.dirname(excludePath), { recursive: true });
    fs.appendFileSync(excludePath, `${content && !content.endsWith("\n") ? "\n" : ""}.devflow/\n`);
  }
}

function changedTestFiles() {
  const status = git(["status", "--porcelain", "-z", "--untracked-files=all"], root);
  if (!status.ok) return [];
  const entries = status.raw.split("\0").filter(Boolean);
  const files = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const code = entry.slice(0, 2);
    const filePath = entry.slice(3);
    if (code.startsWith("R") || code.startsWith("C")) i += 1;
    if (code.includes("D")) continue;
    if (isTestFile(filePath)) files.push(filePath);
  }
  return files;
}

if (command === "lock") {
  if (!options.plan) {
    console.error("測試鎖：lock 需要 --plan <計畫編號>。");
    process.exit(2);
  }
  const head = git(["rev-parse", "HEAD"], root);
  const snapshot = {};
  for (const testFile of changedTestFiles()) {
    const hash = git(["hash-object", "--", testFile], root);
    if (hash.ok) snapshot[testFile] = hash.out;
  }
  const allowed = typeof options.allowed === "string"
    ? options.allowed.split(",").map((value) => value.trim()).filter(Boolean)
    : [];
  const lock = {
    plan: String(options.plan),
    branch: currentBranch(root),
    base: head.ok ? head.out : null,
    lockedAt: new Date().toISOString(),
    allowed,
    writtenTests: snapshot
  };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  ensureExcluded();
  fs.writeFileSync(file, `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`測試鎖：已鎖定計畫 ${lock.plan}（分支 ${lock.branch}，base ${String(lock.base).slice(0, 12)}）。`);
  console.log(`已記錄的測試檔（write-tests 調整的）：${Object.keys(snapshot).length ? Object.keys(snapshot).join("、") : "無"}`);
  console.log(`可修改的既有測試：${allowed.length ? allowed.join("、") : "無"}`);
  process.exit(0);
}

function tampered(lock, { ignoreSnapshots }) {
  const recorded = lock.writtenTests || {};
  const problems = [];
  for (const testFile of changedTestFiles()) {
    if (ignoreSnapshots && testFile.endsWith(".snap")) continue;
    const hash = git(["hash-object", "--", testFile], root);
    if (!recorded[testFile]) problems.push(`${testFile}（鎖定後才出現的測試變更）`);
    else if (!hash.ok || hash.out !== recorded[testFile]) problems.push(`${testFile}（鎖定後被修改）`);
  }
  for (const testFile of Object.keys(recorded)) {
    if (ignoreSnapshots && testFile.endsWith(".snap")) continue;
    if (!fs.existsSync(path.join(root, testFile))) problems.push(`${testFile}（鎖定後被刪除）`);
  }
  return problems;
}

function requireLock() {
  const lock = readLock(root);
  if (!lock) {
    console.error("測試鎖：目前沒有鎖定。");
    process.exit(2);
  }
  return lock;
}

if (command === "verify") {
  const lock = requireLock();
  const problems = tampered(lock, { ignoreSnapshots: Boolean(lock.snapshotMode) });
  if (problems.length) {
    console.log(`測試鎖：計畫 ${lock.plan} 的測試在鎖定後有變更，不能解鎖或重新鎖定，請先讓使用者決定：`);
    for (const problem of problems) console.log(`- ${problem}`);
    process.exit(1);
  }
  console.log(`測試鎖：計畫 ${lock.plan} 的測試與鎖定時一致。`);
  process.exit(0);
}

if (command === "snapshots") {
  const lock = requireLock();
  if (options.begin) {
    const problems = tampered(lock, { ignoreSnapshots: false });
    if (problems.length) {
      console.log("測試鎖：測試在鎖定後有變更，不能開始 snapshot 步驟：");
      for (const problem of problems) console.log(`- ${problem}`);
      process.exit(1);
    }
    lock.snapshotMode = true;
    fs.writeFileSync(file, `${JSON.stringify(lock, null, 2)}\n`);
    console.log("測試鎖：snapshot 步驟開始，只允許產生或更新 snapshot，其他測試檔仍鎖定。");
    process.exit(0);
  }
  if (options.end) {
    const problems = tampered(lock, { ignoreSnapshots: true });
    if (problems.length) {
      console.log("測試鎖：snapshot 步驟期間有非 snapshot 的測試被改動：");
      for (const problem of problems) console.log(`- ${problem}`);
      process.exit(1);
    }
    const snapshots = [];
    for (const testFile of changedTestFiles().filter((value) => value.endsWith(".snap"))) {
      const hash = git(["hash-object", "--", testFile], root);
      if (hash.ok) {
        lock.writtenTests[testFile] = hash.out;
        snapshots.push(testFile);
      }
    }
    delete lock.snapshotMode;
    fs.writeFileSync(file, `${JSON.stringify(lock, null, 2)}\n`);
    console.log(`測試鎖：snapshot 步驟結束，已記錄 ${snapshots.length ? snapshots.join("、") : "無 snapshot 變更"}。`);
    process.exit(0);
  }
  console.error("用法：node test-lock.mjs snapshots --begin | --end");
  process.exit(2);
}

if (command === "unlock") {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
    console.log("測試鎖：已解除。");
  } else {
    console.log("測試鎖：原本就沒有鎖定。");
  }
  process.exit(0);
}

if (command === "status") {
  const lock = readLock(root);
  if (!lock) {
    console.log("測試鎖：未鎖定。");
  } else {
    console.log(`測試鎖：鎖定中，計畫 ${lock.plan}，分支 ${lock.branch}，鎖定於 ${lock.lockedAt}。`);
    console.log(`已記錄的測試檔：${Object.keys(lock.writtenTests || {}).join("、") || "無"}`);
    console.log(`可修改的既有測試：${(lock.allowed || []).join("、") || "無"}`);
  }
  process.exit(0);
}

console.error("用法：node test-lock.mjs lock --plan <n> [--allowed <path,...>] | verify | snapshots --begin|--end | unlock | status");
process.exit(2);
