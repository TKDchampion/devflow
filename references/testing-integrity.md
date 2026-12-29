# Testing integrity

devflow writes **no new unit tests**: no new test files and no new test cases. When a feature already has tests and an approved requirement change makes one wrong, that test is adjusted to match, and nothing else.

Existing tests protect requirements only if the agent that changes the code cannot also change what they expect. So `devflow:write-tests` adjusts them in its own fork before implementation, the implementer never edits tests, a hook blocks test edits meanwhile, and `scripts/test-integrity.mjs` checks every staged patch.

## Rules

- An existing test is a behavioral contract until the approved plan says its requirement changed.
- A failing test means the implementation is wrong until the user decides otherwise.
- Never change an assertion, expected value, mock, fixture, or snapshot, and never delete, skip, focus, or loosen a test, just to make it pass.
- Never overwrite snapshots wholesale (`jest -u`, `--updateSnapshot`, `vitest -u`). A changed snapshot is a changed expectation.
- Expected values come from the requirement, never from what the code returns.
- Behavior that no existing test covers is proved by `devflow:verify` and listed as residual risk, not by a new test.

## Test strategy per plan

`devflow:plan` searches for existing tests of the behavior each plan changes, then gives the plan one `測試策略`:

| 測試策略 | When | What happens |
|---|---|---|
| `調整既有測試` | A requirement change makes an existing expectation wrong | `devflow:write-tests` changes only the tests in `可修改的既有測試`, before implementation |
| `沿用既有測試` | Existing tests cover the area and their expectations still hold, as in every refactor or performance change | They must pass unchanged |
| `無既有測試` | No existing test covers the changed behavior, or nothing behaves differently at runtime | No tests are written; `Runtime 驗證` proves any changed behavior |

`可修改的既有測試` lists each test with its original expectation, the new one, and the requirement that justifies it. The user approves the list with the plan set. A mock or fixture may be listed when the interface it stands for changes, but the behavior check must stay.

## Test files

A file counts as a test file when its path matches any of these:

- `*.test.*`, `*.spec.*`, `*.snap`
- a path segment `__tests__`, `__snapshots__`, `__mocks__`, `test`, `tests`, `spec`, `e2e`, `cypress`, or `fixtures`
- `test_*.py`, `*_test.py`, `*_test.go`, `*_spec.rb`, `conftest.py`

`scripts/test-files.mjs` holds this list for the hook and the integrity check.

## The test lock

`devflow:develop` keeps `.devflow/test-lock.json` (never committed) with `scripts/test-lock.mjs`:

| Command | When |
|---|---|
| `lock` | Right before every plan's implementation, after `devflow:write-tests` when it runs. Records the plan, base commit, current test changes, and the `可修改的既有測試` list |
| `verify` | Before every `unlock` in a correction cycle. Exits 1 when a test changed, disappeared, or appeared after the lock |
| `snapshots --begin` / `--end` | Around the snapshot step |
| `unlock` | After the plan's commit, before `devflow:write-tests` in a correction cycle, and when the workflow stops |

While the lock exists, the `PreToolUse` hook (`scripts/test-guard.mjs`) rejects edits to test files and commands that overwrite snapshots. It guards against accidents and is not a sandbox; the real gate is the integrity check. Only `devflow:develop` removes the lock.

## Snapshot step

Only when a test in `可修改的既有測試` has snapshot assertions. After implementation and before `devflow:validate`, without unlocking:

1. `test-lock.mjs snapshots --begin`
2. The project's test command with `-u`, for only the listed snapshot test files
3. `test-lock.mjs snapshots --end`

Say which snapshots changed. Review and the user check that each shows the intended result, not just whatever rendered.

## Integrity check

`devflow:checkpoint` runs this on the staged patch before any review:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/test-integrity.mjs --lock .devflow/test-lock.json
```

It reports deleted tests, removed or changed assertions and mocks, added skip or only, changed snapshots, tests changed after the lock, and, while a plan is locked, new test files and added test cases. A finding is `已核准` only when its file is in `可修改的既有測試`, and never when the test changed after the lock. Any `未核准` finding exits 1 and makes the plan 🔴 紅燈.

## When a test looks wrong

The implementer stops and reports `測試疑義` with the test, the requirement, and the evidence. The user decides:

- The implementation is wrong: fix it and continue.
- The test is wrong, or needed adjusting and was not listed: the user approves adding it to `可修改的既有測試`, then `verify` → `unlock` → `devflow:write-tests` → `lock`, and continue.
