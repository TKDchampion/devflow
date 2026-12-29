---
name: implement
description: Implement exactly one active plan from an explicitly approved execution plan set with minimal, pattern-consistent changes. Use only after required clarification, solution selection, and plan-set approval.
argument-hint: <approved plan number, task, selected solution, and plan scope>
model: opus
---

# Implement

## External override

If `devflow-implement` (or `<plugin>:devflow-implement`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: finish the one approved active plan in `$ARGUMENTS` so it reads like the code already in the repository, and change nothing else. How to do it is your judgment; the boundaries below are not.

## Before editing

- Confirm the solution and plan set are explicitly approved and every dependency plan is complete. Restate this plan's scope and acceptance criteria.
- Read `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/`, the project instructions, and the neighboring code. Search before writing: reuse an existing helper, component, or pattern when there is one.
- Confirm the planned files and assumptions still match the repository.

## Boundaries

- **Only the active plan.** Do not start or stage a later plan, change the chosen approach silently, or add speculative infrastructure. Preserve unrelated user changes.
- **No commit.** `devflow:checkpoint` owns review and commit.
- **Keep earlier obligations**: compatibility, security, error handling, and observability.
- **No tests.** Write no new unit tests, and do not create, edit, delete, skip, or regenerate any test file, snapshot, or fixture; do not pass them to writing formatters either. `devflow:write-tests` has already adjusted the listed ones, and a hook blocks the rest.
- **A failing test means the implementation is wrong**, until shown otherwise. When a test contradicts the requirement, or needs adjusting but the plan does not list it, stop at a safe boundary and report `測試疑義` with the test, the requirement, and the evidence. The user decides.
- **New evidence** that invalidates the solution, expands scope, or changes later plans: stop at a safe boundary and return to `devflow:tradeoff` with it.

Finish with a concise summary and the exact files changed, then route to validation.
