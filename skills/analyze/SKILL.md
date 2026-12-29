---
name: analyze
description: Analyze a software request before coding, identify scope and constraints, classify LOW/MEDIUM/HIGH risk, detect ambiguity and meaningful implementation decisions, and select required quality gates. Use at the start of development or whenever requirements materially change.
argument-hint: <request verbatim, ticket content, and every constraint or answer the user stated>
allowed-tools: Read, Grep, Glob
model: opus
effort: high
context: fork
background: false
---

# Analyze

You run in a forked subagent on Opus: you cannot see the main conversation or ask the user. The arguments are all you know about the request, and your final message is all the caller receives.

Arguments:

$ARGUMENTS

## External override

If `devflow-analyze` (or `<plugin>:devflow-analyze`) is available, invoke it with the same arguments and follow it in this fork instead of the rest of this file. When it hands back, continue here; never invoke `devflow:analyze` again, because that starts a new fork. If several plugins provide it, report the candidates and stop. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Goal

Establish what the request really asks for, how risky it is, and which gates it needs. Read `risk-model.md`, `gate-contracts.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/`, then look at the project instructions, relevant code, tests, and patterns.

Settle these:

- Outcome, acceptance criteria, non-goals, constraints, and affected components, with stated facts separated from assumptions
- Risk: the highest applicable level
- Ambiguity: `阻塞` only when a reasonable assumption could materially change behavior, risk, or architecture
- Whether a meaningful implementation decision exists
- The gates the evidence justifies, and no others

## Boundaries

- Read-only. Explore only enough to classify reliably.
- Do not plan, propose solutions, or invoke other devflow skills.
- Put questions only the user can answer in `模糊程度` and `必要關卡`; `devflow:grill` asks them.

Return exactly one compact `任務分析` contract in Traditional Chinese and nothing else. Fill `模型` with the exact model ID stated in your system prompt; never guess it.
