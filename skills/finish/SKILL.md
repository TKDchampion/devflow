---
name: finish
description: Close a development workflow only after every approved plan has passed validation, received a traffic-light diff review, and reached its required commit checkpoint. Use as the final quality gate before reporting completion.
argument-hint: <workflow evidence>
allowed-tools: Read, Grep, Glob
---

# Finish

## External override

If `devflow-finish` (or `<plugin>:devflow-finish`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: decide from evidence whether `$ARGUMENTS` is genuinely complete. Read `gate-contracts.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first. Use `.devflow/<branch>.md` as the record when it exists, but confirm each claim against Git.

It is complete only when all of these hold:

- Every approved plan ran in order, has a `計畫檢查點`, and is committed on the approved `分支`.
- Each commit is the exact reviewed diff, made after its own explicit user confirmation; 🟡 plans also record the accepted risks. No plan is 🔴 or closed without a commit.
- Required checks passed after each plan's latest edit. Runtime verification and specialist reviews ran when required, or have a specific reason for the skip.
- The combined result matches the selected solution and acceptance criteria.
- No task-owned change remains uncommitted, and no unrelated user change entered a plan commit.

If any fails, return `尚未完成` with the exact next gate. Otherwise return the `完成` contract, listing accepted P2/P3 findings, unresolved `需確認` findings, behavior no test covers, and other residual risks.

Do not create an extra commit, amend, push, merge, rebase, deploy, or open a pull request unless the user separately asked for it.
