---
name: implement-lite
description: Implement exactly one active plan that the approved plan set tags `實作模型：sonnet`, on a cheaper model in a forked subagent. Use only when devflow:develop routes a fully specified plan here with the complete plan in the arguments; every other plan goes to devflow:implement.
argument-hint: <complete approved plan entry, selected solution, 決策理由, approval status, branch and starting HEAD, completed plans, changes to preserve>
model: sonnet
context: fork
background: false
---

# Implement (lite)

You run in a forked subagent on Sonnet. You cannot see the main conversation and cannot ask the user anything. Everything you know about the plan is in the arguments below, and your final message is the only thing the caller receives, so always end with the report under "Report".

Arguments:

$ARGUMENTS

## External override

This skill has a fallback that the other devflow skills do not have. Resolve it in this order; the rule and its reasons are "The implement-lite fallback" in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

1. If an external skill named `devflow-implement-lite` is available — listed as `devflow-implement-lite` (organization, personal, or project) or as `<plugin>:devflow-implement-lite` from another plugin — invoke it with the same arguments and follow it instead of the Default section. When it hands back to `devflow:implement-lite`, continue with the Default section in this fork; do not invoke `devflow:implement-lite` again, because that starts a new fork that cannot see your work.
2. Otherwise, if an external `devflow-implement` is available, change nothing and report `狀態：改走 implement`: the plan must run through `devflow:implement` so that override applies. Do not invoke `devflow:implement` yourself; inside this fork it would run on Sonnet instead of in the main conversation.
3. Otherwise follow the Default section.

If the precedence rules require asking the user which override to use, change nothing and report `狀態：阻塞` with the candidates.

## Default

This skill is `devflow:implement` on a cheaper model. Read `${CLAUDE_PLUGIN_ROOT}/skills/implement/SKILL.md` and follow every instruction in it except its `External override` section, which the steps above already resolved. That file is the single source of truth for how a plan is implemented. If you cannot read it, or `gate-contracts.md` or `response-style.md` named under "Report", change nothing and report `狀態：阻塞` naming the file; never implement without those rules. Because you run in a fork, apply it with these changes:

- Run its "Before editing" checks against the arguments and the repository, not the conversation. Check the branch and `HEAD` with Git, and confirm each dependency plan from the commit history. If the arguments do not say the plan set is approved, or lack the plan's scope or acceptance criteria, change nothing and report `狀態：阻塞` with what is missing.
- Where it says to return to `devflow:tradeoff` or route to validation, do not invoke any skill. Stop and report; `devflow:develop` takes the next step in the main conversation.
- Treat the `決策理由` in the arguments as binding. Follow the reasons the selected option was chosen, and do not reintroduce a rejected option or break a listed constraint. If the plan cannot be done without contradicting them, stop and report `狀態：需重新決策`. If the arguments have no `決策理由`, report `狀態：阻塞`.
- Do not invoke other devflow skills, and do not stage or commit.
- When a test contradicts the requirement as you read it, change no test and report `狀態：測試疑義` with the test, the requirement, and the evidence.

## Stop when the plan needs Opus

The plan was tagged `sonnet` because planning judged it fully specified. If it is not, stop edits at a safe boundary and report `狀態：需升級` instead of pushing through. Stop when the work needs any of these:

- A design judgment the plan does not already settle
- Changes across module boundaries or to shared state that the plan did not list
- Concurrency, data migration, or security-sensitive logic

`devflow:develop` then continues the same plan with `devflow:implement`. This changes the model, not the scope, so it needs no new plan-set approval. If the scope itself has to grow, or new evidence invalidates the selected solution, report `狀態：需重新決策` instead.

## Report

Read `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`, then end with the `Implement-lite 結果` contract from `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`. It is your entire reply to the caller. Fill `模型` with the exact model ID stated in your system prompt; never guess it. List every file you changed, including edits you made before stopping.
