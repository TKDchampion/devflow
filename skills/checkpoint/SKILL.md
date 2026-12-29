---
name: checkpoint
description: Isolate, stage, run all required reviews, and wait for explicit human confirmation before committing exactly one completed plan. Use after that plan's implementation, validation, and verification; enforce the red/yellow/green commit gate.
argument-hint: <plan number, scope, evidence, and proposed commit message>
---

# Checkpoint

## External override

If `devflow-checkpoint` (or `<plugin>:devflow-checkpoint`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: turn the one completed plan in `$ARGUMENTS` into one commit whose exact content was reviewed and confirmed by the user.

Read `gate-contracts.md`, `review-severity.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

## Boundaries

- **Only this plan's changes.** Stage explicit paths or safely isolated hunks, never `git add .`, `-A`, `commit -a`, or broad globs. If unrelated changes are already staged, or plan edits cannot be separated from user edits in the same file, stop with `[!] 阻塞` and leave the index alone.
- **The patch identity is `<base commit>..<index tree>`**: `git rev-parse HEAD` and `git write-tree`. If either changes after review, the review and any confirmation are void.
- **Never commit in the turn that shows the review.** 🟢 and 🟡 both need a later explicit confirmation of this exact patch; 🟡 must also accept its listed risks. Plan approval, silence, or an earlier plan's confirmation does not count.
- **🔴 紅燈 never commits**, even when the user asks to bypass it.
- **Never** run `git commit` here (`devflow:commit apply` does), and never amend, push, merge, rebase, or deploy unless separately authorized.

## Prepare

1. Confirm the plan set is approved, and identify this plan's scope, acceptance criteria, and evidence. Compare the tree with the workflow's recorded initial Git state.
2. Stage the plan's changes. Inspect `git diff --cached --check`, the file list and stat, and the full `git diff --cached --binary --full-index`. An empty diff goes back to plan-set revision.
3. Record the patch identity.
4. Run `node ${CLAUDE_PLUGIN_ROOT}/scripts/test-integrity.mjs --lock .devflow/test-lock.json` from the repository root and keep the output as evidence. Exit code 1 is 🔴 紅燈: skip the reviews, report the findings, and return to `devflow:improve`, or ask the user when the test itself looks wrong.

## Review

1. Emit `工作流程進度` with the plan in Review.
2. Invoke `devflow:review-routing` with the risk analysis, staged file list, diff summary, and integrity result. Run each specialist it selects on this patch, and record the reason for each one skipped. An unavailable reviewer it named is `阻塞`.
3. Invoke `devflow:commit propose` with the diff summary and the plan's message. If the message changes, show both; the confirmation covers the returned one.
4. Invoke `devflow:review` on the same patch with all evidence. The strongest signal across all reviews wins.
5. Show the files, diff summary, findings (confirmed, `需確認`, and removed by verification), patch identity, commit message, and signal.
6. 🔴: return to `devflow:improve`, then validation and a fresh checkpoint. 🟡 or 🟢: when `.devflow/<branch>.md` exists, record the pending gate (write point 2 in `${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`), emit `Commit 確認`, and stop.

## After the user confirms

1. Check that the reply covers this plan, message, identity, and, for 🟡, every listed risk. Rerun `git rev-parse HEAD` and `git write-tree`; if either differs, review the new patch instead.
2. Emit `工作流程進度` with the plan in Commit, then invoke `devflow:commit apply` with the confirmed message, both OIDs, and the confirmation evidence.
3. Verify that the commit's parent is the recorded base and `git rev-parse HEAD^{tree}` equals the reviewed tree. On a mismatch or a hook rejection, emit `[!] 阻塞` with the exact repository state; do not claim success or rewrite history.
4. Report the hash and subject, what remains in the working tree, and the `計畫檢查點` contract with the signal and confirmation evidence. Record the commit in the state file (write point 3).

If the user chooses to fix findings or cancels, do not commit; return to `devflow:improve` when applicable.
