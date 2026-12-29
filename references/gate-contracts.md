# Gate contracts

Use these compact contracts so a workflow can resume across turns. After plan-set approval, `devflow:develop` also keeps `.devflow/<branch>.md` so the workflow can resume in a fresh conversation; its format and rules are in `${CLAUDE_PLUGIN_ROOT}/references/workflow-state.md`. Apply `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`; the rendered contract content must use Traditional Chinese and readable Markdown layout.

## Progress contract

Emit this contract before analysis at workflow start, again after risk routing, before every user wait, at the start and end of each approved plan, and immediately before review and commit. Keep completed items compact, but never hide the current stage.

```text
工作流程進度
整體：已完成 <completed>/<total> 個階段
[x] 需求分析
[x] 方案討論
[x] 計畫組已核准
[>] 計畫 1/3 — 驗證
[ ] 計畫 2/3 — ...
[ ] 計畫 3/3 — ...
目前：...
模型：<model running the current stage>（主對話 | fork | reviewer agent）
狀態檔：[.devflow/<branch>.md](.devflow/<branch>.md) | 尚未建立
下一步：...
```

Fill `模型` for work in the main conversation with the `模型` value from the latest `模型檢查` (`scripts/session-model.mjs`, run by `devflow:develop`'s model guard), and for delegated work with the model ID that the fork or agent reported. Never fill the main conversation's model from your own belief, frontmatter, or `model-routing.md`; a model can misreport itself. Add the pinned effort only as `設定 effort：<level>`, since a model cannot observe its own effort level. Never guess a model ID; write `未回報` when a delegated result does not state one.

Use `[x]` for complete, `[>]` for active, `[ ]` for pending, `[!]` for blocked, and `[-]` for a justified skip. Do not mark a stage complete until its required evidence exists.

## Analysis contract

```text
任務分析
模型：<exact model ID from the fork's own system prompt>
目標：...
範圍：...
限制：...
風險：LOW | MEDIUM | HIGH
風險原因：...
模糊程度：無 | 可處理 | 阻塞
需要重大決策：是 | 否
必要關卡：...
``` 

## Clarification contract

Emit this contract only when no blocking clarification question remains. While waiting for answers, use a readable `待確認問題` section instead and do not label the requirements as clarified.

```text
已釐清需求
預期結果：...
非目標：...
限制：...
驗收條件：...
待確認問題：無 | ...
``` 

## Decision contract

```text
方案決策
決策主題：...
選項：A | B | C
建議：...
狀態：等待使用者 | 已選擇
已選方案：無 | ...
``` 

Only an explicit user message selects an option. A recommendation is not approval.

## Plan-set contract

```text
執行計畫組
已選方案：...
核准狀態：等待使用者 | 已核准
分支：沿用 <current branch> | 建立 <new branch>，base <ref>
計畫數量：...

計畫 1 — <name>
  目標：...
  範圍：...
  相依計畫：無 | ...
  驗收條件：...
  驗證方式：...
  Runtime 驗證：...
  Review 重點：...
  實作模型：sonnet | opus — <原因>
  測試策略：調整既有測試 | 沿用既有測試 | 無既有測試 — <原因>
  可修改的既有測試：無 | <測試檔與案例 — 原本預期 → 新預期 — 依據的需求>
  Commit 訊息：<message>

計畫 2 — <name>
  ...

跨計畫回復方式：...
```

Each plan is an ordered, independently reviewable and committable unit. Approval applies to the complete plan set, the branch action, scopes, each plan's `實作模型` tag, `測試策略`, `可修改的既有測試`, and proposed commit messages. The test fields follow `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md`; approving `可修改的既有測試` is how the user confirms each changed expectation before any test is edited. The tag selects the implementing skill as described in `${CLAUDE_PLUGIN_ROOT}/references/model-routing.md`, and the user may change it when approving. Plan-set approval never authorizes `git commit`; every plan requires a separate explicit user confirmation after its exact staged diff and review result are shown. It also does not authorize scope expansion, force-push, push, merge, deploy, or unrelated changes.

## Implement-lite contract

`devflow:implement-lite` runs in a forked subagent that cannot see the conversation. `devflow:develop` passes it the complete approved plan entry with every field above, the selected solution, the plan-set approval status, the branch and starting `HEAD`, the completed plans with their commit hashes, and any pre-existing changes it must preserve. It also passes the decision rationale under a `決策理由` heading:

- Why the selected option was chosen, and which options were rejected and why, from `devflow:tradeoff`
- Constraints and user answers from `devflow:analyze` and `devflow:grill` that the plan depends on
- When no tradeoff ran, say so and give the analysis constraints instead

Its final message is this contract and nothing else:

```text
Implement-lite 結果
計畫：<number and name>
模型：<exact model ID from the fork's own system prompt>
狀態：完成 | 需升級 | 需重新決策 | 測試疑義 | 改走 implement | 阻塞
已修改檔案：<paths, or 無>
摘要：<what was implemented, or why it stopped>
原因與證據：<for any status other than 完成: what was found, with file paths>
未完成：<remaining work in this plan, or 無>
```

The caller acts on it in the main conversation:

- `完成`: continue with the snapshot step when a listed test needs it, then `devflow:validate`.
- `需升級`: continue the same plan with `devflow:implement`, telling it which edits already exist. The scope is unchanged, so no new approval is needed.
- `需重新決策`: return to `devflow:tradeoff`.
- `測試疑義`: a test contradicts the requirement, or needs adjusting but is not listed. The implementer changed no test. Ask the user, as `${CLAUDE_PLUGIN_ROOT}/references/testing-integrity.md` describes.
- `改走 implement`: invoke `devflow:implement` for the plan and say the `sonnet` tag was not applied.
- `阻塞`: supply what is missing and invoke it again, or ask the user when only the user can resolve it.

## Write-tests contract

`devflow:write-tests` runs in a forked subagent on Sonnet that cannot see the conversation, edits test files only, and adds no new unit tests. It runs only when `可修改的既有測試` is not `無`, or to adjust or restore an existing test in a correction cycle. `devflow:develop` passes it the complete approved plan entry, including `驗收條件` and `可修改的既有測試`, the selected solution, the `決策理由`, the branch and starting `HEAD`, and the completed plans. In a correction cycle it also passes the finding or user decision that requires the test change.

Its final message is this contract and nothing else:

```text
Write-tests 結果
計畫：<number and name>
模型：<exact model ID from the fork's own system prompt>
狀態：完成 | 需重新決策 | 阻塞
測試檔：<paths changed, one per line, or 無>
執行結果：<command; each test — 預期失敗（尚未實作）| 已通過（說明原因）| 其他失敗（已修正 / 原因）>
修改的既有測試：<test — 原本預期 → 新預期 — 依據, or 無>
待確認：<for 需重新決策: the exact question about the requirement; otherwise 無>
```

The caller acts on it in the main conversation:

- `完成`: run `test-lock.mjs lock` with the listed tests, and continue with the implementing skill. A changed expectation reported `已通過` before implementation may not check the new requirement: show it to the user first.
- `需重新決策`: show the question to the user. The answer changes the approved plan, so update `驗收條件` or `可修改的既有測試` with the user's explicit approval, then run `devflow:write-tests` again.
- `阻塞`: supply what is missing and invoke it again, or ask the user when only the user can resolve it.

## Validate contract

`devflow:validate` runs in a forked subagent on Sonnet that cannot see the conversation and never edits code. `devflow:develop` and `devflow:improve` pass it:

- The active plan's number, name, `範圍`, `驗收條件`, and `驗證方式`
- The risk level and its reason from `devflow:analyze`
- The files the plan changed, and the starting `HEAD` of the plan
- Pre-existing changes it must leave alone, and failures already known before the plan started
- For a rerun after a fix: the previous `驗證結果` and what was changed since

Its final message is this contract and nothing else:

```text
驗證結果
計畫：...
模型：<exact model ID from the fork's own system prompt>
已執行指令：...
通過：...
失敗：<command — 本次改動造成 | 原本已存在 | 環境限制 | Flaky | 無法判定 — key output line>
修正建議：<for each introduced failure: file, failing assertion or message, likely cause; or 無>
未執行：...
狀態：通過 | 失敗 | 部分完成 | 阻塞
```

The caller acts on it in the main conversation:

- `通過`: continue.
- `失敗` with failures introduced by the change: fix them within the active plan's scope, then invoke `devflow:validate` again with the previous result. A fix that needs a design decision or scope outside the plan goes back to `devflow:tradeoff`.
- `失敗` with only pre-existing, environmental, or flaky failures, or `部分完成`: show them to the user and record them; they do not block the plan unless its `驗收條件` depend on them.
- `阻塞`: supply what is missing and invoke it again, or ask the user when only the user can resolve it.

## Verify contract

`devflow:verify` runs in a forked subagent on Sonnet that cannot see the conversation, cannot ask the user, and never edits code. `devflow:develop` and `devflow:improve` pass it:

- The active plan's number, name, `範圍`, `驗收條件`, and `Runtime 驗證`
- The changed behavior and the files the plan changed
- How to run the system, when the conversation established it beyond the project's own instructions
- Any external action the user explicitly authorized for this verification, quoted; otherwise `無`
- For a rerun after a fix: the previous `Runtime 驗證結果` and what was changed since

Its final message is this contract and nothing else:

```text
Runtime 驗證結果
計畫：...
模型：<exact model ID from the fork's own system prompt>
情境：<scenario — 預期 — 實際 — 證據 — 通過 | 失敗 | 部分完成 | 已跳過（附原因）>
假設：<acceptance criteria the fork derived itself, or 無>
修正建議：<for each failed scenario: likely cause and where; or 無>
需要使用者：<authorization or input only the user can give, or 無>
殘留：<processes or data it could not clean up, with command, PID, and port; or 無>
狀態：通過 | 失敗 | 部分完成 | 已跳過（附原因） | 阻塞
```

The caller acts on it in the main conversation the same way as on `驗證結果`. It accepts `通過` only when every scenario has concrete evidence, asks the user for anything under `需要使用者` and reruns the affected scenarios after an explicit yes, and stops anything under `殘留` before continuing.

## Review contract

```text
獨立程式碼審查
計畫：...
審查模型：<model ID each reviewer agent reported, or 未回報>
已審查 diff：git diff --cached --binary --full-index
Patch 身分：base <commit OID>; tree <index-tree OID>
Diff 摘要：...
發現事項：P0 ... | P1 ... | P2 ... | P3 ... | 無（只列信心 80 以上的確認發現）
需確認：<信心 50～79 的發現，標明級別與待確認點> | 無
P0/P1 驗證：成立 <n>／不成立 <n>／需確認 <n> | 不需要 | 驗證者無法使用
經驗證不成立（已移除）：<標題> | 無
殘餘風險：...
狀態：通過 | 需要修改 | 阻塞
燈號：🟢 綠燈 | 🟡 黃燈 | 🔴 紅燈
Commit 關卡：等待人工確認 | 阻擋
```

## Commit confirmation contract

Emit this contract after a 🟢 綠燈 or 🟡 黃燈 review and stop. Never run `git commit` in the same turn that first presents the review result.

```text
Commit 確認
計畫：<number>/<total> — <name>
Review 燈號：🟢 綠燈 | 🟡 黃燈
Patch 身分：base <commit OID>; tree <index-tree OID>
Commit 訊息：<message>
殘餘風險：無 | ...
確認狀態：等待使用者
綠燈可回覆：確認 commit | 取消
黃燈可回覆：接受風險並確認 commit | 修正 finding | 取消
```

## Plan checkpoint contract

```text
計畫檢查點
計畫：<number>/<total> — <name>
實作：完成 | 未完成
驗證：通過 | 失敗 | 部分完成
Runtime 驗證：通過 | 失敗 | 部分完成 | 已跳過（附原因）
Review 燈號：🟢 綠燈 | 🟡 黃燈 | 🔴 紅燈
風險接受：不適用 | 已接受 — <使用者決策證據>
Commit 確認：已確認 — <使用者決策證據>
Patch 身分：...
已審查檔案：...
Commit：<hash and subject>
剩餘計畫：...
下一步：...
```

## Final contract

```text
完成
已實作：...
驗證：...
Runtime 驗證：...
Review：...
各計畫 Commit：...
已跳過關卡與原因：...
殘餘風險：...
```
