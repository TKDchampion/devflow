#!/usr/bin/env node
// Report which model produced the latest main-conversation reply in this session,
// read from the transcript Claude Code writes, not from the model's own claim.
//
// Usage: node session-model.mjs --session <session id>
//
// Prints a 模型檢查 block whose 判定 is 通過 (Opus, Fable, or Mythos), 不通過,
// or 無法判定. Always exits 0 so a skill that runs it still loads.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const STRONG = /(opus|fable|mythos)/i;

function expandHome(value) {
  if (value === "~") return os.homedir();
  if (value.startsWith("~/")) return path.join(os.homedir(), value.slice(2));
  return value;
}

function report(model, source, verdict, note) {
  const out = ["模型檢查", `模型：${model}`, `來源：${source}`, `判定：${verdict}`];
  if (note) out.push(`說明：${note}`);
  console.log(out.join("\n"));
}

const argv = process.argv.slice(2);
const sessionId = argv.includes("--session") ? argv[argv.indexOf("--session") + 1] : null;

if (!sessionId || !/^[A-Za-z0-9-]+$/.test(sessionId)) {
  report("未知", "無", "無法判定", "沒有收到有效的 session id。");
  process.exit(0);
}

const projectsDir = path.join(path.resolve(expandHome(process.env.CLAUDE_CONFIG_DIR || "~/.claude")), "projects");
let transcript = null;
try {
  for (const dir of fs.readdirSync(projectsDir)) {
    const candidate = path.join(projectsDir, dir, `${sessionId}.jsonl`);
    if (fs.existsSync(candidate)) {
      transcript = candidate;
      break;
    }
  }
} catch {
  // Fall through to the not-found report.
}

if (!transcript) {
  report("未知", "無", "無法判定", `找不到 session ${sessionId} 的 transcript。`);
  process.exit(0);
}

let model = null;
try {
  const lines = fs.readFileSync(transcript, "utf8").split("\n");
  for (let i = lines.length - 1; i >= 0 && !model; i--) {
    if (!lines[i].trim()) continue;
    let entry;
    try {
      entry = JSON.parse(lines[i]);
    } catch {
      continue;
    }
    const candidate = entry?.type === "assistant" ? entry.message?.model : null;
    if (candidate && candidate !== "<synthetic>") model = candidate;
  }
} catch (error) {
  report("未知", transcript, "無法判定", `讀取 transcript 失敗：${error.message}`);
  process.exit(0);
}

if (!model) {
  report("未知", transcript, "無法判定", "transcript 裡還沒有主對話的回覆。");
} else {
  report(model, transcript, STRONG.test(model) ? "通過" : "不通過");
}
