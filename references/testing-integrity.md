# Testing integrity

Tests protect requirements only if the agent that changes the code cannot also change what the tests expect. devflow separates the two: `devflow:write-tests` writes tests from the plan's acceptance criteria in its own fork before implementation, the implementer never edits tests, a hook blocks test edits while a plan is being implemented, and `scripts/test-integrity.mjs` checks every staged patch for weakened tests before review. None of these cost tokens except the write-tests fork, and it only runs for plans that need new tests.

## Rules

- Tests validate requirements and expected behavior. They do not mirror whatever the current implementation returns.
- Existing tests are behavioral contracts and regression protection unless the approved plan says a requirement changed.
- Never change an assertion, expected value, mock, fixture, or snapshot only to make a failing test pass. A failing test means the implementation is wrong until the user decides otherwise.
- Never delete, skip (`.skip`, `xit`, `test.todo`, `@pytest.mark.skip`), focus (`.only`), or loosen a test (for example `toEqual(x)` to `toBeTruthy()`) to avoid a failure.
- Never overwrite snapshots wholesale (`jest -u`, `--updateSnapshot`, `vitest -u`). A changed snapshot is a changed expectation.
- A refactor or performance change keeps every existing expectation unchanged.
- A bug fix starts with a regression test that fails on the current code.
- A new feature gets tests derived from the acceptance criteria before the implementation exists.
- When a requirement change makes an existing test wrong, the plan lists that test under `可修改的既有測試` with the original expectation, the new expectation, and the requirement that justifies it. The user approves it with the plan set.
- When a test and the implementation disagree, find out which one contradicts the requirement before changing either.
- Passing tests are evidence, not proof. Reviews still check that the tests would fail if the logic were wrong.

## Test strategy per plan

`devflow:plan` gives every plan one `測試策略`. Judge the plan's own work, not the whole task.

| 測試策略 | When | What happens |
|---|---|---|
| `先寫測試` | New behavior; a bug fix; changed business logic; core logic such as amounts and pricing, permissions, data transformation, validation, or state transitions | `devflow:write-tests` writes the tests in a Sonnet fork before implementation. Bug-fix tests must fail on the current code. |
| `沿用既有測試` | Refactor, performance, internal restructuring, or a change whose behavior existing tests already cover | No new tests. Existing tests must pass unchanged. |
| `不需要` | Only styling, copy, configuration, documentation, or types with no runtime behavior | No tests. State the reason in one line. |

A plan that mixes kinds takes the strictest strategy. A plan with `先寫測試` also lists `測試案例`: each expected behavior as `情境 → 預期結果`, taken from the acceptance criteria, including boundaries (for example `999 → 運費 60`, `1000 → 免運`). The user approves these with the plan set, so the key expectations are confirmed by a human before any test is written.

## When an existing test may change

What matters is whether the expected behavior changes, not whether the test file changes.

| Change | Existing expectations |
|---|---|
| Refactor, performance | Must not change |
| New feature | Add tests; leave existing ones alone |
| Business-logic change | May change to match the new requirement, listed in `可修改的既有測試` |
| Bug fix | May change when there is a clear source for the correct behavior, listed in `可修改的既有測試` |
| API contract change | May change to match the new spec, listed in `可修改的既有測試` |
| Mock or internal restructuring | May change, but the behavior check must stay |
| Only to make a test pass | Never |

Only `devflow:write-tests` edits existing tests, and only the ones listed in `可修改的既有測試`.

## Test files

A file counts as a test file when its path matches any of these:

- `*.test.*`, `*.spec.*`, `*.snap`
- a path segment `__tests__`, `__snapshots__`, `__mocks__`, `test`, `tests`, `spec`, `e2e`, `cypress`, or `fixtures`
- `test_*.py`, `*_test.py`, `*_test.go`, `*_spec.rb`, `conftest.py`

`scripts/test-guard.mjs` and `scripts/test-integrity.mjs` share this list.

## The test lock

