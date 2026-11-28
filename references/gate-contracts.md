# Gate contracts

Use these compact contracts so a workflow can resume across turns without writing state files. Apply `${CLAUDE_PLUGIN_ROOT}/references/response-style.md`; the rendered contract content must use Traditional Chinese and readable Markdown layout.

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
下一步：...
```

Fill `模型` for work in the main conversation with the `模型` value from the latest `模型檢查` (`scripts/session-model.mjs`, run by `devflow:develop`'s model guard), and for delegated work with the model ID that the fork or agent reported. Never fill the main conversation's model from your own belief, frontmatter, or `model-routing.md`; a model can misreport itself. Add the pinned effort only as `設定 effort：<level>`, since a model cannot observe its own effort level. Never guess a model ID; write `未回報` when a delegated result does not state one.

Use `[x]` for complete, `[>]` for active, `[ ]` for pending, `[!]` for blocked, and `[-]` for a justified skip. Do not mark a stage complete until its required evidence exists.

## Analysis contract

```text
任務分析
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
  Commit 訊息：<message>

計畫 2 — <name>
  ...

跨計畫回復方式：...
```

Each plan is an ordered, independently reviewable and committable unit. Approval applies to the complete plan set, the branch action, scopes, each plan's `實作模型` tag, and proposed commit messages. The tag selects the implementing skill as described in `${CLAUDE_PLUGIN_ROOT}/references/model-routing.md`, and the user may change it when approving. Plan-set approval never authorizes `git commit`; every plan requires a separate explicit user confirmation after its exact staged diff and review result are shown. It also does not authorize scope expansion, force-push, push, merge, deploy, or unrelated changes.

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
狀態：完成 | 需升級 | 需重新決策 | 改走 implement | 阻塞
已修改檔案：<paths, or 無>
摘要：<what was implemented, or why it stopped>
原因與證據：<for any status other than 完成: what was found, with file paths>
未完成：<remaining work in this plan, or 無>
```

## Validation contract

```text
驗證結果
計畫：...
已執行指令：...
通過：...
失敗：...
未執行：...
狀態：通過 | 失敗 | 部分完成
``` 

## Review contract

```text
獨立程式碼審查
計畫：...
審查模型：<model ID each reviewer agent reported, or 未回報>
已審查 diff：git diff --cached --binary --full-index
Patch 身分：base <commit OID>; tree <index-tree OID>
Diff 摘要：...
發現事項：P0 ... | P1 ... | P2 ... | P3 ... | 無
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
