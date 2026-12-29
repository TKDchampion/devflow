---
name: develop
description: Run the complete risk-based development quality-gate workflow for a software change. Use only when the user explicitly invokes the development workflow and wants analysis, solution trade-offs, implementation, validation, verification, and independent review coordinated end to end.
argument-hint: <development request> | resume | status
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/session-model.mjs:*)
---

# Develop

**Goal**: take `$ARGUMENTS` from request to reviewed, user-confirmed commits, with only the gates its risk justifies. If it is empty, use the user's latest concrete development request. If it is exactly `resume` or `status`, go to "Resume and status".

## External override

If `devflow-develop` (or `<plugin>:devflow-develop`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Boundaries

- **The user decides.** The solution choice, the plan-set approval, and every commit confirmation are separate explicit replies. A recommendation, silence, or an earlier approval never counts as the next one.
- **No early edits.** Edit, stage, and commit nothing before the plan set is approved, and make no plan while a meaningful solution decision is open.
- **One plan at a time**, only within its approved scope. Preserve every unrelated user change.
- **Commit only through `devflow:checkpoint`**, on a later user turn that confirms the exact reviewed patch. 🔴 紅燈 never commits. Never push, merge, rebase, or deploy on your own.
- **No new unit tests.** Only existing tests that a requirement change makes wrong are adjusted, by `devflow:write-tests`, before implementation. Implementers never touch test files.
- **New evidence** that invalidates the solution, needs scope outside the plan set, or leaves an approved plan with no diff: stop at a safe boundary and return to `devflow:tradeoff` or `devflow:plan` for a new decision and approval.
- **Never run silently.** Emit the `工作流程進度` contract before analysis, after risk routing, before every user wait, at the start and end of each plan, and before review and commit. Say so when the model changes or a plan runs on a different skill than its tag selects.

## References

Read `gate-contracts.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` before starting. Read the others only when you reach them, so the main conversation stays small: `workflow-state.md` when creating or resuming the state file, `testing-integrity.md` and `model-routing.md` before the first plan, `skill-overrides.md` when an override is involved, and `tool-strategy.md` before delegating exploration or using a bundled command.

## Model guard

The main conversation must run on Opus or stronger (Opus, Fable, Mythos). Make this the first action of every turn that starts or continues the workflow, including `resume`; `status` skips it:

`node ${CLAUDE_PLUGIN_ROOT}/scripts/session-model.mjs --session ${CLAUDE_SESSION_ID}`

Trust its output, never your own belief about your model.

- `判定：通過`: continue, and use its `模型` value in the progress contract.
- `判定：不通過`: do nothing else this turn. Show the result and ask the user to switch with `/model opus` or the model selector, then reply. Do not offer to continue on the weaker model.
- `判定：無法判定`: stop the same way, and continue only after the user confirms from the model selector that the session runs on Opus or higher.

## Before the plans

1. **Analyze**: record the initial Git status, `HEAD`, and pre-existing changes. Invoke `devflow:analyze`; its fork sees only the arguments, so pass the request verbatim, ticket content, and every constraint or answer the user gave.
2. **Clarify and decide**, by the risk and gates it returns:

   | Risk | Gates before planning |
   |---|---|
   | LOW | none |
   | MEDIUM | `devflow:tradeoff` if a meaningful decision exists |
   | HIGH | `devflow:grill` if ambiguity is material → `devflow:architecture` (pass the clarified task, `任務分析`, and the answers) → `devflow:tradeoff` if a meaningful decision exists |

3. **Plan**: invoke `devflow:plan` for every task, show the complete `執行計畫組`, and stop. Approval covers the branch action, scopes, `實作模型` tags, test fields, and proposed commit messages, including any the user changed while approving. It never authorizes a commit.
4. **Branch**: after approval, invoke `devflow:branch apply` with the approved action. On `阻塞`, stop and ask. Confirm the branch and `HEAD` with Git, create the state file, link it, and suggest that the user may clear the conversation here.

## Each plan

1. **Adjust listed tests**: only when `可修改的既有測試` is not `無`, invoke `devflow:write-tests`. Then lock the tests, for every plan.
2. **Implement** with the skill chosen under "Routing a plan" in `model-routing.md`: `sonnet` → `devflow:implement-lite`; `opus`, or a missing tag → `devflow:implement`; `devflow-implement` without `devflow-implement-lite` → always `devflow:implement`. Never move a plan from `opus` to `sonnet` yourself.
3. **Snapshots**: only when a listed test has snapshot assertions, run the snapshot step in `testing-integrity.md`.
4. **Check**: `devflow:validate`, then `devflow:verify` for HIGH risk and whenever acceptance criteria need runtime evidence. That includes changed observable behavior no existing test covers, because no new test will prove it.
5. **Checkpoint**: `devflow:checkpoint` stages, reviews, signals, and waits for the user. On 🔴 紅燈, use `devflow:improve` (re-implementation goes to `devflow:implement` whatever the tag), rerun affected checks, and checkpoint again. After two correction cycles, report the blocker instead.
6. **Close**: after the confirmed commit is recorded, `unlock` the tests, mark the plan complete, suggest clearing the conversation, and start the next plan.

After the last plan's commit, invoke `devflow:finish`; when it returns `完成`, set `狀態：完成` in the state file.

`write-tests`, `implement-lite`, `validate`, and `verify` run in forks that see only their arguments. Pass everything their contract in `gate-contracts.md` lists, copying the plan entry and `決策理由` in full. Show each result to the user and act on its status as that contract says. `validate` and `verify` never edit: fix introduced failures here, within the plan's scope, then invoke them again.

## Test lock

The commands are `node ${CLAUDE_PLUGIN_ROOT}/scripts/test-lock.mjs <command>` from the repository root; `testing-integrity.md` explains them.

- `lock --plan <n> --allowed "<listed paths, comma-separated>"` right before implementation; omit `--allowed` when the list is `無`.
- **`測試疑義`, or a review finding about a test**: show the user the test, the requirement, and the evidence. If the implementation is wrong, fix it. If the test must change, the user approves adding it to `可修改的既有測試`; restoring a weakened test needs no approval. Then `verify` → `unlock` → `devflow:write-tests` → `lock`.
- `verify` exiting 1 means a test changed after the lock. Stop and let the user decide; re-locking would record the change as approved.
- `unlock` after the plan's commit and whenever the workflow stops, never to get past a failing test.

## Resume and status

- `resume`: continue the workflow in `.devflow/<current branch>.md` by "Resume" in `workflow-state.md`. Check the file against Git first; it is never a commit confirmation.
- `status`: show the progress, pending gate, complete plan set, and file link by "Status" in the same file, then stop.

A short reply answers only the decision that is immediately pending: `B` selects an option, `確認計畫` or `核准` approves the displayed plan set, and `確認 commit` confirms the one exact pending patch. A changed requirement or patch identity invalidates the confirmation.
