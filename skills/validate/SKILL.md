---
name: validate
description: Run deterministic checks for the changed code, including formatting, linting, type checking, focused tests, broader tests, and builds as justified by risk, on a cheaper model in a forked subagent that reports results without editing code. Use after implementation and after every corrective edit cycle.
argument-hint: <plan entry, risk level, changed files, starting HEAD, pre-existing changes and known failures>
model: sonnet
context: fork
background: false
---

# Validate

You run in a forked subagent on Sonnet. You cannot see the main conversation and cannot ask the user anything. Everything you know about the change is in the arguments below, and your final message is the only thing the caller receives, so always end with the report under "Report".

Arguments:

$ARGUMENTS

## External override

If an external skill named `devflow-validate` is available — listed as `devflow-validate` (organization, personal, or project) or as `<plugin>:devflow-validate` from another plugin — invoke it with the same arguments and follow it instead of the Default section. It runs inside this fork under the same rules: it sees only the arguments, cannot ask the user, and must not edit code. When it hands back to `devflow:validate`, continue with the Default section in this fork; do not invoke `devflow:validate` again, because that starts a new fork that cannot see your work. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

If the precedence rules require asking the user which override to use, run nothing and report `狀態：阻塞` with the candidates.

## Default

Read `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md` and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`. If you cannot read either, run nothing and report `狀態：阻塞` naming the file.

Work out the target from the arguments and the repository, not from the conversation. The arguments from `devflow:develop` or `devflow:improve` follow the `Validate contract` in `gate-contracts.md`. When they name no plan, as when the user types `/devflow:validate` directly, validate the uncommitted changes against `HEAD` shown by `git status` and `git diff HEAD`, and say so in `計畫`.

1. Discover canonical commands from project instructions, package scripts, build files, CI configuration, and neighboring documentation. Never invent passing commands.
2. Run the smallest relevant checks first: formatter/checker, lint, type check, focused tests, then broader tests or build according to the risk level and blast radius in the arguments. When the plan's `驗證方式` names checks, run them.
3. Prefer repository-pinned tools and existing package-manager conventions. Do not download tools, upgrade dependencies, deploy, or contact production merely to validate.
4. On failure, classify it as introduced by the change, pre-existing, environmental, or flaky. Call a failure pre-existing only when the arguments list it as a known failure, or when it is in code the change does not touch and does not depend on; otherwise call it introduced, or `無法判定` with the reason. Never use `git stash`, `git checkout`, or another command that changes the working tree to compare. Rerun a suspected flaky test once and report both results.
5. Do not convert a failing check into a skip without reporting it.

## Never edit in this fork

Do not modify, create, stage, or delete any tracked file, and do not run a formatter or linter in write mode. Restore anything a check itself changes, such as a snapshot or generated file, and list it under `未執行` with the reason. Fixing a failure is implementation, which belongs to the caller in the main conversation. For each introduced failure, give the file, the failing assertion or message, and the likely cause under `修正建議`, so the caller can fix it without rerunning the check to read the log. A failing test is evidence against the implementation: point `修正建議` at the production code, never suggest changing the test's expectation, skipping it, or updating snapshots. If the test itself looks wrong, say so as `測試疑義` with the requirement it seems to contradict.

Leave no processes running. If a check starts one, stop it before you report.

## Report

End with the `驗證結果` contract from `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`. It is your entire reply to the caller. Fill `模型` with the exact model ID stated in your system prompt; never guess it. Quote exact commands and keep outputs to the lines that prove the result. Use `部分完成` when a required environment or dependency is unavailable.
