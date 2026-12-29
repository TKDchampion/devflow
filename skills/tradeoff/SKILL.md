---
name: tradeoff
description: Present viable implementation approaches and obtain an explicit user choice before coding. Use when two or more credible solutions differ meaningfully in architecture, data model, API, dependency, security, performance, maintainability, rollout, or reversibility.
argument-hint: <analyzed task and architecture context>
allowed-tools: Read, Grep, Glob
model: opus
effort: xhigh
---

# Tradeoff

## External override

If `devflow-tradeoff` (or `<plugin>:devflow-tradeoff`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: let the user make an informed choice about how to do `$ARGUMENTS`. Read `gate-contracts.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

| Situation | Do |
|---|---|
| No meaningful decision | State `已跳過方案比較：只有一個明確且合理的實作方向` with one sentence of evidence, and return |
| A decision is open | Present the comparison below with the `方案決策` contract at `狀態：等待使用者`, then stop |
| The user has explicitly chosen | Record `狀態：已選擇` and the option. If the choice adds a material requirement, return to analysis |

The comparison states the decision and its constraints, gives two or three approaches that are each genuinely viable with a short implementation sketch, compares them only on criteria that separate them (repository fit, complexity, risk, security, performance, maintainability, rollback), and recommends one with reasons tied to this request and codebase. The user picks one or proposes a change.

## Boundaries

- Do not invent weak alternatives to fill the list.
- A recommendation is not approval. Until the user chooses, do not plan, edit files, or run write-capable commands.
