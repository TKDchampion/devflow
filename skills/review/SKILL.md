---
name: review
description: Independently review the exact staged diff for one approved execution plan, report correctness, regression, and latent findings with confidence scores, verify blocking findings, and assign a red/yellow/green commit signal. Use after validation and before every plan commit.
argument-hint: <plan, acceptance criteria, git diff --cached target, and validation evidence>
---

# Review

## External override

If `devflow-review` (or `<plugin>:devflow-review`) is available, invoke it with the same arguments and follow it instead of this file, unless it sent you here. Rules: `${CLAUDE_PLUGIN_ROOT}/references/skill-overrides.md`.

**Goal**: get an independent verdict on the exact staged patch in `$ARGUMENTS` and turn it into one commit signal. Read `review-severity.md`, `gate-contracts.md`, and `response-style.md` in `${CLAUDE_PLUGIN_ROOT}/references/` first.

## Boundaries

- The target is `git diff --cached --binary --full-index`, identified by its base commit and index tree. Any later change to it voids the signal.
- Do not edit, stage, or commit.
- The implementer's own review never replaces an independent one, and its conclusions never go to the reviewer.

## Delegate the review

Give one isolated task to the `devflow:code-reviewer` agent with:

- The absolute paths of `review-playbook.md` and `review-severity.md` in `${CLAUDE_PLUGIN_ROOT}/references/`
- The active plan, original task, selected solution, and acceptance criteria
- The patch identity and staged diff target
- The validation, verification, `test-integrity.mjs`, and specialist results, labeled as evidence to read after it forms its own findings

If the agent is unavailable, use the bundled `/code-review` (`/review`) only when it can review this exact target. Treat its findings as confirmed, and disclose that the playbook and confidence scores were not applied. If neither is available, return `阻塞` and 🔴 紅燈.

## Verify blocking findings

For any P0/P1 finding, confirmed or 需確認, give one isolated task to the `devflow:finding-verifier` agent with the patch identity, the diff target, and only each finding's `位置`, `觸發`, `問題`, and `影響`; never the reviewer's evidence, reasoning, or score. Apply its result by "Verifying blocking findings" in `review-severity.md`. If it is unavailable, keep the findings unchanged and disclose it in `殘餘風險`.

## Result

Return the `獨立程式碼審查` contract with exactly one signal, listing confirmed findings, `需確認` findings, and `經驗證不成立（已移除）` titles separately. No findings is 🟢 綠燈 only when the required evidence passes.
