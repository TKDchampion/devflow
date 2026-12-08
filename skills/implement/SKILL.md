---
name: implement
description: Implement exactly one active plan from an explicitly approved execution plan set with minimal, pattern-consistent changes and appropriate tests. Use only after required clarification, solution selection, and plan-set approval.
argument-hint: <approved plan number, task, selected solution, and plan scope>
model: opus
---

# Implement

## External override

If an external skill named `devflow-implement` is available — listed as `devflow-implement` (organization, personal, or project) or as `<plugin>:devflow-implement` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. Do not yield when that skill itself sent you here to run the default. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Implement `$ARGUMENTS`.

Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` and `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md` before producing user-facing output.

Before editing:

1. Confirm the selected solution, approved plan-set status, active plan number, and that every earlier dependency plan is complete.
2. Restate the active plan's scope and acceptance criteria. Do not include work owned by later plans.
3. Inspect relevant code, project instructions, tests, and neighboring patterns.
4. Confirm that the planned files and assumptions still fit the repository and that unrelated pre-existing changes can be preserved.

During implementation:

- Keep the diff focused; preserve unrelated user changes.
- Execute only the active plan. Do not opportunistically start, stage, or commit a later plan.
- Reuse established abstractions and avoid speculative infrastructure.
- Do not create, edit, delete, skip, or regenerate any test file, snapshot, or test fixture. Tests come from `devflow:write-tests` before implementation, and a hook blocks test edits while `.devflow/test-lock.json` exists. When a test fails, fix the implementation. When you believe a test contradicts the requirement, stop at a safe boundary and report `測試疑義` with the test, the requirement, and the evidence; the user decides (see `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`).
- Do not pass test files to formatters or linters that write (`eslint --fix`, `prettier --write`).
- Maintain compatibility, security, error handling, and observability obligations identified earlier.
- Do not silently change the chosen approach.

If new evidence invalidates the selected solution, expands scope, or changes later plans, stop edits at a safe boundary and return to `devflow:tradeoff` with the new evidence. Otherwise finish with a concise implementation summary and exact changed areas for this plan, then route to validation. Do not commit; `devflow:checkpoint` owns the review-and-commit gate.
