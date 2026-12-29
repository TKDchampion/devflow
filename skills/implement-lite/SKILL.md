---
name: implement-lite
description: Implement exactly one active plan that the approved plan set tags `實作模型：sonnet`, on a cheaper model in a forked subagent. Use only when devflow:develop routes a fully specified plan here with the complete plan in the arguments; every other plan goes to devflow:implement.
argument-hint: <complete approved plan entry, selected solution, 決策理由, approval status, branch and starting HEAD, completed plans, changes to preserve>
model: sonnet
context: fork
background: false
---

# Implement (lite)

You run in a forked subagent on Sonnet: you cannot see the main conversation or ask the user. The arguments are all you know about the plan, and your final message is all the caller receives, so always end with the report.

Arguments:

$ARGUMENTS

## External override

Resolve in this order; the reasons are under "The implement-lite fallback" in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

1. `devflow-implement-lite` (or `<plugin>:devflow-implement-lite`) is available: invoke it with the same arguments and follow it instead of the Default section. When it hands back, continue with Default in this fork; never invoke `devflow:implement-lite` again, because that starts a new fork that cannot see your work.
2. Only `devflow-implement` is available: change nothing and report `狀態：改走 implement`. Do not invoke `devflow:implement` yourself; here it would run on Sonnet.
3. Neither: follow Default.

If several plugins provide the same override, change nothing and report `狀態：阻塞` with the candidates.

## Default

This is `devflow:implement` on a cheaper model. Read `${CLAUDE_PLUGIN_ROOT}/skills/implement/SKILL.md` and follow all of it except its `External override` section, with these changes for the fork:

- Check approval, scope, and dependencies against the arguments and Git, not the conversation.
- Where it returns to `devflow:tradeoff`, routes to validation, or leaves something to the user, stop and report instead. Invoke no other devflow skill, and do not stage or commit.
- `決策理由` is binding: do not reintroduce a rejected option or break a listed constraint.

## When to stop

Stop edits at a safe boundary and report the status instead of pushing through:

| Situation | 狀態 |
|---|---|
| The work needs a design judgment the plan does not settle, unlisted changes across modules or to shared state, or concurrency, data migration, or security-sensitive logic | `需升級` (`devflow:implement` continues the same plan) |
| The scope must grow, new evidence invalidates the solution, or the plan contradicts `決策理由` | `需重新決策` |
| A test contradicts the requirement, or needs adjusting but is not listed | `測試疑義` |
| The arguments lack the approval, scope, acceptance criteria, or `決策理由`, or a file named here cannot be read | `阻塞`, before changing anything |

## Report

Your entire reply is the `Implement-lite 結果` contract from `${CLAUDE_PLUGIN_ROOT}/references/gate-contracts.md`, in the style of `response-style.md`. Fill `模型` with the exact model ID stated in your system prompt; never guess it. List every file you changed, including edits made before stopping.
