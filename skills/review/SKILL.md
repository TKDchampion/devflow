---
name: review
description: Independently review the exact staged diff for one approved execution plan, report correctness, regression, and latent findings with confidence scores, verify blocking findings, and assign a red/yellow/green commit signal. Use after validation and before every plan commit.
argument-hint: <plan, acceptance criteria, git diff --cached target, and validation evidence>
---

# Review

## External override

If an external skill named `devflow-review` is available — listed as `devflow-review` (organization, personal, or project) or as `<plugin>:devflow-review` from another plugin — invoke it with the same arguments and follow it instead of the rest of this file. Do not yield when that skill itself sent you here to run the default. Otherwise follow this file strictly. Precedence, the contract an override must honor, and the gates that still apply are in `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

Review `$ARGUMENTS` independently and without editing files, staging changes, or committing.

Read `${CLAUDE_PLUGIN_ROOT}/references/review-severity.md`, `${CLAUDE_PLUGIN_ROOT}/references/tool-strategy.md`, and `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`.

## Independent review

The required target is the exact staged patch from `git diff --cached --binary --full-index`, identified by its recorded base commit and index-tree object IDs. Delegate one isolated task to the `devflow:code-reviewer` subagent using the Agent tool. Provide:

- The absolute paths of `${CLAUDE_PLUGIN_ROOT}/references/review-playbook.md` and `${CLAUDE_PLUGIN_ROOT}/references/review-severity.md`
- The active plan, original task, selected solution, and acceptance criteria
- The patch identity and staged diff target
- The validation and verification evidence, the `test-integrity.mjs` output, and the specialist-review results, labeled as evidence to read after the reviewer forms its own findings

Do not seed it with the implementer's self-review conclusions.

If `devflow:code-reviewer` is unavailable, use Claude Code's bundled `/code-review` (`/review`) only when it can review that exact target, and disclose that the playbook and confidence scores were not applied; treat its findings as confirmed. If neither independent mechanism is available, return `阻塞`, 🔴 紅燈, and do not replace it with the implementer's own review.

Require the reviewer to:

- Follow the playbook's reading order and tracing methods, and inspect enough surrounding code, callers, and callees to prove each claim
- Prioritize correctness, realistic regression paths, and latent issues with a concrete trigger over style preferences
- Exclude unrelated pre-existing issues, issues that tooling already catches, and speculation without a concrete trigger
- Score every finding with `信心` and separate confirmed findings (80 or above) from `需確認` findings (50–79)
- For every finding with a concrete, context-supported fix, include a minimal `參考修改（尚未套用）` diff or code block in addition to the written recommendation
- Confirm that the staged patch contains only the active plan and no unrelated or later-plan changes

## Verify blocking findings

When the reviewer returns any P0/P1 finding, confirmed or 需確認, delegate one isolated task to the `devflow:finding-verifier` subagent. Provide the patch identity, the staged diff target, and for each P0/P1 finding only its `位置`, `觸發`, `問題`, and `影響`. Do not pass the reviewer's `證據`, reasoning, or score. Apply the verifier's results as described in "Verifying blocking findings" in `${CLAUDE_PLUGIN_ROOT}/references/review-severity.md`. If the verifier is unavailable, keep the findings unchanged and disclose it in `殘餘風險`. Skip this step when there is no P0/P1 finding.

## Result

Read the confidence and traffic-light rules in `${CLAUDE_PLUGIN_ROOT}/references/review-severity.md`. Return the `獨立程式碼審查` contract with exactly one signal and commit gate. Show confirmed findings, `需確認` findings, and `經驗證不成立（已移除）` titles separately. No findings is a valid 🟢 綠燈 result only when required evidence passes. Any change to the staged diff after review invalidates the signal and requires review again.
