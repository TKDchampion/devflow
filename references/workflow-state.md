# Workflow state file

After the plan set is approved, `devflow:develop` keeps the whole workflow in one Markdown file per branch, so the user can clear the conversation between plans and resume in a fresh, small context. A long workflow costs most in the main conversation: every step rereads the whole context, and a pause longer than the prompt-cache lifetime (about an hour) rewrites all of it. Clearing at a safe point keeps each plan's context small.

The file is a record and a resume point. It never replaces a user decision: plan-set approval is recorded once, and every commit still needs its own explicit confirmation in the conversation where it happens.

## Location

- Path: `.devflow/<branch>.md` at the repository root, with every `/` in the branch name replaced by `-`, for example `.devflow/feature-MOP-30253.md`.
- When creating it, make sure the line `.devflow/` is in the file that `git rev-parse --git-path info/exclude` prints, and add it if it is missing. Never add it to a tracked `.gitignore`. The state file must never be staged or committed; `devflow:checkpoint` stages explicit paths only.
- Whenever a progress update or result mentions the file, link it as `[.devflow/<branch>.md](.devflow/<branch>.md)` so the user can open it with one click.

## When to write it

`devflow:develop` writes the file in the main conversation at four points. Do not write it at other times.

1. **Plan set approved and branch ready** (after `devflow:branch apply`): create it with every section below.
2. **Commit gate reached** (`devflow:checkpoint` shows 🟢 綠燈 or 🟡 黃燈 and is about to stop): record the plan's validation, runtime verification, and review results, set its status to `等待 commit 確認`, and fill `待處理關卡`.
3. **Plan committed** (after the identity check passes): record the commit and the user's confirmation, set the status to `已 commit`, and empty `待處理關卡`.
4. **Workflow finished** (`devflow:finish` returns `完成`): set `狀態：完成`.

Also update `進度總覽` and `最後更新` on every write. If the plan set is revised and re-approved, replace `執行計畫組` and `決策理由` and keep the history of committed plans.

## Format

Write the file in Traditional Chinese, with these sections in this order:

```markdown
# devflow 工作狀態：<task title>

> 由 devflow 自動維護；不會被 commit（已加入 .git/info/exclude）。

## 基本資訊
- 任務：<request summary, ticket key or link>
- 分支：<branch>，起點 <commit OID>
- 風險：<LOW | MEDIUM | HIGH> — <reason>
- 必要關卡：<gates from 任務分析>
- 開始前的 Git 狀態：<pre-existing staged and unstaged changes, or 乾淨>
- 狀態：進行中 | 完成
- 最後更新：<ISO 8601 time>

## 進度總覽
| # | 計畫 | 實作模型 | 狀態 | 燈號 | Commit |
|---|---|---|---|---|---|
| 1 | <name> | sonnet | 已 commit | 🟢 | <short hash> |
| 2 | <name> | opus | 等待 commit 確認 | 🟡 | — |
| 3 | <name> | sonnet | 未開始 | — | — |

## 待處理關卡
無 | 計畫 <n> 等待 commit 確認
- Patch 身分：base <commit OID>; tree <index-tree OID>
- 燈號：🟢 綠燈 | 🟡 黃燈
- Commit 訊息：<message>
- 殘餘風險：<list, or 無>

## 決策理由
<the full 決策理由 that devflow:implement-lite receives: the selected option and why, rejected options and why, and the constraints and user answers from analyze and grill>

## 執行計畫組（已核准 <date>）
<the complete approved 執行計畫組 contract, verbatim, including any 實作模型 tag the user changed when approving>

## 執行紀錄
### 計畫 1 — <name>
- 實作：<devflow:implement | devflow:implement-lite>（<model>）
- 驗證：<狀態 and the commands that ran>
- Runtime 驗證：<狀態, or 已跳過 with the reason>
- Review：<signal>；確認的發現 <summary or 無>；需確認 <summary or 無>
- 已接受的風險：<for 🟡 黃燈, the exact risks the user accepted, or 無>
- Commit：<hash> <subject>；使用者確認：「<the user's reply>」
```

Plan statuses are `未開始`, `進行中`, `等待 commit 確認`, `已 commit`, and `阻塞`.

## Safe points to clear the conversation

At each of these points, after writing the file, add one line to the progress update suggesting the user may type `/clear` and then `/devflow:develop resume` to continue in a fresh conversation. It is a suggestion; never require it, and keep going in the same conversation if the user continues here.

- After the state file is created (plan set approved, branch ready)
- After each plan commit, before the next plan starts
- At a commit gate, when the user may not answer soon

Do not suggest clearing before the plan set is approved: the decisions are not in the file yet.

## Resume

`/devflow:develop resume` continues from the file in a fresh conversation:

1. Run the model guard first, as on every workflow turn.
2. Read `.devflow/<current branch>.md`. If it does not exist, list the files in `.devflow/` and ask the user which workflow to resume; change nothing. If its `狀態` is `完成`, say so and stop.
3. Check the file against Git before trusting it:
   - The branch is the recorded branch, and every recorded commit is in `git log` in plan order, starting from the recorded starting commit.
   - `HEAD` is the last recorded commit, or the recorded starting commit when no plan is committed yet.
   - `git status` shows only the recorded pre-existing changes, plus changes that belong to the active plan.
   If anything else differs, such as an unrecorded commit or changes outside the active plan's scope, stop with `[!] 阻塞`, show the difference, and ask the user how to continue.
   - `node ${CLAUDE_PLUGIN_ROOT}/scripts/test-lock.mjs status`: a lock must exist only for the active plan while it is being implemented. Remove a lock left from a committed plan with `unlock`. If the lock belongs to the active plan, run `verify` first; if it exits 1, a test changed after the lock, so stop and ask the user before continuing. If the active plan has uncommitted changes and no lock, run `test-integrity.mjs` (without `--lock`) on those changes before continuing, then `lock` again.
4. Show `工作流程進度` built from `進度總覽`, the file link, and the active plan's complete entry from `執行計畫組`.
5. Continue from the recorded point:
   - **A pending commit gate**: rerun `git rev-parse HEAD` and `git write-tree`. If both match the recorded patch identity, show the `Commit 確認` contract again from `待處理關卡`, with the review summary from `執行紀錄`, and stop for the user's explicit confirmation in this conversation. If either differs, the pending review is invalid: run `devflow:checkpoint` again for that plan.
   - **The next plan has not started and the working tree is clean**: start it with "Each plan" in `devflow:develop`.
   - **The active plan has uncommitted changes but no pending gate**: make sure the test lock is on ("Test lock" in `devflow:develop`), then continue it with its implementing skill, listing the existing edits as already made (as after `需升級`), then validate.

The approval recorded in `執行計畫組` stays valid after resume. Every other decision, including each commit confirmation, risk acceptance, and authorization for runtime verification, must come from the user in the current conversation.

## Status

`/devflow:develop status` only reads: it shows `進度總覽`, `待處理關卡`, the complete `執行計畫組`, and the file link, then stops. It runs no model guard, changes nothing, and does not continue the workflow.
