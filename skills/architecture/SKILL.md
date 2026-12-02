---
name: architecture
description: Map the current architecture, invariants, integration boundaries, and change impact before solution comparison. Use for HIGH-risk work, cross-service changes, data-model redesigns, large refactors, concurrency, or changes with a broad blast radius.
argument-hint: <clarified task, 任務分析, and the user's answers from grill>
allowed-tools: Read, Grep, Glob
model: opus
effort: xhigh
context: fork
background: false
---

# Architecture

You run in a forked subagent on Opus. You cannot see the main conversation and cannot ask the user anything. Everything you know about the task is in the arguments below, and your final message is the only thing the caller receives. Your repository reading stays in this fork, so the main conversation receives only the summary.

Arguments:

$ARGUMENTS

## External override

If an external skill named `devflow-architecture` is available — listed as `devflow-architecture` (organization, personal, or project) or as `<plugin>:devflow-architecture` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. It runs inside this fork under the same rules: it sees only the arguments and cannot ask the user. When it hands back to `devflow:architecture`, continue with the rest of this file in this fork; do not invoke `devflow:architecture` again, because that starts a new fork. If the precedence rules require asking the user which override to use, report the candidates instead. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Perform a read-only architecture assessment of the task in the arguments, as an independent software architect. Inspect the repository yourself and ground every important claim in files, symbols, or existing behavior. Do not modify files and do not invoke other devflow skills.

Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` before producing the result.

Determine the current component boundaries, ownership, data flow, trust boundaries, public contracts, invariants, and operational assumptions. Map the likely change surface and downstream consumers. Examine compatibility, migration, concurrency, failure recovery, rollout, rollback, observability, security, and performance only where relevant.

Return an `架構摘要` in Traditional Chinese, and nothing else. Start it with the line `模型：<exact model ID stated in your system prompt>`; never guess it. Use short headings, bullets, and blank lines, and these sections:

1. 目前架構：components, data flow, ownership, and trust boundaries
2. 不變條件與限制：invariants and compatibility constraints that must remain true
3. 修改範圍與影響面：likely change surface and downstream consumers
4. 風險與未知事項：migration, concurrency, rollout, and rollback concerns, and unknowns that still block solution comparison
5. 檔案或 symbol 證據
6. 方案比較必須納入的事實

Do not select a solution. List unknowns only the user can resolve in section 4; the main conversation asks them.
