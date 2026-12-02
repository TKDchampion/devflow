---
name: branch
description: Propose or create the working branch for a devflow task. devflow:plan calls it with `propose` to fill the plan set's 分支 field, devflow:develop calls it with `apply` after plan-set approval, and the user may invoke /devflow:branch directly.
argument-hint: propose|apply <task and ticket, or the approved branch action>
model: haiku
context: fork
background: false
---

# Branch

You run in a forked subagent on Haiku. You cannot see the main conversation and cannot ask the user anything. Everything you know is in the arguments below and in the repository, and your final message is the only thing the caller receives, so always end with the report under "Report". When the user must answer something, put the question in the report; the caller asks it.

Arguments:

$ARGUMENTS

## External override

If an external skill named `devflow-branch` is available — listed as `devflow-branch` (organization, personal, or project) or as `<plugin>:devflow-branch` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. It runs inside this fork under the same rules: it sees only the arguments and cannot ask the user. When it hands back to `devflow:branch`, continue with the rest of this file in this fork; do not invoke `devflow:branch` again, because that starts a new fork. If the precedence rules require asking the user which override to use, change nothing and report the candidates. Otherwise follow this file strictly. Precedence, the mode contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` before producing user-facing output.

The first word of the arguments selects the mode: `propose` or `apply`. Without either, run the standalone flow.

## Default branching convention

- Stay on the current branch; do not create or switch branches.
- If `HEAD` is detached, change nothing and report the question of which branch to use instead of creating one.

## propose

Change nothing. Inspect `git branch --show-current` and `git status --porcelain`, then return:

- `分支動作`: `沿用 <current branch>` or `建立 <name>，base <ref>`
- Any value the convention needs but the repository cannot supply, such as a ticket key, as a question for the user. Never invent it.

## apply

1. Confirm the arguments say the plan set is explicitly approved, or that the user typed `/devflow:branch apply` with an exact action, and take the branch action from them. Use exactly the approved branch name and base.
2. To keep the current branch, confirm `git branch --show-current` matches it. If it differs or `HEAD` is detached, stop with `[!] 阻塞`.
3. To create a branch, inspect `git status --porcelain`, then run `git switch -c <name> <base>`.
4. Stop with `[!] 阻塞` and show the exact command output when the branch already exists, the base is missing, switching would require stashing, discarding, or overwriting local changes, or the command fails. Do not retry another way.
5. Never stash, reset, delete or force-update a branch, or push.
6. Return `分支結果`: the branch, its base, the new `HEAD`, and whether it was created or kept.

## Standalone

When the user invokes `/devflow:branch` without a mode, run `propose` and report the result with the exact command to confirm it, such as `/devflow:branch apply 建立 <name>，base <ref>`. Change nothing; this fork cannot wait for the confirmation.

## Report

End with `分支提案` for `propose` or the standalone flow, `分支結果` for `apply`, or `[!] 阻塞` with the exact command output. Start it with `模型：<exact model ID stated in your system prompt>`; never guess it. Keep it to the fields above and any question for the user.
