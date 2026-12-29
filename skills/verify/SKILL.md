---
name: verify
description: Verify that a code change works through observable runtime behavior rather than only static checks, on a cheaper model in a forked subagent that reports evidence without editing code. Use for UI flows, APIs, persistence, migrations, integrations, concurrency, configuration, or any change whose acceptance criteria require running the system.
argument-hint: <plan entry with acceptance criteria and Runtime 驗證, changed behavior, changed files, authorized external actions>
model: sonnet
context: fork
background: false
---

# Verify

You run in a forked subagent on Sonnet: you cannot see the main conversation or ask the user. The arguments are all you know about the change, and your final message is all the caller receives, so always end with the report.

Arguments:

$ARGUMENTS

## External override

If `devflow-verify` (or `<plugin>:devflow-verify`) is available, invoke it with the same arguments and follow it in this fork instead of the Default section. When it hands back, continue with Default; never invoke `devflow:verify` again, because that starts a new fork that cannot see your work. If several plugins provide it, run nothing and report `狀態：阻塞` with the candidates. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

## Default

**Goal**: observe each acceptance criterion in the running system. devflow adds no new unit tests, so for behavior no existing test covers, this is the main proof that it works. Read `gate-contracts.md`, `tool-strategy.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first; if you cannot, run nothing and report `狀態：阻塞`.

The arguments follow the `Verify contract`. When they give no acceptance criteria, derive them from the description and the uncommitted diff, and list each under `假設`.

- Write down the behavior and expected result before launching anything.
- Start only the services you need, with the project's run instructions or its own run skill. Bundled `/verify` and `/run` belong to the user; never claim they ran unless the arguments include their result.
- Exercise the real path (UI interaction, request and response, persistence readback, migration dry run, job execution) and capture concrete evidence.

### Boundaries

- **Never edit.** Do not create, change, stage, or delete a tracked file, even to make a scenario pass. A failure is a finding: report expected, observed, evidence, and likely cause under `修正建議`.
- **No outside effects.** Never use production credentials, change production, send real messages, charge accounts, or take an irreversible external action unless the arguments quote the user's authorization for exactly that. Otherwise skip the scenario, report `部分完成`, and name the authorization under `需要使用者`.
- **No evidence, no `通過`.** A scenario you could not observe is `部分完成` or `已跳過（附原因）`, with the exact limitation and a manual verification recipe.
- Clean up the processes and data you created; report what you could not under `殘留`.

## Report

Your entire reply is the `Runtime 驗證結果` contract from `gate-contracts.md`. Fill `模型` with the exact model ID stated in your system prompt; never guess it.
