---
name: develop
description: Run the complete risk-based development quality-gate workflow for a software change. Use only when the user explicitly invokes the development workflow and wants analysis, solution trade-offs, implementation, validation, verification, and independent review coordinated end to end.
argument-hint: <development request> | resume | status
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/session-model.mjs:*)
---

# Develop

## External override

If an external skill named `devflow-develop` is available — listed as `devflow-develop` (organization, personal, or project) or as `<plugin>:devflow-develop` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. Do not yield when that skill itself sent you here to run the default. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Coordinate the request `$ARGUMENTS` through visible, proportionate quality gates. If `$ARGUMENTS` is empty, use the user's latest concrete development request. If `$ARGUMENTS` is exactly `resume` or `status`, follow "Resume and status" below instead of starting a new workflow.

Read `${CLAUDE_PLUGIN_ROOT}/references/risk-model.md`, `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`, `${CLAUDE_PLUGIN_ROOT}/references/tool-strategy.md`, `${CLAUDE_PLUGIN_ROOT}/references/model-routing.md`, `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`, `${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`, `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`, and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` before routing. Apply the response style to every interim and final user-facing message, including delegated agent results.

## Model guard

The main conversation must run on Opus or a stronger model (Opus, Fable, or Mythos), because the decision stages, fixes, and every gate run here. Check it with this command, never from your own belief about which model you are:

`node ${CLAUDE_PLUGIN_ROOT}/scripts/session-model.mjs --session ${CLAUDE_SESSION_ID}`

It reads the model that produced the latest reply from the session transcript. Run it as the first action of the initial turn and of every later turn that continues this workflow, including `resume`, before any analysis, edit, staging, or commit. `status` only reads the state file and skips it.

- `判定：通過`: continue. Use its `模型` value for the main conversation's `模型` line in the progress contract.
- `判定：不通過`: stop and do nothing else this turn. Show the `模型檢查` result, and tell the user to switch with `/model opus` or the model selector below the input box, then reply to continue. Do not offer to continue on the weaker model.
- `判定：無法判定`: stop the same way. Ask the user to confirm from the model selector that the session runs on Opus or higher, and continue only after an explicit reply confirming it. Never substitute your own claim about your model.

## Visible progress

Emit an initial `工作流程進度` contract before analysis, then emit a route-specific update after risk routing. Emit another update before every user decision, at the start and end of each plan, and before review and commit. Update the active marker as work advances. Never silently run several plans as one opaque implementation phase. Every update includes the `模型` line from the progress contract. Once the state file exists, every update also links it. Whenever the model changes from the previous update, such as a hand-off to the `analyze`, `architecture`, `implement-lite`, `validate`, `verify`, `branch`, or `commit` fork, an escalation back to the main conversation, or a review by reviewer agents, say so in that update.

## Non-negotiable decision gate

When a meaningful architectural or implementation decision exists:

1. Do not modify code.
2. Present two or three viable approaches with concise trade-offs.
3. Recommend one approach with reasons tied to the repository and request.
4. Stop and wait for the user's explicit selection.
5. Create the execution plan set only after selection, then wait for separate plan-set approval before editing code.

A recommendation, prior convention, or lack of objection is not user approval. Do not create option theater for a trivial change with one obvious approach.

## Workflow

1. Emit the initial `工作流程進度`, then invoke `devflow:analyze` with the request. It runs in a fork that cannot see this conversation, so pass the request verbatim, any ticket content the user gave, and every constraint, answer, or fact the user stated in this conversation. Preserve its risk level, ambiguity, decision status, and required gates. Capture the initial Git status, current `HEAD`, and any pre-existing staged or unstaged changes so later commits cannot absorb unrelated work. After routing, emit the route-specific progress update.
2. For HIGH risk with material ambiguity, invoke `devflow:grill`. Ask only questions whose answers alter behavior, risk, scope, or architecture. Stop for the answers, then update the analysis.
3. For HIGH risk, invoke `devflow:architecture` before proposing solutions. It also runs in a fork: pass the clarified task, the `任務分析`, and the user's answers from `devflow:grill`.
4. If a meaningful decision exists, invoke `devflow:tradeoff`. Stop at `狀態：等待使用者`. On the next user turn, record the explicit choice and continue; do not ask again unless new evidence invalidates it.
5. Invoke `devflow:plan` for every task. Split non-trivial work into the smallest useful ordered set of independently reviewable, committable plans. A truly indivisible LOW task may use one plan, but state why it cannot be split without creating artificial commits.
6. Show the complete `執行計畫組` with `核准狀態：等待使用者`, then stop. Do not edit, stage, or commit until the user explicitly approves the plan set. Approval authorizes only the listed branch action, plan scopes, `實作模型` tags, and proposed commit messages; it does not authorize any `git commit`. If the user changes a tag while approving, use the changed tag.
7. After approval and before the first plan, invoke `devflow:branch apply` with the approved branch action from the plan set's `分支` field. If it reports `阻塞`, stop and ask the user. Afterwards, confirm with `git branch --show-current` and `git rev-parse HEAD` that the approved branch is checked out, and record them as the workflow's starting point. Then create the state file described in `${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`, link it, and suggest that the user may clear the conversation here.
8. Execute exactly one plan at a time. For the active plan only, follow "Tests before implementation" below, then invoke the implementing skill chosen under Model routing, then `devflow:validate`, then `devflow:verify` when observable behavior is required. Both run in Sonnet forks that never edit code: pass them the arguments in the `Validate contract` and `Verify contract` of `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`, show each result to the user, and act on it as that contract says. Fix introduced failures yourself in this conversation within the plan's scope, then invoke the same skill again. Do not begin a later plan early.
9. Invoke `devflow:checkpoint` for the active plan. It must isolate and stage only that plan's changes, establish the exact patch identity, run every specialist review selected by `devflow:review-routing` and the independent correctness review against that same staged patch, emit the traffic-light result, and enforce the commit gate.
10. On 🔴 紅燈, do not commit. Invoke `devflow:improve`, and use `devflow:implement` for any re-implementation in that correction cycle whatever the plan's tag. Then repeat affected validation and verification before a fresh checkpoint for that same plan. The checkpoint must rerun affected specialist and correctness reviews against the new patch identity. Limit this loop to two correction cycles; after that, report the blocker.
11. On 🟡 黃燈, after `devflow:checkpoint` records the pending gate in the state file, show the findings, proposed commit message, and `Commit 確認`, and stop. Commit only on a later user turn that explicitly accepts the listed residual risks and confirms that exact patch.
12. On 🟢 綠燈, after `devflow:checkpoint` records the pending gate in the state file, show the clean review, proposed commit message, and `Commit 確認`, and stop. Commit only on a later user turn that explicitly confirms that exact patch.
13. After a valid confirmation, allow `devflow:checkpoint` to commit through `devflow:commit`, record the commit hash and confirmation evidence (`devflow:checkpoint` writes them to the state file), run `node ${CLAUDE_PLUGIN_ROOT}/scripts/test-lock.mjs unlock`, mark the plan complete, suggest that the user may clear the conversation before the next plan, then start the next approved plan.
14. If implementation reveals a new meaningful decision or requires scope outside the approved plan set, stop and return to `devflow:tradeoff`; create and obtain approval for a revised plan set afterward.
15. If an approved plan produces no diff, stop and revise the plan set instead of recording a synthetic no-commit completion.
16. After every plan has a recorded reviewed and explicitly confirmed commit, invoke `devflow:finish`. When it returns `完成`, set `狀態：完成` in the state file.

## Tests before implementation

Follow `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`. For the active plan:

1. If its `測試策略` is `先寫測試`, or its `可修改的既有測試` is not `無`, invoke `devflow:write-tests` before any implementation. It runs in a Sonnet fork that cannot see this conversation: pass everything the `Write-tests contract` in `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md` lists, copying the plan entry and `決策理由` in full. Show its `Write-tests 結果` and act on its status as that contract says. A bug-fix test reported `已通過` does not reproduce the bug; show that to the user before implementing.
2. Lock the tests right before implementation, for every plan whatever its strategy: `node ${CLAUDE_PLUGIN_ROOT}/scripts/test-lock.mjs lock --plan <n> --allowed "<paths from 可修改的既有測試, comma-separated>"` (omit `--allowed` when it is `無`). Run it from the repository root. While the lock exists, the plugin's hook rejects test edits; never remove the lock to get around a failing test.
3. Snapshot step, only when the plan's tests include snapshot assertions: after the implementing skill reports `完成` and before `devflow:validate`, run `test-lock.mjs snapshots --begin`, run the project's test command for only the plan's snapshot test files (add `-u` only for files listed in `可修改的既有測試`), then `test-lock.mjs snapshots --end`. Do not `unlock` for this step. Say which snapshots were written or changed in the progress update; checkpoint review checks their contents.
4. Implementers never edit tests. When `devflow:implement-lite` reports `測試疑義`, or `devflow:implement` stops with one, show the test, the requirement, and the evidence to the user and ask which is wrong. If the implementation is wrong, continue the plan. If the test is wrong, the user must approve adding it to the plan's `可修改的既有測試`; then `verify`, `unlock`, invoke `devflow:write-tests` for that change, `lock` again, and continue.
5. A correction cycle that needs a test change (a test-review gap, a missing regression test, or restoring a weakened test) follows the same `verify` → `unlock` → `devflow:write-tests` → `lock` sequence; `devflow:improve` never edits tests itself.
6. Run `test-lock.mjs verify` before every `unlock` and `lock` in a correction cycle. If it exits 1, a test changed after the lock (outside `devflow:write-tests`): stop, show the files to the user, and do not re-lock until the user decides whether to restore them; re-locking would record the changed tests as approved.
7. `unlock` after the plan's commit (workflow step 13), and before stopping the workflow for any other reason, so the lock never blocks unrelated work.

## Model routing

Skills and reviewer agents pin their own models, so never switch models yourself. `devflow:validate` and `devflow:verify` always run in Sonnet forks and need no routing. Your only routing decision is which implementing skill runs the active plan. Follow `${CLAUDE_PLUGIN_ROOT}/references/model-routing.md`:

1. Check external overrides first, using "The implement-lite fallback" in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`. If `devflow-implement` is available and `devflow-implement-lite` is not, invoke `devflow:implement` for every plan whatever its tag.
2. Otherwise route by the approved `實作模型` tag: `sonnet` → `devflow:implement-lite`; `opus`, or a missing or unclear tag → `devflow:implement`.
3. `devflow:implement-lite` runs in a forked subagent on Sonnet that cannot see this conversation. Pass it everything the `Implement-lite contract` in `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md` lists, copying the plan entry and the `決策理由` in full rather than summarizing them. Wait for its `Implement-lite 結果`, show it to the user, and continue by its status:
   - `完成`: continue with `devflow:validate` in this conversation.
   - `需升級`: continue the same plan with `devflow:implement`, and tell it which edits already exist. This needs no new plan-set approval.
   - `需重新決策`: stop and return to `devflow:tradeoff`, as in workflow step 14.
   - `測試疑義`: follow step 4 of "Tests before implementation".
   - `改走 implement`: invoke `devflow:implement` for the plan and say the `sonnet` tag was not applied.
   - `阻塞`: supply what is missing and invoke `devflow:implement-lite` again, or ask the user when only the user can resolve it.

Never move a plan from `opus` to `sonnet` on your own. Whenever a plan runs on a different skill than its tag selects, say so and why in the progress update.

## Route by risk

- LOW: analyze → plan set → user approval → branch → one plan (write tests if `先寫測試` → lock → implement) → validate → checkpoint review → user commit confirmation → commit → unlock → finish.
- MEDIUM: analyze → tradeoff if meaningful → solution decision → plan set → user approval → branch → repeat plan (write tests if `先寫測試` → lock → implement) → validate → verify if needed → checkpoint (stage → reviews → signal → user commit confirmation → commit) → finish.
- HIGH: analyze → grill if needed → architecture → tradeoff → solution decision → plan set → user approval → branch → repeat plan (write tests if `先寫測試` → lock → implement) → validate → verify → checkpoint (stage → specialist and correctness reviews → signal → user commit confirmation → commit) → finish.

## Resume and status

- `resume`: continue the workflow recorded in `.devflow/<current branch>.md`, following "Resume" in `${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`. Check the file against Git before trusting it, and never treat it as a commit confirmation.
- `status`: show the state file's progress, pending gate, and complete plan set with its link, following "Status" in the same file, then stop without changing anything.

## Resume behavior

Treat a short reply such as `B` as a solution selection only when the immediately preceding decision is waiting and option B is unambiguous. Treat `確認計畫`, `核准`, or an equivalent clear reply as plan-set approval only when the displayed plan set is the immediately pending decision; never reuse it as commit confirmation. Treat `確認 commit` as authorization only when one exact 🟢 綠燈 or accepted 🟡 黃燈 patch is immediately pending. If the user changes requirements or the patch identity changes, invalidate the confirmation and review again.
