# Review severity

Report only actionable findings introduced or exposed by the target change. Each finding must include a file and line or the narrowest possible location, a concrete trigger, impact, evidence, and a concrete remediation. The correctness reviewer finds them with `references/review-playbook.md`.

- **P0 — Critical:** Active data loss, security compromise, or system-wide outage. Block completion.
- **P1 — High:** Likely correctness, security, compatibility, or reliability failure in normal use. Block completion.
- **P2 — Medium:** Real defect or meaningful maintainability gap with limited blast radius, including a latent issue: today's callers do not trigger it, but a concrete next use will, and it fails silently or produces wrong data. Fix when safely in scope; otherwise disclose.
- **P3 — Low:** Non-blocking cleanup or clarity improvement. Do not auto-fix unless requested or obviously safe.

Judge the level by what happens if the code is left unchanged, not by how hard the fix is.

Do not report missing new unit tests: devflow adjusts existing tests only, so list uncovered behavior under residual risk. An existing test that was weakened, or that no longer matches the requirement, is a finding.

Do not report formatting taste, issues the formatter, linter, type checker, or validation commands already catch, pre-existing unrelated issues, or speculation: a claim with no concrete trigger, or one that depends on code or behavior that does not exist. A latent issue with a concrete trigger is not speculation.

Write every user-visible finding in Traditional Chinese and format it as its own subsection with these labels:

- `位置`
- `觸發`
- `問題`
- `影響`
- `今天會發生嗎`
- `證據`
- `建議`
- `信心`
- `需確認`

Specialist reviewers may keep their own labels (for example `前置條件` and `攻擊路徑`) in place of `觸發`. A finding without `信心` counts as confirmed.

When the remediation is concrete and supported by the inspected repository context, also include `參考修改（尚未套用）` with a minimal unified diff or language-specific code block. The example must be directly useful, remain inside the approved plan scope, and preserve surrounding project conventions. Do not invent code when required context is missing; state the missing verification instead. Suggested code is advisory only and must still go through `devflow:improve`, validation, staging, and a fresh review before commit.

## Confidence

Every correctness-review finding carries `信心`, 0–100:

- **90–100:** The code path was walked and the trigger is explicit; it will happen.
- **80–89:** The path holds, but whether it triggers depends on how callers use it. Most latent P2 findings land here.
- **50–79:** It may hold, but one point could not be confirmed, such as external-service behavior or runtime configuration. Name that point in `需確認`.
- **Below 50:** Do not report it.

A finding at 80 or above is **confirmed**: it counts toward the signal below. A finding at 50–79 is **需確認**: list it separately so the user sees it, but it does not drive the signal by itself, except that a P0/P1 需確認 finding still requires at least 🟡 黃燈, because a possible blocking defect must never pass silently under 🟢 綠燈.

## Verifying blocking findings

Before a P0/P1 correctness finding turns the signal red, `devflow:review` sends it to the `devflow:finding-verifier` agent, which walks the code path again without the reviewer's reasoning and returns `成立`, `不成立`, or `需確認` with its own `信心`. The verifier's result replaces the reviewer's score:

- `成立` at 80 or above: the finding stays confirmed.
- `需確認` or 50–79: the finding moves to 需確認 and the rule above applies.
- `不成立` or below 50: remove the finding, and list its title under `經驗證不成立（已移除）` so the user can see what was dropped.

If the verifier is unavailable, keep the reviewer's finding and score unchanged and disclose that P0/P1 verification did not run. P2/P3 findings are not sent to the verifier.

## Traffic-light commit signal

Map the complete review evidence to exactly one user-visible signal:

- **🔴 紅燈 — 阻擋：** Any confirmed P0/P1 finding, failed required validation, acceptance-criteria mismatch, an unsafe or unreviewable diff, or a review that could not inspect enough of the change to rule out a material defect. Never commit this patch, even if the user asks to bypass the finding; fix it and review a new patch first.
- **🟡 黃燈 — 等待使用者：** No confirmed P0/P1, but at least one confirmed P2/P3, any P0/P1 需確認 finding, a non-critical evidence gap, or disclosed residual risk deserves an explicit accept-or-fix decision. Commit only after the user explicitly accepts the exact residual risk and confirms the exact patch.
- **🟢 綠燈 — 等待使用者：** The exact staged diff was reviewed, required checks pass, no confirmed finding and no P0/P1 需確認 finding remains, and any skipped check has a sound non-material reason. P2/P3 需確認 findings may remain; show them. Stop and obtain explicit user confirmation for the exact patch before commit.

The signal is a commit gate, not decoration. No signal permits automatic commit. A later edit or staging change invalidates both the signal and any user confirmation, and requires a new review of the updated staged diff.
