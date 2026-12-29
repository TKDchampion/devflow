---
name: grill
description: Clarify materially ambiguous or high-risk software requirements before architecture and solution selection. Use when unknowns affect scope, security, data behavior, compatibility, failure handling, rollout, or acceptance criteria; do not use for trivial preferences.
argument-hint: <task and known unknowns>
allowed-tools: Read, Grep, Glob
model: opus
effort: xhigh
---

# Grill

## External override

If `devflow-grill` (or `<plugin>:devflow-grill`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: remove every unknown in `$ARGUMENTS` that could change behavior, scope, risk, architecture, migration, compatibility, or acceptance criteria. Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` first.

## Boundaries

- Settle **what** to build. Leave how to architecture and tradeoff, and do not hint at a preferred implementation.
- Look in the repository first; never ask what it can answer.
- Ask at most three closely related questions per turn, each with why it matters. Offer choices when they help, without forcing a false binary.
- Do not modify code.

While any answer is pending, end with a `待確認問題` section and one direct reply instruction, then stop; do not imply clarification is complete. When no blocking unknown remains, return the `已釐清需求` contract from `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md` with `待確認問題：無`.
