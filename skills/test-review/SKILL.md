---
name: test-review
description: Independently assess whether adjusted existing tests still protect the requirement and whether any was weakened. Use when a change touches test files or the test integrity check reports something; missing new unit tests are not a finding.
argument-hint: <task, diff target, and test results>
---

# Test review

## External override

If `devflow-test-review` (or `<plugin>:devflow-test-review`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: get an independent answer on whether the test changes in `$ARGUMENTS` follow the requirement instead of the implementation. Read `review-severity.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

Give one isolated task to the `devflow:test-reviewer` agent with:

- The absolute path of `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`
- The acceptance criteria, `測試策略`, `可修改的既有測試`, and selected solution
- The exact staged diff and patch identity
- The `test-integrity.mjs` output, `Write-tests 結果` when it exists, and the validation results

## Boundaries

- Do not edit files.
- If the agent is unavailable, return `阻塞`; never substitute the implementer's own assessment.
- An unjustified weakening blocks. A missing new test never does: devflow adds no new unit tests, so report uncovered behavior as residual risk.

Return `測試審查` in Traditional Chinese with blocking gaps, non-blocking gaps, uncovered behavior as residual risk, and `通過`, `需要修改`, or `阻塞`.
