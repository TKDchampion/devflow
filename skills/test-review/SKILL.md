---
name: test-review
description: Independently assess whether tests prove the changed behavior and important failure modes. Use for MEDIUM/HIGH behavior changes, regressions, concurrency, migrations, integrations, or whenever passing tests may still leave material gaps.
argument-hint: <task, diff target, and test results>
---

# Test review

## External override

If an external skill named `devflow-test-review` is available — listed as `devflow-test-review` (organization, personal, or project) or as `<plugin>:devflow-test-review` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. Do not yield when that skill itself sent you here to run the default. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Review `$ARGUMENTS` without modifying code.

Read `${CLAUDE_PLUGIN_ROOT}/references/review-severity.md` and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` before producing user-facing output.

Delegate one isolated task to the `devflow:test-reviewer` subagent using the Agent tool. Give it the acceptance criteria, the plan's `測試策略`, `測試案例`, and `可修改的既有測試`, the selected solution, the exact staged diff and patch identity, the `test-integrity.mjs` output, the `Write-tests 結果` (including which tests failed before implementation), and the exact validation results. Give it the absolute path of `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`. If the agent is unavailable, return `阻塞`; do not substitute the implementer's own assessment.

Require three things, in this order:

1. **Integrity**: confirm or reject every `test-integrity.mjs` finding, and look for weakening the script cannot see: assertions loosened in meaning, expected values copied from the implementation instead of the requirement, mocks that replace the unit under test or hide the real failure, boundaries from `測試案例` that no test checks, and changed expectations that `可修改的既有測試` does not justify.
2. **Would it fail if the code were wrong**: for each decision point the staged production code adds or changes, name a plausible mutant (`>=` to `>`, a negated condition, a removed branch, a wrong constant, a swapped argument) and the test that would fail on it. A mutant no test kills is a gap. This is a reasoning check; do not run a mutation tool.
3. **Coverage of the requirement**: a matrix from each acceptance criterion and `測試案例` line to its tests, covering happy paths, boundaries, failures, state transitions, and permissions as applicable.

An unjustified weakening is a blocking finding. Avoid demanding low-value implementation-detail tests or coverage for its own sake.

Return `測試審查` in Traditional Chinese with blocking gaps, non-blocking gaps, redundant/brittle tests, and `通過`, `需要修改`, or `阻塞`. Include the smallest useful advisory test code or diff example when repository context supports one.
