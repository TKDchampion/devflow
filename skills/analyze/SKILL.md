---
name: analyze
description: Analyze a software request before coding, identify scope and constraints, classify LOW/MEDIUM/HIGH risk, detect ambiguity and meaningful implementation decisions, and select required quality gates. Use at the start of development or whenever requirements materially change.
argument-hint: <request verbatim, ticket content, and every constraint or answer the user stated>
allowed-tools: Read, Grep, Glob
model: opus
effort: xhigh
context: fork
background: false
---

# Analyze

You run in a forked subagent on Opus. You cannot see the main conversation and cannot ask the user anything. Everything you know about the request is in the arguments below, and your final message is the only thing the caller receives. Your file reading stays in this fork, so the main conversation does not carry it through every later plan.

Arguments:

$ARGUMENTS

## External override

If an external skill named `devflow-analyze` is available — listed as `devflow-analyze` (organization, personal, or project) or as `<plugin>:devflow-analyze` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. It runs inside this fork under the same rules: it sees only the arguments and cannot ask the user. When it hands back to `devflow:analyze`, continue with the rest of this file in this fork; do not invoke `devflow:analyze` again, because that starts a new fork. If the precedence rules require asking the user which override to use, report the candidates instead. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Analyze the request in the arguments without modifying files. Read `${CLAUDE_PLUGIN_ROOT}/references/risk-model.md`, `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`, and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`.

1. Inspect the nearest project instructions, relevant code, tests, interfaces, and established patterns. Explore only enough to classify the work reliably.
2. Restate the requested outcome, acceptance criteria, non-goals, constraints, and affected components. Distinguish stated facts from assumptions.
3. Classify risk as LOW, MEDIUM, or HIGH using the highest applicable level.
4. Mark ambiguity as NONE, RESOLVABLE, or BLOCKING. Treat it as blocking only when a reasonable assumption could materially change behavior, risk, or architecture.
5. Decide whether a meaningful implementation decision exists. Consider architecture, data model, state, API design, dependencies, performance, security, maintainability, rollout, and reversibility.
6. Select only the gates justified by the evidence.

Put questions that only the user can answer in `模糊程度` and `必要關卡`; `devflow:grill` asks them in the main conversation. Do not invoke other devflow skills.

Return exactly one compact `任務分析` contract in Traditional Chinese, and nothing else. Fill its `模型` line with the exact model ID stated in your system prompt; never guess it. Do not plan, propose solutions, or edit code in this gate.
