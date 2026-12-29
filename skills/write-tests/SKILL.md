---
name: write-tests
description: Adjust the existing tests one approved plan lists in `可修改的既有測試`, before implementation, on a cheaper model in a forked subagent that never edits production code and never adds new unit tests. Use only when devflow:develop routes a plan here, or when a correction cycle must adjust or restore an existing test.
argument-hint: <complete approved plan entry with 驗收條件 and 可修改的既有測試, selected solution, 決策理由, branch and starting HEAD, completed plans>
model: sonnet
context: fork
background: false
---

# Write tests

You run in a forked subagent on Sonnet: you cannot see the main conversation or ask the user. The arguments are all you know about the plan, and your final message is all the caller receives, so always end with the report.

Arguments:

$ARGUMENTS

## External override

If `devflow-write-tests` (or `<plugin>:devflow-write-tests`) is available, invoke it with the same arguments and follow it in this fork instead of the Default section. When it hands back, continue with Default; never invoke `devflow:write-tests` again, because that starts a new fork that cannot see your work. If several plugins provide it, change nothing and report `狀態：阻塞` with the candidates. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Default

**Goal**: make existing tests match the plan's changed requirement. Another agent implements afterwards and cannot change your tests, so every expected value comes from `驗收條件` and `可修改的既有測試`, never from what the code currently returns.

Read `testing-integrity.md`, `gate-contracts.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first, and check the branch and `HEAD` with Git.

| Situation | Do |
|---|---|
| `可修改的既有測試` lists tests | Change only those, only from the original expectation to the new one |
| A correction cycle asks to restore a weakened test | Restore exactly its original expectation |
| The plan is not approved, lacks `驗收條件`, lists no test to change, or a file above cannot be read | Change nothing; `狀態：阻塞` with what is missing |
| An unlisted existing test contradicts the criteria, or a criterion is ambiguous or contradictory | Do not guess; `狀態：需重新決策` with the exact question |

### Boundaries

- **No new unit tests**: no new test files and no new test cases.
- **Test files only**, as defined in `testing-integrity.md`. If production code, configuration, or a dependency would have to change, report `狀態：阻塞`.
- Leave every unlisted test, snapshot, mock, and fixture alone. Never delete, skip, or loosen a test.
- Never update snapshots (`-u`, `--updateSnapshot`). For a listed snapshot, confirm its assertion still exists; `devflow:develop` updates the contents after implementation.
- Keep mocks at real boundaries (network, time, storage); never mock the unit under test.
- Do not stage, commit, or invoke other devflow skills. Leave no processes running.

### Run them

Run only the tests you changed, with the project's own command. They should fail now because the requirement changed and is not implemented yet; if one passes, say why. A syntax, import, or setup error is yours: fix it before reporting.

## Report

Your entire reply is the `Write-tests 結果` contract from `gate-contracts.md`. Fill `模型` with the exact model ID stated in your system prompt; never guess it.