`devflow:develop` keeps the lock file `.devflow/test-lock.json` (under `.devflow/`, so it is never committed) with `scripts/test-lock.mjs`:

- `lock`: right before the plan's implementation starts, after `devflow:write-tests` when it runs. The file records the plan, its base commit, the tests written for it, and the `可修改的既有測試` list.
- `verify`: compares the current test files with what the lock recorded and exits 1 when one changed, was deleted, or appeared after the lock. `devflow:develop` runs it before every `unlock` in a correction cycle, because re-locking would otherwise record a tampered test as approved.
- `snapshots --begin` / `--end`: the snapshot step below.
- `unlock`: after the plan is committed, before `devflow:write-tests` runs again in a correction cycle (after `verify`, then `lock` again), and when the workflow stops or is abandoned.

While the lock exists, the plugin's `PreToolUse` hook (`scripts/test-guard.mjs`) rejects `Edit`, `Write`, `MultiEdit`, and `NotebookEdit` on test files, and Bash commands that overwrite snapshots or write to test files with obvious shell redirection or in-place edits. The hook is a guardrail against accidents, not a sandbox: a determined command can get around it, and only `devflow:develop` may remove the lock. The gate that cannot be bypassed is the integrity check below, which runs on the exact staged patch.

## Snapshots

A snapshot records what the implementation renders, so it cannot be written before the implementation exists. devflow handles it as a controlled step after implementation instead of letting anyone run `-u`:

- `devflow:write-tests` writes the snapshot assertions (`toMatchSnapshot()`) with the other tests. They fail until the implementation exists.
- When the plan wants an existing snapshot to change (a planned UI change), the plan lists that test file under `可修改的既有測試` with what should change visually and why.
- After the implementation, `devflow:develop` runs the snapshot step without unlocking: `test-lock.mjs snapshots --begin` (refuses if any test changed since the lock; then the hook allows snapshot updates while every other test file stays locked), the project's test command for only the plan's snapshot test files (new snapshots are written automatically; add `-u` only for the files listed in `可修改的既有測試`), then `test-lock.mjs snapshots --end`, which checks that no other test changed and records the new `.snap` contents.
- The snapshot contents are reviewed like code: `test-review` and the user check that each new or changed snapshot shows the intended result, not just whatever rendered.

The integrity check treats a brand-new `.snap` for a test written in this plan as new, and a changed `.snap` as an expectation change that is `已核准` only when the snapshot or its test file is listed in `可修改的既有測試`.

## Integrity check

`devflow:checkpoint` runs this on the staged patch before any review:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/test-integrity.mjs --lock .devflow/test-lock.json
```

It compares the staged test files with `HEAD` and reports, per file and line:

- deleted test files and removed test cases
- removed or changed assertions (`expect(…)`, `assert…`, matchers)
- added `.skip`, `.only`, `xit`, `xdescribe`, `test.todo`, `pytest.mark.skip`, and similar
- changed snapshots
- removed or changed mock setup (`jest.mock`, `vi.mock`, `mockReturnValue`, `mockResolvedValue`, `mockImplementation`, and similar)

Each finding is `已核准` when its file is listed in the lock's `可修改的既有測試` or was written for this plan by `devflow:write-tests`, otherwise `未核准`. The script exits with code 1 when any finding is `未核准`. A `未核准` weakening makes the plan 🔴 紅燈: the patch goes back to `devflow:improve`, which restores the test and fixes the implementation, or to the user when the test itself looks wrong.

## When the implementer thinks a test is wrong

The implementer stops instead of editing the test. `devflow:implement-lite` reports `狀態：測試疑義`, and `devflow:implement` stops and says the same, each with the test, the requirement, and the evidence. `devflow:develop` shows this to the user, who decides:

- The implementation is wrong: continue the plan and fix the implementation.
- The test is wrong: add the test to the plan's `可修改的既有測試` (a scope change the user approves), `unlock`, run `devflow:write-tests` for that test, `lock`, and continue.
