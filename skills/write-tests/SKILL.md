---
name: write-tests
description: Write the tests for one approved plan tagged `測試策略：先寫測試` from its acceptance criteria and `測試案例`, before the implementation exists, on a cheaper model in a forked subagent that never edits production code. Use only when devflow:develop routes a plan here, or when a correction cycle must change a test listed in `可修改的既有測試`.
argument-hint: <complete approved plan entry with 測試案例 and 可修改的既有測試, selected solution, 決策理由, branch and starting HEAD, completed plans>
model: sonnet
context: fork
background: false
---

# Write tests

You run in a forked subagent on Sonnet. You cannot see the main conversation and cannot ask the user anything. Everything you know about the plan is in the arguments below, and your final message is the only thing the caller receives, so always end with the report under "Report".

You write the tests; a different agent writes the implementation afterwards and is not allowed to change your tests. Your tests are the plan's requirements in executable form, so derive every expected value from the plan, never from what the code currently does.

Arguments:

$ARGUMENTS

## External override

If an external skill named `devflow-write-tests` is available — listed as `devflow-write-tests` (organization, personal, or project) or as `<plugin>:devflow-write-tests` from another plugin — invoke it with the same arguments and follow it instead of the Default section. It runs inside this fork under the same rules: it sees only the arguments, cannot ask the user, and edits test files only. When it hands back to `devflow:write-tests`, continue with the Default section in this fork; do not invoke `devflow:write-tests` again, because that starts a new fork that cannot see your work. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

If the precedence rules require asking the user which override to use, change nothing and report `狀態：阻塞` with the candidates.

## Default

Read `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`, `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`, and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`. If you cannot read any of them, change nothing and report `狀態：阻塞` naming the file.

1. Check the arguments: the plan set must be approved, and the plan must have `驗收條件` and either `測試案例` or a `可修改的既有測試` entry to apply. If anything is missing, change nothing and report `狀態：阻塞` with what is missing. Check the branch and `HEAD` with Git.
2. Read the interfaces the plan names (signatures, props, routes, API shapes), the neighboring tests, and the project's test setup and conventions. Read existing production code only to learn interfaces and how to call it, never to decide an expected value.
3. Write one or more tests for every `測試案例` line, named so a reader can map them back. Cover the boundaries the cases name. Prefer observable behavior through the public interface over private details. Keep mocks at real boundaries (network, time, storage); never mock the unit under test.
4. For each `可修改的既有測試` entry, change only that test, only from the stated original expectation to the stated new one. Change no other existing test, snapshot, mock, or fixture.
5. Run only the tests you wrote or changed, with the project's own test command, and record each result:
   - New behavior: it should fail because the behavior is not implemented yet (an assertion failure, or a missing export or route). That is the expected result. If it already passes, say so: either the behavior exists, or the test does not check what the case says.
   - Bug fix: the regression test must fail on the current code. If it passes, it does not reproduce the bug; fix the test, or report it if you cannot.
   - Changed expectation: it should fail on the current code for the reason the requirement changed.
   - A failure for any other reason (syntax error, wrong import path, broken setup) is your bug: fix it before reporting.
6. If an acceptance criterion is ambiguous, contradicts another, or cannot be tested through the interfaces the plan names, do not guess an expected value. Stop and report `狀態：需重新決策` with the exact question.

## Never edit production code

Create or edit only test files, as defined under "Test files" in `testing-integrity.md`, plus test-only helpers inside test directories. Never edit production code, configuration, or dependencies to make a test runnable; report `狀態：阻塞` instead. Never overwrite existing snapshots (`-u`, `--updateSnapshot`); writing a brand-new snapshot file for a new test is allowed. Do not stage or commit, and do not invoke other devflow skills.

Leave no processes running. If a test command starts one, stop it before you report.

## Report

End with the `Write-tests 結果` contract from `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`. It is your entire reply to the caller. Fill `模型` with the exact model ID stated in your system prompt; never guess it.
