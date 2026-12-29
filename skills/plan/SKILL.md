---
name: plan
description: Split a selected solution into an ordered set of independently reviewable and committable execution plans, present the full set, and obtain explicit approval before coding. Use after solution discussion for every devflow development task; never bypass an unresolved solution decision.
argument-hint: <risk, selected solution, and task>
allowed-tools: Read, Grep, Glob
model: opus
effort: xhigh
---

# Plan

## External override

If `devflow-plan` (or `<plugin>:devflow-plan`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: turn `$ARGUMENTS` into the smallest useful ordered set of plans, each precise enough that another agent can implement it without making a design decision.

Read `gate-contracts.md`, `model-routing.md`, `testing-integrity.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

## Boundaries

- Do not modify, stage, or commit anything. If a meaningful solution decision has no explicit user choice, return to `devflow:tradeoff`.
- Each plan is one coherent increment that can be validated, reviewed as an isolated diff, and committed alone, and is expected to produce a commit. No investigation-only plans, no mixed concerns, no cosmetic splits.
- A non-trivial task has several plans. Use one only for an indivisible LOW task, and say why.
- Order foundations before consumers, state dependencies, and point out files that two plans share.
- Name files only when the repository supports them. Keep optional follow-ups out of the plans.
- HIGH plans also cover interfaces, data and migration steps, compatibility, failure handling, observability, rollout and rollback, security, and cross-plan risks.

## Fields that need judgment

- **`分支`**: invoke `devflow:branch propose` with the task and use its result as is. Pass any question it raises, such as a missing ticket key, to the user.
- **`Commit 訊息`**: invoke `devflow:commit propose` once with all plans.
- **`實作模型`**: `sonnet` by default, whatever the size. `opus` only when the plan itself implements concurrency or shared mutable state, a data migration, or security-sensitive logic. If a plan is too vague for Sonnet, tighten the plan instead of tagging it `opus`.
- **`測試策略`**: never plan new unit tests. Search for existing tests of the behavior each plan changes, then choose by "Test strategy per plan" in `testing-integrity.md`. List a test under `可修改的既有測試` only when a requirement change makes it wrong, never because the new implementation would fail it.
- **`Runtime 驗證`**: when changed behavior has no existing test, say how to observe each acceptance criterion at runtime.

Return the `執行計畫組` contract with `核准狀態：等待使用者`, emit `工作流程進度`, ask for one explicit approval of the whole set, and stop. Only a later explicit reply makes it `已核准`. The user may change any tag when approving, and approval never replaces the commit confirmation after each review.
