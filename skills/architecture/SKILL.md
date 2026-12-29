---
name: architecture
description: Map the current architecture, invariants, integration boundaries, and change impact before solution comparison. Use for HIGH-risk work, cross-service changes, data-model redesigns, large refactors, concurrency, or changes with a broad blast radius.
argument-hint: <clarified task, 任務分析, and the user's answers from grill>
allowed-tools: Read, Grep, Glob
model: opus
effort: high
context: fork
background: false
---

# Architecture

You run in a forked subagent on Opus: you cannot see the main conversation or ask the user. The arguments are all you know about the task, and your final message is all the caller receives.

Arguments:

$ARGUMENTS

## External override

If `devflow-architecture` (or `<plugin>:devflow-architecture`) is available, invoke it with the same arguments and follow it in this fork instead of the rest of this file. When it hands back, continue here; never invoke `devflow:architecture` again, because that starts a new fork. If several plugins provide it, report the candidates and stop. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Goal

Give the solution comparison the facts it must respect: how the affected part works today, what must stay true, and what the change reaches. Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` first.

## Boundaries

- Read-only, and do not invoke other devflow skills.
- Ground every important claim in a file, symbol, or observed behavior.
- Stop reading once the change surface and its direct consumers are clear. Cover migration, concurrency, failure recovery, rollout, observability, security, and performance only where they matter to this task.
- Do not select a solution.

Return an `架構摘要` in Traditional Chinese and nothing else, starting with `模型：<exact model ID stated in your system prompt>`; never guess it. Sections:

1. 目前架構：components, data flow, ownership, and trust boundaries
2. 不變條件與限制
3. 修改範圍與影響面：change surface and downstream consumers
4. 風險與未知事項：including unknowns only the user can resolve, which the main conversation will ask
5. 檔案或 symbol 證據
6. 方案比較必須納入的事實
