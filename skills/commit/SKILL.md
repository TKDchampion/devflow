---
name: commit
description: Draft commit messages or create exactly one Git commit from already staged changes. devflow:plan and devflow:checkpoint call it with `propose` to draft or check messages, devflow:checkpoint calls it with `apply` only after an explicit user commit confirmation, and the user may invoke /devflow:commit directly.
argument-hint: propose|apply <plans or staged diff, draft message, patch identity, confirmation evidence>
model: haiku
context: fork
background: false
---

# Commit

You run in a forked subagent on Haiku: you cannot see the main conversation or ask the user. The arguments and the repository are all you know, and your final message is all the caller receives, so always end with the report under "Report". Put any question for the user in the report; the caller asks it.

Arguments:

$ARGUMENTS

## External override

If `devflow-commit` (or `<plugin>:devflow-commit`) is available, invoke it with the same arguments and follow it in this fork instead of the rest of this file. When it hands back, continue here; never invoke `devflow:commit` again, because that starts a new fork. If several plugins provide it, change nothing and report the candidates. The mode contract it must honor is in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md` before producing user-facing output.

The first word of the arguments selects the mode: `propose` or `apply`. Without either, run the standalone flow.

## Default commit-message convention

- Follow the language and format of the repository's recent `git log`.
- Without a clear convention: an imperative subject of at most 72 characters that describes only the current plan.
- Add a body after a blank line only when the reason needs explaining.
- Never describe more than one plan in one commit message.

## propose

Change nothing. For each plan or staged diff supplied, return the commit message that satisfies the convention. If a supplied draft already complies, return it unchanged. Report a question for any value the convention needs but the repository cannot supply, such as a ticket key; never invent it.

## apply

1. Require the confirmed commit message, the reviewed base-commit and index-tree OIDs, and the user's explicit commit-confirmation evidence. If any is missing, stop with `[!] 阻塞`.
2. Re-run `git rev-parse HEAD` and `git write-tree`. If either differs from the reviewed identity, do not commit; return to `devflow:checkpoint` for a fresh review.
3. Write the confirmed message to a temporary file and run `git commit -F <file>`, committing only the staged index.
4. Never run `git add`, `git commit -a`, `--amend`, `--no-verify`, or push.
5. If the command or a hook fails, show the exact output and stop. Do not retry another way.
6. Return the commit hash, subject, and parent. `devflow:checkpoint` verifies the commit against the reviewed identity.

## Standalone

This fork cannot wait for a confirmation, so the standalone flow takes two invocations.

1. When the user invokes `/devflow:commit` without a mode, inspect the staged file list, stat, and patch. If nothing is staged, say so and stop. Do not stage anything.
2. Run `propose` for the staged diff, then report the staged files, the message, `git rev-parse HEAD`, `git write-tree`, and the exact confirmation command: `/devflow:commit apply base <HEAD OID> tree <tree OID> 訊息：<message>`. Change nothing.
3. When the user types that `apply` command, treat it as the explicit commit confirmation for exactly that identity and message, and run `apply` steps 2–6. If the identity changed, commit nothing and report the new staged diff.

## Report

End with `Commit 提案` (one message per plan or staged diff, plus any question for the user) for `propose` or the standalone first step, `Commit 結果` (hash, subject, parent) for `apply`, or `[!] 阻塞` with the exact command output. Start it with `模型：<exact model ID stated in your system prompt>`; never guess it.
