#!/usr/bin/env node
// Usage: node test-integrity.mjs [--lock .devflow/test-lock.json] [--base <ref>] [--json]
// Checks the staged patch (index vs --base, default HEAD) for weakened tests. Exit code 1 when
// any finding is not approved by the lock: a test file changed after the lock was taken, or a
// removed / loosened assertion, skip, deleted test, snapshot or mock change outside the
// plan's 可修改的既有測試. While a plan is locked, new test files and added test cases are
// findings too, because devflow writes no new unit tests. See references/testing-integrity.md.

import { isTestFile, git, repoRoot, readLock } from "./test-files.mjs";

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] && !args[index + 1].startsWith("--") ? args[index + 1] : null;
};
const asJson = args.includes("--json");
const base = option("base") || "HEAD";

const root = repoRoot(process.cwd());
if (!root) {
  console.error("測試完整性檢查：目前目錄不在 git repository 內。");
  process.exit(2);
}
const lock = readLock(root, option("lock"));
const allowed = new Set((lock?.allowed || []).map((value) => value.split(/\s+—\s+|\s+-\s+|:/)[0].trim()));
const written = lock?.writtenTests || {};

const ASSERTION = /\b(expect|assert\w*|should)\b|\.(to|not)\.|\bto(Be|Equal|StrictEqual|Match|Have|Contain|Throw|Render)\w*\(|\bt\.(is|deepEqual|true|false|throws)\b|\bself\.assert/;
const TEST_DECL = /^\s*(?:x|f)?(?:it|test|describe|context)(?:\.(?:skip|only|todo|concurrent|failing))?(?:\.each\s*(?:\([^)]*\)|`[^`]*`))?\s*\(|^\s*def\s+test_|^\s*(?:it|scenario)\s+['"]/;
const stripStrings = (text) => text.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, "''");
const SKIP = /\.(skip|only|todo)\s*\(|\b(xit|xdescribe|xtest|fit|fdescribe|xcontext)\s*\(|@pytest\.mark\.(skip|skipif|xfail)|\bpytest\.skip\(|\bpending\s*\(|\bskip\s*\(\s*['"]/;
const MOCK = /\b(jest|vi)\.(mock|spyOn|fn|doMock)\b|\bmock(Return|Resolved|Rejected)Value(Once)?\b|\bmockImplementation(Once)?\b|\b(patch|MagicMock|Mock)\(|\ballow\(.+\)\.to\s+receive/;
const LOOSE = /\b(toBeTruthy|toBeFalsy|toBeDefined|toBeUndefined)\(|expect\.anything\(|expect\.any\(|toBeGreaterThan\(0\)|not\.toBeNull\(\)|\bassertTrue\(|\bassert\s+\w+\s*$/;

const nameStatus = git(["diff", "--cached", "-M", "--name-status", "-z", base], root);
if (!nameStatus.ok) {
  console.error(`測試完整性檢查：無法讀取 staged diff（${nameStatus.err}）。`);
  process.exit(2);
}

const entries = nameStatus.raw.split("\0").filter(Boolean);
const files = [];
for (let i = 0; i < entries.length; i += 1) {
  const status = entries[i];
  if (status.startsWith("R") || status.startsWith("C")) {
    files.push({ status: status[0], from: entries[i + 1], path: entries[i + 2] });
    i += 2;
  } else {
    files.push({ status: status[0], from: entries[i + 1], path: entries[i + 1] });
    i += 1;
  }
}

const findings = [];
const newTests = [];
const add = (file, line, kind, text, extra = {}) => findings.push({ file, line, kind, text: (text || "").trim().slice(0, 160), ...extra });

const normalize = (line) => line.replace(/\s+/g, " ").trim();

for (const file of files) {
  const filePath = file.path;
  if (!isTestFile(filePath) && !isTestFile(file.from || "")) continue;

  if (file.status === "D") {
    add(filePath, null, "刪除測試檔", "");
    continue;
  }
  if (file.status === "A") {
    newTests.push(filePath);
    if (lock && !filePath.endsWith(".snap")) add(filePath, null, "新增測試檔", "devflow 不寫新的單元測試");
  }

  if (lock) {
    const staged = git(["rev-parse", `:${filePath}`], root);
    const recorded = written[filePath];
    if (!recorded || !staged.ok || staged.out !== recorded) {
      add(filePath, null, recorded ? "鎖定後被修改" : "鎖定後才出現的測試變更",
        recorded ? "這個測試檔在 write-tests 之後又被改過" : "這個測試檔的變更不是 write-tests 在鎖定前寫的",
        { afterLock: true });
    }
  }

  if (filePath.endsWith(".snap")) {
    if (file.status !== "A") add(filePath, null, "snapshot 變更", "既有 snapshot 的內容被改變");
    continue;
  }

  const diff = git(["diff", "--cached", "-M", "--unified=0", "--no-color", base, "--", ...(file.from && file.from !== filePath ? [file.from, filePath] : [filePath])], root);
  if (!diff.ok) continue;

  const removed = [];
  const added = [];
  let oldLine = 0;
  let newLine = 0;
  for (const line of diff.out.split("\n")) {
    const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      oldLine = Number(hunk[1]);
      newLine = Number(hunk[2]);
      continue;
    }
    if (line.startsWith("---") || line.startsWith("+++")) continue;
    if (line.startsWith("-")) {
      removed.push({ line: oldLine, text: line.slice(1) });
      oldLine += 1;
    } else if (line.startsWith("+")) {
      added.push({ line: newLine, text: line.slice(1) });
      newLine += 1;
    }
  }

  const addedSet = new Map();
  for (const entry of added) addedSet.set(normalize(entry.text), (addedSet.get(normalize(entry.text)) || 0) + 1);
  const removedOnly = removed.filter((entry) => {
    const key = normalize(entry.text);
    const count = addedSet.get(key) || 0;
    if (count > 0) {
      addedSet.set(key, count - 1);
      return false;
    }
    return key.length > 0;
  });

  let removedAssertion = false;
  for (const entry of removedOnly) {
    if (!TEST_DECL.test(entry.text) && ASSERTION.test(stripStrings(entry.text))) {
      removedAssertion = true;
      add(filePath, entry.line, "assertion 被刪除或修改", entry.text);
    } else if (MOCK.test(stripStrings(entry.text))) {
      add(filePath, entry.line, "mock 設定被刪除或修改", entry.text);
    }
  }

  const removedDecls = removedOnly.filter((entry) => TEST_DECL.test(entry.text)).length;
  const addedDecls = added.filter((entry) => TEST_DECL.test(entry.text)).length;
  if (removedDecls > addedDecls) add(filePath, null, "測試案例減少", `刪除 ${removedDecls} 個、新增 ${addedDecls} 個測試宣告`);

  const removedCases = removed.filter((entry) => TEST_DECL.test(entry.text)).length;
  if (lock && file.status !== "A" && addedDecls > removedCases) {
    add(filePath, null, "測試案例增加", `刪除 ${removedCases} 個、新增 ${addedDecls} 個測試宣告；devflow 不寫新的單元測試`);
  }

  for (const entry of added) {
    if (SKIP.test(entry.text)) add(filePath, entry.line, "新增 skip / only / todo", entry.text);
    else if (removedAssertion && LOOSE.test(entry.text)) add(filePath, entry.line, "assertion 被放寬", entry.text);
  }
}

const snapshotTestFile = (file) => file.replace(/\/__snapshots__\/([^/]+)\.snap$/, "/$1");
for (const finding of findings) {
  const allowedFile = allowed.has(finding.file) || (finding.file.endsWith(".snap") && allowed.has(snapshotTestFile(finding.file)));
  finding.approved = !finding.afterLock && allowedFile;
}
const rejected = findings.filter((finding) => !finding.approved);
const approved = findings.filter((finding) => finding.approved);

if (asJson) {
  console.log(JSON.stringify({ lock: lock ? { plan: lock.plan, base: lock.base } : null, passed: rejected.length === 0, rejected, approved, newTests }, null, 2));
} else {
  const where = (finding) => `${finding.file}${finding.line ? `:${finding.line}` : ""}`;
  const lines = ["測試完整性檢查"];
  lines.push(`鎖定：${lock ? `計畫 ${lock.plan}（base ${String(lock.base).slice(0, 12)}）` : "無鎖定檔（所有既有測試的弱化都視為未核准）"}`);
  lines.push(`結果：${rejected.length ? `有未核准的測試變更（${rejected.length}）` : "通過"}`);
  lines.push("未核准：");
  lines.push(...(rejected.length ? rejected.map((finding) => `- ${where(finding)} — ${finding.kind}${finding.text ? ` — ${finding.text}` : ""}`) : ["- 無"]));
  lines.push("已核准（列在可修改的既有測試）：");
  lines.push(...(approved.length ? approved.map((finding) => `- ${where(finding)} — ${finding.kind}${finding.text ? ` — ${finding.text}` : ""}`) : ["- 無"]));
  lines.push(`新增的測試檔：${newTests.length ? newTests.join("、") : "無"}`);
  console.log(lines.join("\n"));
}

process.exit(rejected.length ? 1 : 0);
