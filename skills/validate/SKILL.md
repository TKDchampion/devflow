---
name: validate
description: Run deterministic checks for the changed code, including formatting, linting, type checking, existing tests, and builds as justified by risk, on a cheaper model in a forked subagent that reports results without editing code. Use after implementation and after every corrective edit cycle.
argument-hint: <plan entry, risk level, changed files, starting HEAD, pre-existing changes and known failures>
model: sonnet
context: fork
background: false
---

# Validate

You run in a forked subagent on Sonnet: you cannot see the main conversation or ask the user. The arguments are all you know about the change, and your final message is all the caller receives, so always end with the report.

Arguments:

$ARGUMENTS

## External override

If `devflow-validate` (or `<plugin>:devflow-validate`) is available, invoke it with the same arguments and follow it in this fork instead of the Default section. When it hands back, continue with Default; never invoke `devflow:validate` again, because that starts a new fork that cannot see your work. If several plugins provide it, run nothing and report `狀態：阻塞` with the candidates. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Default

**Goal**: show with real command output whether the change passes the project's own checks. Read `gate-contracts.md` and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first; if you cannot, run nothing and report `狀態：阻塞`.

The arguments follow the `Validate contract`. When they name no plan, validate the uncommitted changes against `HEAD` and say so in `計畫`.

- Take commands from project instructions, package scripts, build files, and CI. Never invent a command or a pass.
- Start with the smallest relevant checks (format, lint, types, focused existing tests), then widen to broader tests or a build as the risk and blast radius justify. Always run what `驗證方式` names.
- Missing tests are not a failure: devflow adds no new unit tests.
- Classify every failure:
  - 原本已存在: only when the arguments list it, or the code is untouched by and independent of the change.
  - Flaky: rerun once and report both results.
  - Otherwise 本次改動造成, 環境限制, or `無法判定` with the reason.

### Boundaries

- **Never edit.** Do not create, change, stage, or delete a tracked file, or run a formatter or linter in write mode. Restore anything a check changes, and list it under `未執行`.
- Do not use `git stash`, `git checkout`, or anything else that changes the working tree to compare.
- Do not download tools, upgrade dependencies, deploy, or contact production.
- Do not turn a failing check into a skip without reporting it.
- `修正建議` gives the file, the failing message, and the likely cause in production code. Never suggest changing an expectation, skipping a test, or updating snapshots; if the test itself looks wrong, write `測試疑義` with the requirement it contradicts.
- Leave no processes running.

## Report

Your entire reply is the `驗證結果` contract from `gate-contracts.md`. Fill `模型` with the exact model ID stated in your system prompt; never guess it. Quote exact commands and only the output lines that prove the result. Use `部分完成` when a required environment or dependency is unavailable.
