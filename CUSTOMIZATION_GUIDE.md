# Devflow 結構與手動維護指南

這份文件說明 `devflow` Plugin 內每個資料夾與檔案的職責，以及日後手動修改時需要同步調整的位置。

`README.md` 偏向安裝與日常使用；本文件則偏向結構、行為與維護。

## 目錄

- [整體架構](#整體架構)
- [根目錄檔案](#根目錄檔案)
- [Plugin manifest](#plugin-manifest)
- [主對話、Fork 與 Agent 怎麼選](#主對話fork-與-agent-怎麼選)
- [Skills：工作流關卡](#skills工作流關卡)
- [Agents：獨立審查者](#agents獨立審查者)
- [References：共用政策與格式](#references共用政策與格式)
- [Hooks：自動事件](#hooks自動事件)
- [Scripts：自動格式化程式](#scripts自動格式化程式)
- [跨檔案修改對照表](#跨檔案修改對照表)
- [撰寫原則：目標與邊界](#撰寫原則目標與邊界)
- [建議的手動修改流程](#建議的手動修改流程)
- [驗證方式](#驗證方式)

## 整體架構

```text
devflow/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   ├── develop/SKILL.md
│   ├── analyze/SKILL.md
│   ├── grill/SKILL.md
│   ├── architecture/SKILL.md
│   ├── tradeoff/SKILL.md
│   ├── plan/SKILL.md
│   ├── implement/SKILL.md
│   ├── implement-lite/SKILL.md
│   ├── validate/SKILL.md
│   ├── verify/SKILL.md
│   ├── review/SKILL.md
│   ├── checkpoint/SKILL.md
│   ├── security-review/SKILL.md
│   ├── performance-review/SKILL.md
│   ├── test-review/SKILL.md
│   ├── write-tests/SKILL.md
│   ├── improve/SKILL.md
│   ├── finish/SKILL.md
│   ├── branch/SKILL.md
│   ├── commit/SKILL.md
│   ├── review-routing/SKILL.md
│   └── overrides/SKILL.md
├── agents/
│   ├── code-reviewer.md
│   ├── finding-verifier.md
│   ├── security-reviewer.md
│   ├── performance-reviewer.md
│   └── test-reviewer.md
├── references/
│   ├── risk-model.md
│   ├── gate-contracts.md
│   ├── model-routing.md
│   ├── review-severity.md
│   ├── review-playbook.md
│   ├── response-style.md
│   ├── skill-overrides.md
│   ├── testing-integrity.md
│   ├── tool-strategy.md
│   └── workflow-state.md
├── examples/
│   └── skill-overrides/
├── hooks/
│   └── hooks.json
├── scripts/
│   ├── format-after-edit.mjs
│   ├── list-overrides.mjs
│   ├── session-model.mjs
│   ├── test-files.mjs
│   ├── test-guard.mjs
│   ├── test-integrity.mjs
│   └── test-lock.mjs
├── README.md
└── CUSTOMIZATION_GUIDE.md
```

各層的關係如下：

```text
plugin.json
    │
    └── 定義 Plugin 名稱與版本
            │
            ▼
    /devflow:develop
            │
            ├── 呼叫各個 skills/<gate>/SKILL.md
            │       │
            │       ├── 讀取 references/ 共用規則
            │       └── 必要時委派 agents/ 獨立審查
            │
            └── 完成整套風險導向工作流

Edit / Write
    │
    └── hooks/hooks.json
            │
            └── scripts/format-after-edit.mjs
                    └── 使用專案既有 formatter 格式化檔案
```

完整主流程：

```text
User Request
    ↓
Analyze
    ↓
LOW / MEDIUM / HIGH
    ↓
Grill（HIGH 且有重大模糊時）
    ↓
Architecture（HIGH）
    ↓
Tradeoff（存在重要方案選擇時）
    ↓
USER DECISION
    ↓
Execution Plan Set（非平凡任務切成多段）
    ↓
PLAN-SET APPROVAL
    ↓
Branch（devflow:branch；預設留在目前分支）
    ↓
[單一 Plan: Implement → Validate → Verify → Stage Diff
 → Independent + Specialist Review → 🟢/🟡/🔴 Gate
 → 🔴 修正後重審；🟢/🟡 User Commit Confirmation → Commit]
    ↺ 依序執行下一個 Plan
    ↓
Finish
```

## 根目錄檔案

### `README.md`

[開啟 README](README.md)

這是給使用者看的安裝與日常操作手冊，內容包括：

- 如何透過 `--plugin-dir` 載入 Plugin。
- 如何透過本機 marketplace 持久安裝 Plugin。
- 如何執行 `/devflow:develop`。
- LOW、MEDIUM、HIGH 路徑。
- 可見進度、plan-set approval、紅黃綠 review 與 commit gate。
- 全部使用者可見回覆的繁體中文語言與 Markdown 排版規則。
- Review finding 的文字建議與可選 code／diff 參考修改。
- Skills、Agents、Hook 的用途。
- 使用範例與疑難排解。

修改工作流不應只修改 README。README 描述的是行為；真正控制行為的是 `skills/`、`references/`、`agents/` 與 `hooks/`。

需要更新 README 的情況：

- Plugin 名稱或載入方式改變。
- 新增、刪除或改名 Skill／Agent。
- 主流程、風險路徑或使用方式改變。
- Hook 支援的 formatter 改變。

### `CUSTOMIZATION_GUIDE.md`

本文件是給維護者看的結構與修改指南，不參與 Claude 的工作流執行。

### `devflow.zip`

ZIP 位於 Plugin 資料夾外，是可載入或分享的交付版本。它不是原始碼來源。

正確更新方式：

1. 修改 `devflow/` 內的來源檔案。
2. 執行驗證。
3. 重新建立 `devflow.zip`。

不要只修改 ZIP 內的內容，否則資料夾版本與壓縮版本會不一致。

## Plugin manifest

### `.claude-plugin/plugin.json`

[開啟 plugin.json](.claude-plugin/plugin.json)

這是 Claude Code 辨識 Plugin 的 manifest。

```json
{
  "name": "devflow",
  "description": "...",
  "version": "1.2.0",
  "author": {
    "name": "Project Maintainers"
  }
}
```

欄位用途：

- `name`：Plugin namespace。`devflow` 會產生 `/devflow:develop` 等指令。
- `description`：整個 Plugin 的摘要。
- `version`：Plugin 版本。
- `author`：維護者資訊。

修改 `name` 時必須同步：

- 所有 `SKILL.md` 內的 `devflow:*` 引用。
- `references/tool-strategy.md` 的 fallback 名稱。
- README 和本文件中的指令。
- Plugin 資料夾名稱與 ZIP 名稱，建議保持一致。

版本建議：

- 只修正文案或小問題：增加 patch，例如 `1.1.0` → `1.1.1`。
- 新增向後相容功能：增加 minor，例如 `1.1.0` → `1.2.0`。
- 更改 namespace 或移除既有能力：增加 major，例如 `1.1.0` → `2.0.0`。

## 主對話、Fork 與 Agent 怎麼選

Fork（`context: fork` 的 Skill）和 Agent（`agents/*.md`）都會開一個看不到主對話的 context，最後只交回一則結果，所以都能讓主對話保持精簡。成本也差不多：兩者都從空的 context 開始，要重新讀需要的檔案。差別在誰呼叫、怎麼限制、能不能被覆蓋。

| | Fork（`context: fork` 的 Skill） | Agent（`agents/*.md`） |
|---|---|---|
| 指令從哪來 | SKILL.md 寫死的步驟，加上 `$ARGUMENTS` | agent 的固定角色設定，加上呼叫端當下寫的任務 prompt |
| 誰能呼叫 | 使用者可以直接輸入 `/devflow:<name>`，Claude 也能呼叫 | 由 Claude 用 Agent tool 派出；使用者不能直接用指令呼叫 |
| 工具限制 | `allowed-tools` 主要是免詢問的授權，不保證擋住其他工具 | `tools`、`disallowedTools` 是硬限制 |
| 回合上限 | 沒有 | `maxTurns` |
| 外部覆蓋 | 可以用 `devflow-<name>` 覆蓋 | 不適用覆蓋機制 |
| 同時跑好幾個 | 比較不自然 | 一次可以派好幾個，各自帶不同 prompt |
| 跟使用者互動 | 不行 | 不行 |

### 判斷順序

新增或調整一個步驟時，依序問：

1. **需要跟使用者來回、等使用者決定嗎？** 留在主對話。Fork 和 Agent 都不能問使用者。
2. **它是流程中的一個步驟嗎？** 有固定的輸入輸出 contract、使用者可能會單獨用指令呼叫、組織可能想覆蓋它，就用 Fork。
3. **它是獨立檢查者嗎？** 必須保證不能改檔案、不能沿用實作者的想法，或要跟其他檢查者同時跑，就用 Agent。通常外面再包一個主對話的 Skill 負責流程，例如 `devflow:review` 決定派誰、傳什麼、怎麼判斷燈號，實際審查交給 `code-reviewer` agent。這樣流程規則可以被覆蓋，檢查者本身又有硬性的唯讀限制。

### 目前的分配

| 執行位置 | 步驟 | 原因 |
|---|---|---|
| 主對話 | `develop`、`grill`、`tradeoff`、`plan`、`implement`、`improve`、`checkpoint`、`review-routing`、`finish`、`overrides`，以及 `review`、`security-review`、`performance-review`、`test-review` 這幾個派 agent 的 Skill | 要問使用者、等使用者決定或確認，或需要整段流程的脈絡 |
| Fork | `analyze`、`architecture`（Opus）；`write-tests`、`implement-lite`、`validate`、`verify`（Sonnet）；`branch`、`commit`（Haiku） | 固定 contract 的流程步驟，可以單獨呼叫、可以被覆蓋；大量讀檔或指令輸出留在 fork 裡 |
| Agent | `code-reviewer`、`finding-verifier`、`security-reviewer`、`performance-reviewer`、`test-reviewer` | commit 前的獨立檢查，必須硬性唯讀，可能同時跑好幾個 |

### 注意事項

- **不要在 Fork 裡再派 Agent。** 那會變成兩層 subagent：多一次重讀與轉述，還可能碰到巢狀深度上限。`architecture` 因此在 fork 裡自己做分析，不再委派 agent。
- **Fork 看不到主對話。** 呼叫端要把需要的內容都放進參數，格式寫在 `references/gate-contracts.md`。Fork 需要使用者回答的問題要放進回報，由主對話代問。
- **改變步驟的執行位置時**（主對話、Fork、Agent 之間移動），要同步更新 `references/model-routing.md`、`references/skill-overrides.md`（覆蓋在哪裡跑）、兩份 README 的模型表，以及本文件的「模型配置」與這一節的分配表。

## Skills：工作流關卡

每個 Skill 位於：

```text
skills/<skill-name>/SKILL.md
```

Plugin namespace 與 Skill 名稱組合成指令：

```text
Plugin name: devflow
Skill name: develop
Command: /devflow:develop
```

### SKILL.md frontmatter

典型 frontmatter：

```yaml
---
name: analyze
description: ...
argument-hint: <task or changed requirement>
allowed-tools: Read, Grep, Glob
---
```

欄位用途：

- `name`：Skill 名稱，應與資料夾名稱一致。
- `description`：說明能力與使用時機，是 Claude 判斷何時使用 Skill 的重要依據。
- `argument-hint`：顯示給使用者看的參數提示。
- `allowed-tools`：預先核准 Skill 可直接使用、不必逐次詢問的工具；它不會限制其他工具是否存在。唯讀 Gate 通常只預先核准 `Read`、`Grep`、`Glob`，並在 Skill 指示中禁止修改。
- `disable-model-invocation`：設為 `true` 時，要求使用者明確呼叫，而不是由模型自行觸發。
- `model`：這個 Skill 使用的模型（`fable`、`opus`、`sonnet`、`haiku` 或完整 model ID）。只有使用者自己輸入 `/name` 時才會生效，並維持到當前回合結束；由 Claude 或其他 Skill（例如 `develop`）呼叫時，沿用 session 模型。搭配 `context: fork` 時，它是 fork 出來的 subagent 的模型，不論誰呼叫都會生效。
- `effort`：這個 Skill 執行時的 effort（`low`、`medium`、`high`、`xhigh`、`max`）。不論誰呼叫都會套用，維持到當前回合結束。未設定時沿用 session 的 effort；環境變數 `CLAUDE_CODE_EFFORT_LEVEL` 會覆蓋這個設定。
- `context`：設為 `fork` 時，Skill 在獨立的 subagent 裡執行。它看不到主對話，只拿到 Skill 內容與參數，最後一則訊息就是交回呼叫端的結果，也不能詢問使用者。目前 `analyze`、`architecture`、`write-tests`、`implement-lite`、`validate`、`verify`、`branch`、`commit` 使用。
- `background`：搭配 `context: fork` 使用。設為 `false` 時，呼叫端會等 fork 完成再繼續；預設 `true` 會在背景執行。

### 模型配置

各階段的模型與 effort 寫在 frontmatter，規則集中在 [`references/model-routing.md`](references/model-routing.md)：

| 階段 | 檔案 | 模型 | Effort |
|---|---|---|---|
| 決策 | `grill`、`tradeoff`、`plan` | `opus` | `xhigh` |
| 分析 fork | `analyze`、`architecture`（`context: fork`） | `opus` | `high` |
| 困難 plan 的實作與修正 | `implement`、`improve` | `opus` | 未設定 |
| 預設的 plan 實作 | `implement-lite`（`context: fork`） | `sonnet` | 未設定 |
| 調整列出的既有測試 | `write-tests`（`context: fork`） | `sonnet` | 未設定 |
| 自動化檢查與 runtime 驗證 | `validate`、`verify`（`context: fork`） | `sonnet` | 未設定 |
| 分支與 commit | `branch`、`commit`（`context: fork`） | `haiku` | 未設定 |
| 審查 | `code-reviewer`、`finding-verifier`、`security-reviewer`、`performance-reviewer`、`test-reviewer` agents | `opus` | 未設定 |
| 其餘 | `develop`、`checkpoint`、`finish`、`review-routing`、`overrides` 與 review 類 Skill | 未設定 | 未設定 |

決策階段原本使用 `fable`。改用 `opus` 搭配 `xhigh` 後，每個 token 的價格約為原本的一半。決策階段都停在使用者關卡（提問、選擇或核准計畫組），所以 `xhigh` 不會延續到實作。`analyze`、`architecture` 用 `high`：它們是以讀程式碼為主的 fork，用 `xhigh` 時會追查遠超過結果需要的檔案（實測一個 `architecture` fork 用了 116 次呼叫，約佔整個流程一半的成本）；吃它們結果的 `tradeoff`、`plan` 仍維持 `xhigh`。

維護時要注意的行為：

- **主對話的 Skill 跑在 session 模型上**：Skill 的 `model` 只在使用者自己輸入 `/name` 時生效，`develop` 呼叫各階段時不會切換模型，所以要用 Opus 開 session。`checkpoint`、`finish` 與檢查失敗後的修正也在主對話裡，同樣跑在 session 模型上。`develop` 的 Model guard 每一回合開始時會用 `scripts/session-model.mjs` 從 session transcript 讀出實際回覆的模型，不是 Opus、Fable 或 Mythos 就停下來，請使用者切換；讀不到時要使用者從模型選單確認。
- **`analyze`、`architecture` 在 Opus fork 裡執行**：它們要讀大量程式碼，放在 fork 裡，讀過的內容不會留在主對話、被後面每一步重送。fork 看不到主對話，所以 `develop` 要把需求原文、票的內容、使用者說過的限制與回答都放進參數。`architecture` 自己做唯讀架構分析，不再委派 agent。
- **`branch`、`commit` 在 Haiku fork 裡執行**：它們是機械性工作；覆蓋它們的 `devflow-branch`、`devflow-commit` 也在同一個 fork 裡跑，內容不會塞進主對話。fork 不能問使用者，需要使用者回答的問題會放進回報，由主對話代問。單獨使用 `/devflow:branch`、`/devflow:commit` 時改成兩段：先提案，使用者再輸入提案給的 `apply` 指令確認。
- **主對話要保持精簡**：主對話跑在 Opus，每一步都重讀整段 context，是成本最大的部分。計畫組核准後與每個計畫 commit 後，`develop` 會提示可以 `/clear` 再用 `/devflow:develop resume` 從狀態檔接續，見 `references/workflow-state.md`。
- **`implement-lite` 在 fork 裡執行**：`context: fork` 讓它的 `model: sonnet` 確實生效。fork 看不到主對話，所以 `develop` 要把完整的計畫內容放進參數；fork 只交回 `Implement-lite 結果`（格式在 `gate-contracts.md`），`develop` 再依其中的狀態繼續。fork 沒有設定 effort 時，使用 Sonnet 的預設值。
- **`validate`、`verify` 也在 fork 裡執行，而且不修改程式碼**：它們跑在 Sonnet 上，只回報 `驗證結果`、`Runtime 驗證結果`。失敗時由 `develop`（或 `improve`）在主對話修正，再重新呼叫。參數與回報格式在 `gate-contracts.md` 的 `Validate contract`、`Verify contract`。這樣做主要是讓測試 log 和瀏覽器操作留在 fork 裡，主對話之後每一步不必重送這些內容。
- **其餘主對話 Skill 刻意不設定 `model` 和 `effort`**：`develop` 呼叫時 `model` 不會生效，而使用者直接輸入 `/devflow:checkpoint` 這類關卡時反而會生效，繞過 `develop` 的 Model guard。`effort` 會維持到回合結束，`develop` 常在同一回合跑完實作、檢查和 checkpoint，在某一步調低 effort 會影響後面的 review 與 commit 關卡。
- **每個 plan 的實作模型由 `plan` 決定**：`執行計畫組` 的 `實作模型` 欄位是 `sonnet` 或 `opus`，`develop` 依此呼叫 `implement-lite` 或 `implement`。使用者核准時可以改。
- **只會升級不會降級**：`implement-lite` 發現 plan 比標記的困難時會停下，改由 `implement` 接手；🔴 紅燈後的修正一律走 `opus`。
- **外部覆蓋優先於標記**：只有 `devflow-implement`、沒有 `devflow-implement-lite` 時，所有 plan 都走 `implement`。見「Skill 退讓原則與外部覆蓋」。
- **fork 有重讀成本**：prompt cache 依模型與 context 分開。`implement-lite` 的 fork 從空的 context 開始，要重新讀它需要的檔案，這是用較便宜的模型實作的代價之一；plan 越大，fork 相對主對話越省，因為主對話每一步都要重送整段長 context。Reviewer agents 也有各自獨立的 context。
- **指定的模型可能被略過**：組織的 `availableModels` 不包含該模型，或 auto mode 不支援該模型時，設定會被略過並沿用當下模型，不會報錯。

要再降低決策成本，把 `grill`、`tradeoff`、`plan` 的 `effort` 從 `xhigh` 改成 `high`，或刪掉 `effort` 那一行改用 session effort；`analyze`、`architecture` 的分析一再漏掉該找到的影響範圍時，再改回 `xhigh`。要最高的決策品質，在決策前用 `/model` 把 session 切到 Fable，核准計畫組後再切回 Opus；只把決策階段改成 `model: fable`，`develop` 呼叫時不會生效。要提高某個 plan 的實作品質，核准時把它改標 `opus`；`implement` 和 `improve` 在主對話裡執行，改它們的 `model` 在 `develop` 呼叫時沒有作用。要整體提高品質，把 `implement-lite` 改成 `opus`；要更強的檢查，把 `validate` 或 `verify` 改成 `opus`，但要保留 `context: fork`，否則 `model` 不會生效，輸出也會回到主對話。改了模型或 effort 要同步更新 `model-routing.md` 的表格與兩份 README。

Skill 內容中的兩個特殊變數：

- `$ARGUMENTS`：使用者呼叫 Skill 時提供的內容。
- `${CLAUDE_PLUGIN_ROOT}`：目前 Plugin 的根目錄，讓 Skill 不依賴固定安裝路徑。

### `skills/develop/SKILL.md`

[開啟 develop](skills/develop/SKILL.md)

整套工作流的總控制器，也是主要入口：

```text
/devflow:develop <development request>
/devflow:develop resume
/devflow:develop status
```

負責：

- 依序協調 Analyze、Grill、Architecture、Tradeoff、Plan、Implement、Validate、Verify、Review、Checkpoint、Improve、Finish。
- 使用 `工作流程進度` 持續顯示當前階段、plan 與下一步。
- 強制重要方案先取得使用者明確選擇，再另外取得整組 execution plans 的核准。
- 核准後一次只執行一個 plan，不能預先開始後續 plan。
- 定義 LOW、MEDIUM、HIGH 的不同路線。
- 控制每個 plan 的 review 修正循環，現在最多兩次。
- 計畫組核准後維護 `.devflow/<branch>.md` 狀態檔，在安全斷點提示可以 `/clear` 後用 `resume` 接續；`status` 只顯示進度與完整計畫組。格式與規則在 `references/workflow-state.md`。
- 處理方案選擇、plan-set approval、🟢／🟡 人工 `Commit 確認` 與黃燈風險接受的跨回合恢復行為。

適合修改的項目：

- 增加、移除或調整 Gate 順序。
- 改變不同風險等級的路線。
- 調整 review loop 次數。
- 修改 solution、plan-set、🟢／🟡 人工 `Commit 確認` 或黃燈 residual-risk acceptance 的規則。
- 將新增 Skill 接入主流程。

這是整套 Plugin 最重要的行為檔案。

### `skills/analyze/SKILL.md`

[開啟 analyze](skills/analyze/SKILL.md)

在修改程式前分析需求，負責：

- 確認目標、範圍、限制與受影響元件。
- 將風險分類成 LOW、MEDIUM、HIGH。
- 將模糊程度分類成無、可處理、阻塞。
- 判斷是否存在 meaningful implementation decision。
- 選出後續必要 Gates。
- 輸出 `任務分析` contract。

這是一個唯讀 Gate，不會規劃、提方案或修改程式。

調整風險標準時，主要修改 `references/risk-model.md`；調整輸出欄位時，修改 `references/gate-contracts.md`。

### `skills/grill/SKILL.md`

[開啟 grill](skills/grill/SKILL.md)

釐清會影響行為、範圍、風險或架構的重大未知資訊。

目前規則：

- 先從 repository 尋找答案。
- 不詢問能安全自行查出的資訊。
- 每回合最多詢問三個緊密相關的問題。
- 問完後以易讀的 `待確認問題` 區塊停止並等待，不可提早宣告需求已釐清。
- 所有阻塞問題都有答案後，才輸出 `已釐清需求`，且 `待確認問題` 必須是「無」。

Grill 負責確認「要做什麼」，Architecture 和 Tradeoff 才負責「怎麼做」。

適合修改的項目：問題數量、必須釐清的領域，以及 blocking ambiguity 的處理方式。

### `skills/architecture/SKILL.md`

[開啟 architecture](skills/architecture/SKILL.md)

用於 HIGH risk、跨服務、資料模型重設計、大型重構、concurrency 或大範圍改動。

它在 Opus fork 裡自己做唯讀架構分析（不再委派 agent），讀過的程式碼不會留在主對話，整理：

- Components、data flow、ownership、trust boundaries。
- Invariants 與 compatibility constraints。
- Change surface 和 downstream consumers。
- Migration、concurrency、rollout、rollback。
- 會影響方案比較的架構事實。
- 尚未解決的重大未知資訊。

輸出 `架構摘要`，但不替使用者選擇方案。

修改分析要求或輸出段落時，改此 Skill。

### `skills/tradeoff/SKILL.md`

[開啟 tradeoff](skills/tradeoff/SKILL.md)

這是 User Decision Gate。

存在重要決策時必須：

1. 說明要決定的問題與限制。
2. 提供二至三個真正可行的方案。
3. 比較 repository fit、複雜度、風險、安全、效能、維護性與 rollback。
4. 推薦一個方案。
5. 要求使用者選擇 A、B、C 或提出調整。
6. 輸出 `狀態：等待使用者`。
7. 停止，不建立實作計畫也不修改程式。

若只有一個明顯作法，就跳過 Tradeoff，避免為簡單工作製造假選項。

適合修改的項目：方案數量、比較維度、推薦格式與等待選擇的規則。

### `skills/plan/SKILL.md`

[開啟 plan](skills/plan/SKILL.md)

在方案選定後，建立有順序的 `執行計畫組`：

- 每個 plan 都必須是可獨立驗證、審查與 commit 的連貫增量。
- 非平凡任務應切成多個 plans；真正不可再分的 LOW 任務可使用一個 plan，但要說明理由。
- 每個 plan 都需要 Goal、Scope、Dependencies、Acceptance criteria、Validation、Runtime verification、Review target、實作模型與 Commit intent。
- `實作模型` 依該 plan 本身的難度標記，不看任務整體的風險等級。判斷標準在 `references/model-routing.md` 的「Tagging a plan」，`plan` 只引用它。預設標 `sonnet`，只有實作併發或共享可變狀態、資料遷移、安全相關邏輯的 plan 標 `opus`；計畫不夠明確時要把計畫寫清楚，而不是改標 `opus`。
- HIGH 任務另外覆蓋 interface、migration、compatibility、failure handling、observability、rollout／rollback 與安全風險。

若使用者尚未完成重要方案選擇，必須回到 `devflow:tradeoff`。

輸出 `執行計畫組` 與 `核准狀態：等待使用者` 後必須停止。方案確認不能取代 plan-set approval；只有使用者後續的明確回覆才能開始編輯。

### `skills/implement/SKILL.md`

[開啟 implement](skills/implement/SKILL.md)

負責實際修改程式。

實作前會確認：

- 已選方案、plan set 已核准、當前 plan 編號和 acceptance criteria。
- 專案規則、相關程式與測試。
- 計畫中的檔案與假設仍符合 repository。

實作期間要求：

- Diff 保持集中。
- 只執行目前 plan，不預先開始下一個 plan。
- 保留使用者既有的無關修改。
- 優先沿用既有模式與 abstraction。
- 不寫新的單元測試，也不碰任何測試檔；要調整的既有測試由 `write-tests` 在實作前處理。
- 不可偷偷改變選定方案。

若發現原方案不成立、需要擴大 scope 或出現新的重大決策，必須在安全邊界停止並回到 `devflow:tradeoff`。`implement` 不會自行 commit；commit 由 `checkpoint` 統一處理。

通用開發原則可加在此處；專案特定規則通常更適合放在專案的 `.claude/CLAUDE.md`。

### `skills/write-tests/SKILL.md`

在 Sonnet fork 裡，於實作前調整 plan 列在 `可修改的既有測試` 的測試，只從「原本預期」改成「新預期」。**不寫新的單元測試**：不新增測試檔與測試案例。預期值來自需求，不能從現在的程式輸出推導。沒有列出測試的 plan 不會呼叫它。回傳 `Write-tests 結果`（格式在 `gate-contracts.md`）。外部覆蓋名稱是 `devflow-write-tests`。整套測試完整性機制（測試策略、測試鎖、hook、`test-integrity.mjs`、snapshot 步驟）見 `references/testing-integrity.md`；測試檔的判定規則在 `scripts/test-files.mjs`，hook 與檢查腳本共用。

### `skills/implement-lite/SKILL.md`

[開啟 implement-lite](skills/implement-lite/SKILL.md)

`implement` 的 Sonnet 版本，處理標記為 `實作模型：sonnet` 的 plan。它不複製實作規則，而是讀取並遵循 `skills/implement/SKILL.md`，所以實作規則只需要改 `implement` 一處。

它和 `validate`、`verify` 一樣用 `context: fork` 和 `background: false`，在獨立的 Sonnet subagent 裡執行，`develop` 會等它完成。fork 看不到主對話也不能詢問使用者，所以：

- `develop` 要把完整的計畫內容、已選方案、`決策理由`、核准狀態、分支與起始 `HEAD`、已完成的計畫，以及要保留的既有修改放進參數。`決策理由` 包含選擇這個方案的原因、被排除的方案與原因，以及 `analyze`、`grill` 留下的限制和使用者回答。缺少必要資訊時，它不修改任何檔案，回報 `阻塞`。
- fork 必須遵守 `決策理由`：不能重新引入被排除的方案，也不能違反列出的限制；做不到時回報 `需重新決策`。
- `implement` 中「回到 `devflow:tradeoff`」或「交給驗證」的地方，在 fork 裡一律改成停下來回報，由 `develop` 在主對話裡接手。
- 最後一則訊息必須是 `gate-contracts.md` 的 `Implement-lite 結果`，狀態為 `完成`、`需升級`、`需重新決策`、`測試疑義`、`改走 implement` 或 `阻塞`。

它多一條規則：發現 plan 需要未定的設計判斷、未列出的跨模組修改，或涉及併發、資料遷移、安全邏輯時，在安全邊界停止並回報 `需升級`，由 `develop` 改用 `implement` 繼續同一個 plan。這是換模型而不是改 scope，不需要重新核准計畫組。

它的 `## External override` 段落與其他 Skill 不同，多了一層 fallback：沒有 `devflow-implement-lite` 但有 `devflow-implement` 時，不修改任何檔案，回報 `改走 implement`。它不會在 fork 裡呼叫 `devflow:implement`，因為那樣會用 Sonnet 執行。

### `skills/validate/SKILL.md`

[開啟 validate](skills/validate/SKILL.md)

負責執行可重現的自動化檢查：

- Formatter／format check。
- Lint。
- Typecheck。
- Focused tests。
- Broader tests。
- Build。

它會從專案指示、package scripts、build files、CI 與文件尋找正式命令，不會自行虛構成功結果。

它用 `context: fork`、`model: sonnet` 執行，看不到主對話也不能詢問使用者，所以 `develop` 和 `improve` 要依 `gate-contracts.md` 的 `Validate contract` 傳入計畫、風險、改動檔案、起始 `HEAD`、要保留的既有修改與已知失敗。使用者直接輸入 `/devflow:validate` 時，它檢查相對 `HEAD` 的未 commit 改動。

它不修改任何檔案，也不用 `git stash` 之類會動到工作目錄的指令比較。失敗時會區分：

- 本次改動造成。
- 原本已存在。
- 環境限制。
- Flaky test。
- 無法判定。

本次改動造成的失敗附上 `修正建議`，由呼叫端在主對話修正後再呼叫一次。最後輸出 `驗證結果`，狀態是通過、失敗、部分完成或阻塞。

專案特定命令應優先寫在該專案的 `.claude/CLAUDE.md`，不要硬編進通用 Plugin。

### `skills/verify/SKILL.md`

[開啟 verify](skills/verify/SKILL.md)

透過實際可觀察行為驗證改動，而不只依賴靜態檢查。

適用場景：

- UI 操作。
- API request／response。
- Persistence readback。
- Migration dry run。
- Background job。
- Integration 或 configuration。
- Concurrency 行為。

要求先定義預期結果，再執行真實路徑並保留 screenshot、log、response、state transition 或 query result 等證據。

它和 `validate` 一樣用 Sonnet fork 執行、不修改程式碼，參數依 `gate-contracts.md` 的 `Verify contract`。fork 不能詢問使用者，所以：

- 禁止未經授權使用 production credential、修改 production、發送真實訊息、收費或執行不可逆外部操作。只有參數裡寫明使用者已授權的那一個動作可以執行；其他的跳過，寫在 `需要使用者`，由呼叫端詢問使用者後重跑。
- 自己啟動的程序與暫存資料要清掉；清不掉的寫在 `殘留`，由呼叫端處理。
- 沒有具體證據的情境不能標 `通過`。

輸出 `Runtime 驗證結果`，狀態是通過、失敗、部分完成、已跳過（附原因）或阻塞。

### `skills/review/SKILL.md`

[開啟 review](skills/review/SKILL.md)

在 Validate 後審查單一 plan 的實際 staged diff。

委派 `devflow:code-reviewer`，並把 `references/review-playbook.md` 與 `references/review-severity.md` 的路徑傳給它；有 P0/P1 finding 時再委派 `devflow:finding-verifier` 獨立驗證。`devflow:code-reviewer` 無法使用時，才改用能審查同一個 staged target 的內建 `/code-review`，並註明沒有套用 playbook 與信心分數。

必須檢查 `git diff --cached --binary --full-index` 的檔案清單、stat、完整 patch 與必要的周邊程式，並確認 diff 只屬於當前 plan。Review target 以 base commit OID 和 staged index-tree OID 綁定，包含路徑、mode 與 binary 內容。檢查內容包括：

- Correctness 和 regression。
- Boundary cases 和 error handling。
- Compatibility 和 concurrency。
- Performance 和 maintainability。
- 既有測試有沒有因為這次改動而不正確或被弱化（不要求新測試）。
- 有具體觸發方式的潛在問題（今天的呼叫端不會觸發，但下一個呼叫者會踩到且安靜失效）。

每條 finding 都有 0～100 的 `信心`：80 以上是確認的發現，影響燈號；50～79 列在 `需確認`，本身不影響燈號，但 P0/P1 的需確認至少黃燈；低於 50 不列。

只回報有觸發方式、執行路徑、證據與具體修正方式的 finding，不在這個 Gate 直接修改程式。結果必須包含：

- 🟢 綠燈：程式碼可提交，但仍須停止並等待人工確認。
- 🟡 黃燈：停止並等使用者決定修正或接受風險。
- 🔴 紅燈：禁止 commit，修正、重新驗證與 review。

每個 finding 使用獨立小節，列出位置、觸發、問題、影響、今天會發生嗎、證據、建議、信心與需確認。有足夠脈絡且修法明確時，再加上 `參考修改（尚未套用）` 的最小 diff 或 code block；程式碼範例不可取代 Improve、Validation 與重新 Review。

如果 review 後又修改、重新 staging，或 patch identity 改變，原 signal 失效。若內建 review 與 plugin reviewer 都無法使用，回報 🔴 紅燈／`阻塞`，不可由 implementer 自我審查後放行。

修改 review 流程時改此 Skill；修改追查方法時改 `references/review-playbook.md`；修改等級與信心規則時改 `references/review-severity.md`；修改 reviewer 人格與輸出細節時改 `agents/code-reviewer.md`。

### `skills/security-review/SKILL.md`

[開啟 security-review](skills/security-review/SKILL.md)

處理 authentication、authorization、secret、untrusted input、資料外洩、cryptography、payment、tenant、network boundary 和 supply-chain risk。

優先使用內建 `/security-review`；不適用時委派 `devflow:security-reviewer`。

它要求具體攻擊路徑，不接受只有 checklist 的泛泛提醒。輸出 `安全性審查` 與通過、需要修改或阻塞；有明確修法時也會附上尚未套用的 code／diff 範例。

若要讓某類改動固定觸發 Security Review，除了這個 Skill，還需要修改 `risk-model.md` 和 `develop/SKILL.md`。

### `skills/performance-review/SKILL.md`

[開啟 performance-review](skills/performance-review/SKILL.md)

處理 hot path、高流量 query、cache、fan-out、concurrency、resource usage、latency、throughput 和 scalability risk。

委派 `devflow:performance-reviewer`，檢查：

- Algorithmic complexity。
- I/O 和 query count。
- N+1。
- Allocation 和 copying。
- Cache semantics。
- Batching、contention、backpressure、pagination。
- Failure amplification。

實測結果與推理風險必須分開，不能虛構 benchmark 數字。

### `skills/test-review/SKILL.md`

[開啟 test-review](skills/test-review/SKILL.md)

改到測試檔、或 `test-integrity.mjs` 有標記時，委派 `devflow:test-reviewer` 確認：

- 既有測試有沒有被弱化，變更有沒有列在 `可修改的既有測試`。
- 調整過的測試在程式改錯時還會不會失敗。
- 每個新預期都對得上驗收條件。

沒有新測試不算 finding；沒被涵蓋的行為列在殘餘風險。

### `skills/improve/SKILL.md`

[開啟 improve](skills/improve/SKILL.md)

確認並修正 review findings：

- P0／P1：必須修正。
- P2：安全且在範圍內時修正。
- P3：通常是選擇性清理。
- False positive：以證據拒絕，不修改正確程式。

修正後重新執行 Validate 與受影響的 Verify，再回到 `checkpoint`。由 checkpoint 重新 stage、建立新的 patch identity，並針對新 diff 重跑受影響的 specialist 與 correctness reviews。

若修正需要改變架構、dependency、public contract 或 migration strategy，必須回到 `devflow:tradeoff` 取得新決策。

Review loop 的次數是在 `develop/SKILL.md` 控制，不是在此檔案。

### `skills/checkpoint/SKILL.md`

[開啟 checkpoint](skills/checkpoint/SKILL.md)

每個 plan 的 staged-diff review 與 commit gate：

1. 確認 plan set 已核准，並取得當前 plan 的 scope、acceptance criteria、validation evidence 與 commit intent。
2. 比對 workflow 開始時的 Git 狀態，排除使用者原本或同時進行的無關修改。
3. 只 stage 當前 plan 的明確路徑或可安全分離的 hunks，禁止 `git add .`、`git add -A` 和 `git commit -a`。
4. 檢查 `git diff --cached --check`、檔案清單、stat 與 `--binary --full-index` staged patch，以目前 HEAD 和 `git write-tree` 記錄 content-addressed patch identity。
5. 所有必要的 correctness、security、performance 與 test review 都針對同一個 staged patch identity 執行。
6. 向使用者顯示 diff 摘要、findings、patch identity、預計 commit message 與紅黃綠 signal。
7. 🟢 綠燈與 🟡 黃燈都輸出 `Commit 確認` 並停止；黃燈還必須明確接受 residual risks。🔴 紅燈不得 commit，必須先修正並重新 review。
8. 只有使用者在後續回合明確確認 exact patch，且 identity 保持不變，才顯示 Commit 進度並執行 `git commit`。
9. commit 後確認 parent 與 tree 等於審查時的 identity，再輸出 `計畫檢查點`、commit hash、subject 和剩餘 plans。

核准整組 plans 只代表同意實作範圍與預計 commit message，不授權任何 `git commit`。每個 plan 都要在 review 結果顯示後另外取得人工確認；確認只適用於該份 patch identity，不可沿用到下一個 plan。若存在無法安全分離的既有 staged 變更或同檔案修改，checkpoint 必須停止，不能將它們一起 commit。Claude Code 仍可依使用者的 permission mode 對 `git commit` 顯示額外 CLI 核准提示。

### `skills/finish/SKILL.md`

[開啟 finish](skills/finish/SKILL.md)

最後的完成判定，檢查：

- 每個已核准 plan 都依序執行並有 `計畫檢查點`。
- 每個已核准 plan 都要記錄獨立的人工 commit confirmation；🟡 黃燈還要記錄該版 residual risks 的接受證據。不可提交 🔴 紅燈，也不可用空白或 no-commit 結果假裝完成。
- 是否符合選定方案和 acceptance criteria。
- 各 plan 最新修改後的必要 checks、runtime verification 與 specialist reviews 是否完成或有合理跳過理由。
- 是否還有任務所屬的 staged／unstaged 變更，或無關修改被誤放入 plan commit。
- 已接受的 P2／P3 和 residual risks。

每個 plan 的 commit 已在 `checkpoint` 完成；Finish 不會再建立額外 commit，也不會自行 amend、push、merge、rebase、deploy 或開 Pull Request。

條件不足時輸出 `尚未完成` 和下一個必要 Gate；全部滿足才輸出 `完成` contract。

若要調整 Definition of Done，主要修改此檔案。

## Agents：獨立審查者

Skills 定義流程入口與委派規則；Agents 是實際執行獨立分析的角色。

典型 Agent frontmatter：

```yaml
---
name: code-reviewer
description: ...
tools: Read, Grep, Glob, Bash
disallowedTools: Write, Edit, NotebookEdit
model: opus
maxTurns: 24
---
```

欄位用途：

- `name`：Agent 名稱。
- `description`：Agent 的能力與委派時機。
- `tools`：可使用的工具。
- `disallowedTools`：明確禁止的工具。
- `model`：Agent 使用的模型。所有 reviewer 都用 `opus`；改成 `inherit` 則沿用主 session 的模型。完整配置見「模型配置」。
- `effort`：Agent 執行時的 effort。目前 reviewer 都未設定，跑在 session 的模型上時沿用 session effort。
- `maxTurns`：最多執行回合數。

目前 reviewer 全部禁止 `Write`、`Edit`、`NotebookEdit`。維護時不要隨意移除這些限制，否則獨立審查可能變成邊看邊修改。

### `agents/code-reviewer.md`

[開啟 code-reviewer](agents/code-reviewer.md)

獨立資深 Code Reviewer。可使用 Bash 執行 `git status`、`git diff`、`git show` 等唯讀檢查，但不能修改檔案、安裝 dependency 或直接修復 finding。

它先讀 `references/review-playbook.md`，依閱讀順序與追查方法審查，附上每個追查方法一行的 `追查紀錄`；以 P0～P3 回報位置、觸發、問題、影響、今天會發生嗎、證據、建議、信心與需確認，把信心 80 以上與 50～79 的 finding 分開列，最後輸出通過、需要修改或阻塞。修法明確時會附上 `參考修改（尚未套用）` 的最小 diff 或 code block。

### `agents/finding-verifier.md`

[開啟 finding-verifier](agents/finding-verifier.md)

唯讀驗證者。只拿到 P0/P1 finding 的位置、觸發、問題與影響，看不到原 reviewer 的推理與分數，獨立重走一次程式路徑，回傳成立／不成立／需確認與新的信心分數。它的結果取代原 reviewer 的分數；不成立的 finding 會移除並列出標題。

### `agents/security-reviewer.md`

[開啟 security-reviewer](agents/security-reviewer.md)

唯讀 Application Security Reviewer，先建立 assets、actors、entry points、trust boundaries 和 abuse cases 的小型 threat model，再尋找具體可利用路徑。

禁止探測 live system、使用真實 credentials、安裝工具或修改程式。

### `agents/performance-reviewer.md`

[開啟 performance-reviewer](agents/performance-reviewer.md)

唯讀效能 Reviewer，聚焦 workload、scale assumptions、hot paths、complexity、query count、cache、allocation、contention、backpressure 和 scalability。

可以查看現有的非破壞性 benchmark，但不能虛構測量數字。

### `agents/test-reviewer.md`

[開啟 test-reviewer](agents/test-reviewer.md)

唯讀測試 Reviewer，檢查調整過的既有測試有沒有被弱化、程式改錯時會不會失敗、新預期是否對得上驗收條件，回傳完整性判定、mutant 表、預期對應需求的表、blocking gaps 與 non-blocking gaps。不要求新測試，沒被涵蓋的行為列為殘餘風險。

## References：共用政策與格式

Reference 不會因為存在就自動套用；需要由 `SKILL.md` 明確要求讀取，例如：

```text
Read ${CLAUDE_PLUGIN_ROOT}/references/risk-model.md
```

### `references/testing-integrity.md`

測試規則的單一來源：不寫新的單元測試、每個 plan 的 `測試策略`、什麼情況可以改既有測試、測試檔的判定、測試鎖、snapshot 步驟、`test-integrity.mjs` 的檢查項目，以及實作者認為測試有誤時的處理。`plan`、`write-tests`、`implement`、`improve`、`validate`、`checkpoint`、`test-review` 都引用它。

### `references/risk-model.md`

[開啟 risk-model](references/risk-model.md)

定義 LOW、MEDIUM、HIGH、meaningful implementation decision 和執行途中升級風險的規則。

HIGH hard triggers 包括：

- Authentication、authorization、permission、secret、sensitive data。
- Payment、billing、financial calculation。
- Database migration、destructive operation、困難 rollback。
- Security boundary、cryptography、sandbox、執行 untrusted input。
- Distributed coordination、queue、concurrency correctness。
- Public API compatibility、large refactor、architecture change。
- Performance-critical path 或大 blast radius。
- 會改變架構的重大模糊需求。

若要讓某類任務提高或降低風險，主要修改此檔案，並確認 `develop` 的 routing 仍合理。

### `references/gate-contracts.md`

[開啟 gate-contracts](references/gate-contracts.md)

定義 Gate 之間傳遞狀態的標準格式：

- `任務分析`
- `工作流程進度`
- `已釐清需求`
- `方案決策`
- `執行計畫組`
- `驗證結果`
- `獨立程式碼審查`
- `Commit 確認`
- `計畫檢查點`
- `完成`

例如 `方案決策` 會透過 `狀態：等待使用者` 表示流程必須暫停，`執行計畫組` 則使用獨立的 `核准狀態：等待使用者`。只有使用者明確回覆才能繼續。

新增欄位時，也要確認使用該 contract 的 Skills 知道如何填寫與讀取新欄位。

### `references/model-routing.md`

[開啟 model-routing](references/model-routing.md)

模型規則的唯一出處：

- 各階段使用的模型。
- `實作模型` 的 `sonnet`／`opus` 判斷標準。
- `develop` 如何依標記選擇 `implement` 或 `implement-lite`。
- 只升級不降級的規則。

`plan` 與 `develop` 都讀這份檔案。frontmatter 的 `model` 才是實際生效的設定，這份檔案只是說明，兩邊要保持一致。

### `references/response-style.md`

[開啟 response-style](references/response-style.md)

定義所有使用者可見輸出的共用規則：

- 使用台灣繁體中文；identifier、路徑、command 與必要技術詞彙保留原文。
- 先顯示狀態，再以短標題、清單、空行和必要表格分段。
- 每個 plan 與 finding 各自成段，避免長篇密集文字。
- 等待決策時，以一個明確問題收尾。
- Finding 有可靠、in-scope 的具體修法時，附上 `參考修改（尚未套用）` 的最小 unified diff 或 code block。

每個會直接輸出內容的 Skill 都必須讀取此檔案；Reviewer Agents 也要在自身 prompt 中明確要求繁體中文與相同排版。參考修改只供閱讀，不代表已修改檔案，也不能略過 Improve、Validation 和重新 Review。

### `references/review-severity.md`

[開啟 review-severity](references/review-severity.md)

統一 Reviewer 的 finding 等級：

- P0：主動資料損失、安全 compromise 或全系統 outage；阻擋完成。
- P1：正常使用下很可能發生的 correctness、安全、相容或可靠性失敗；阻擋完成。
- P2：影響範圍有限但真實的缺陷或維護性問題，包含有具體觸發方式、會安靜失效或產生錯誤資料的潛在問題。
- P3：非阻擋的清理或清晰度改善。

同時排除純格式偏好、工具已會抓到的問題、沒有具體觸發方式的猜測、無關既有問題和沒有證據的 finding。

信心規則：80 以上是確認的發現；50～79 是需確認，本身不影響燈號，但 P0/P1 的需確認至少黃燈；低於 50 不列。P0/P1 變紅燈前先交給 `finding-verifier` 驗證。

並將完整證據映射成 commit signal：

- 🔴 紅燈：確認的 P0／P1、必要驗證失敗、acceptance mismatch 或無法安全審查；禁止 commit。
- 🟡 黃燈：確認的 P2／P3、P0／P1 的需確認、非關鍵證據缺口或 residual risk；等待使用者修正，或接受風險並確認 commit。
- 🟢 綠燈：實際 staged diff 已審查、必要驗證通過，沒有確認的 finding 也沒有 P0／P1 的需確認（P2／P3 的需確認可以存在，但要列出）；仍須等待人工 commit confirmation。

若要改變哪些 finding 會阻擋完成，需要同步檢查 `improve/SKILL.md` 和 `finish/SKILL.md`。

### `references/review-playbook.md`

[開啟 review-playbook](references/review-playbook.md)

`code-reviewer` 的追查手冊：範圍、閱讀順序（核心檔案讀完整內容、Grep 所有呼叫端、往被呼叫端至少追一層、先自己審完再看 validation 證據）、14 個與語言無關的追查方法（介面、失敗與邊界、狀態與時序、資料契約、測試、一致性）、潛在問題的定義、finding 格式與好壞範例，以及「團隊常漏清單」。

語言或框架專屬的追查項目（例如 React effect）不要放這裡，改用 `devflow-review` override 或專案自己的 reviewer。每次有問題被別人抓到、review 沒抓到時，在「團隊常漏清單」補一行。

### `references/workflow-state.md`

[開啟 workflow-state](references/workflow-state.md)

`.devflow/<branch>.md` 狀態檔的格式與規則：放在哪裡、透過 `.git/info/exclude` 排除、只在四個時間點寫入（計畫組核准、commit 關卡、commit 完成、流程完成）、哪些是可以 `/clear` 的安全斷點，以及 `resume`（先跟 Git 比對再接續，commit 確認一律要在新對話重新取得）和 `status`（唯讀）怎麼做。

### `references/tool-strategy.md`

[開啟 tool-strategy](references/tool-strategy.md)

定義每個 Gate 的首選 Claude Code 能力與 fallback：

| 工作 | 首選 | Fallback |
|---|---|---|
| Repository exploration | Explore agent（呼叫時指定 `model: "sonnet"`，避免沿用 Opus） | Read、Grep、Glob |
| Runtime verification | `/verify` 或 `/run` | `devflow:verify` |
| Correctness review | `devflow:code-reviewer`（P0/P1 再經 `devflow:finding-verifier`） | `/code-review` 或 `/review`（不套用 playbook 與信心分數） |
| Security review | `/security-review` | `devflow:security-reviewer` |
| Performance review | 獨立 Reviewer | `devflow:performance-reviewer` |
| Cleanup | `/simplify` | `devflow:improve` |

Claude Code 新增、移除或改名內建能力時，應檢查此檔案。Plugin 改名時，這裡的 namespace 也必須同步。




## Skill 退讓原則與外部覆蓋

devflow 只有一種自訂方式：外部 skill。每個 `SKILL.md` 的 H1 標題下都有 `## External override` 段落，主對話 Skill 和 fork Skill 各用一種固定寫法：若可用 skill 中有 `devflow-<skill>`（個人、專案、managed）或 `<plugin>:devflow-<skill>`，就改用它；被它呼叫回來跑預設時不再退讓。完整規則與各步驟的回傳契約在 `references/skill-overrides.md`。

維護時注意：

- **新增 Skill 時一定要加這段**，並把名稱換成新 skill 的資料夾名稱。可以用下面的指令檢查是否有漏：

  ```bash
  for f in skills/*/SKILL.md; do grep -q '## External override' "$f" || echo "缺少：$f"; done
  ```

- **`implement-lite` 是唯一的例外**：它的段落多一層 fallback，不要用通用段落蓋掉。規則是：有 `devflow-implement-lite` 就用它；只有 `devflow-implement` 時，所有 plan 不論標記都走 `implement`，不使用 `implement-lite`；兩者都沒有才依 `實作模型` 標記路由。這條規則的出處是 `references/skill-overrides.md` 的「The implement-lite fallback」，`develop`、`implement-lite`、`overrides` 與 `scripts/list-overrides.mjs` 都依它運作，修改時要一起改。
- **外部 skill 跑在被取代 Skill 所在的地方**：主對話 Skill 的外部覆蓋，在 `develop` 呼叫時跑在 session 模型上。`devflow-implement-lite`、`devflow-validate`、`devflow-verify` 則在被取代 Skill 的 fork 裡以 Sonnet 執行，只看得到參數、不能詢問使用者。它們要交回時應交回原本的 Skill，在同一個 fork 裡繼續，不要重新呼叫它（那會開一個看不到目前進度的新 fork）；`devflow-implement-lite` 也不要在 fork 裡呼叫 `devflow:implement`。`devflow-validate`、`devflow-verify` 不能修改程式碼。外部 skill 不要設定 `model` 或 `context`。
- **想讓某個慣例可以被覆蓋，就把它做成獨立的 skill**。例如分支命名在 `branch`、commit message 在 `commit`、specialist review 的選擇在 `review-routing`。預設慣例直接寫在該 skill 裡，不另外放規則檔。
- **外部覆蓋名稱刻意加上 `devflow-` 前綴**，避免使用者既有的 `commit`、`review` 等通用 skill 意外取代 devflow 步驟。plugin 內部的 skill 名稱因此可以維持簡短。
- **閘門留在呼叫端**：`branch`、`commit`、`review-routing` 只負責「怎麼做」；計畫核准由 `develop`、commit 確認與 patch identity 驗證由 `checkpoint` 負責。這樣即使步驟被替換，人工確認與 commit 前後的 identity 檢查仍然有效。調整流程時不要把這些閘門搬進可被覆蓋的動作 skill。
- **改動呼叫方式時同步更新契約**：`branch` 與 `commit` 以 `propose`／`apply` 兩種模式被呼叫。改了模式或回傳內容，要同步更新 `references/skill-overrides.md` 的契約表與 `examples/skill-overrides/`，否則既有的外部 skill 會接不上。
- `scripts/list-overrides.mjs` 掃描個人（`CLAUDE_CONFIG_DIR` 或 `~/.claude`）與專案的 `.claude/skills/devflow-*`，供 `/devflow:overrides` 顯示；managed 與其他 plugin 提供的覆蓋只能從可用 skill 清單看到。腳本一律以 exit code 0 結束，因為 skill 的 `` !`command` `` 注入只要指令失敗，整個 skill 就不會載入。
- `scripts/session-model.mjs` 依 session id 找到 `CLAUDE_CONFIG_DIR`（或 `~/.claude`）`/projects/*/<session id>.jsonl`，讀出最後一則主對話回覆的 `model`，供 `develop` 的 Model guard 判斷是否為 Opus 以上。它讀的是 Claude Code 寫下的紀錄，不是模型的自我回報；同樣一律以 exit code 0 結束。

## Hooks：自動事件

### `hooks/hooks.json`

[開啟 hooks.json](hooks/hooks.json)

目前設定兩個 Hook。

`PreToolUse`（`Edit`、`Write`、`MultiEdit`、`NotebookEdit`、`Bash`）執行 `scripts/test-guard.mjs`：`.devflow/test-lock.json` 存在而且分支相符時，擋下對測試檔的編輯，以及 `jest -u` 這類會蓋過 snapshot、或用 `sed -i`、重新導向、`rm` 寫入測試檔的指令（exit code 2）。沒有鎖定檔時什麼都不做。這是防止意外的護欄，真正的關卡是 `checkpoint` 的 `test-integrity.mjs`；細節見 `references/testing-integrity.md`。

`PostToolUse`：每次 Claude 使用 `Edit` 或 `Write` 後，自動執行：

```text
node ${CLAUDE_PLUGIN_ROOT}/scripts/format-after-edit.mjs
```

Hook 與 Validate 的差異：

- Hook：每次編輯後針對單一檔案嘗試自動格式化。
- Validate：實作完成後執行整體 format check、lint、typecheck、tests 和 build。

常見修改：

- 取消自動格式化：移除該 Hook。
- 只在某種工具後執行：調整 `matcher`。
- 改執行腳本：調整 `command` 與 `args`。
- 新增其他事件：在 `hooks` 下加入 Claude Code 支援的事件。

路徑應繼續使用 `${CLAUDE_PLUGIN_ROOT}`，避免依賴特定安裝位置。

## Scripts：自動格式化程式

### `scripts/format-after-edit.mjs`

[開啟 format-after-edit.mjs](scripts/format-after-edit.mjs)

Node.js 腳本，從 stdin 讀取 Claude Code Hook 傳入的 JSON，取得被修改檔案後選擇 formatter。

處理流程：

1. 解析 Hook payload。
2. 取得 `tool_input.file_path`。
3. 取得 `CLAUDE_PROJECT_DIR` 或目前工作目錄。
4. 確認目標檔案位於專案內且存在。
5. 依副檔名尋找 formatter。
6. Formatter 存在才執行。
7. Formatter 不存在時安靜跳過。
8. 格式化失敗時將訊息加入 Claude context。

目前支援：

| 類型 | Formatter | 尋找方式 |
|---|---|---|
| JS、TS、JSON、CSS、HTML、Vue、Svelte、Markdown、YAML、GraphQL 等 | Prettier | 專案或上層目錄中的本地 `node_modules/prettier` |
| Python | Ruff | 專案 `.venv` 或 `venv` |
| Go | gofmt | 系統 command |
| Rust | rustfmt | 系統 command |

安全設計：

- 不處理專案外檔案。
- 不自動安裝或下載 formatter。
- Formatter 找不到就跳過。
- 每次 formatter 最長執行 30 秒。
- 失敗訊息最多保留 1,200 個字元。
- Formatter 失敗時通知 Claude，不直接阻擋整個工作流。

常見修改位置：

- 增加 Prettier 副檔名：修改 `prettierExtensions`。
- 增加語言：在 formatter 選擇區增加新的 `extension` 分支。
- 修改 timeout：調整 `timeout: 30_000`。
- 修改錯誤長度：調整 `.slice(0, 1200)`。

新增 formatter 時應同時定義 executable 搜尋方式、arguments、找不到時的行為，以及是否允許使用系統全域工具。

## 跨檔案修改對照表

| 想修改的事情 | 主要修改處 | 需要同步檢查 |
|---|---|---|
| 改 Plugin 名稱 | `.claude-plugin/plugin.json` | 所有 namespace、README、本文件、資料夾與 ZIP |
| 改風險定義 | `references/risk-model.md` | `skills/analyze`、`skills/develop`、README |
| 改工作流順序 | `skills/develop/SKILL.md` | 對應 Skills、README |
| 改各階段模型 | 各 Skill 與 Agent frontmatter 的 `model` | `references/model-routing.md`、本文件「模型配置」、README |
| 改實作模型的判斷或路由規則 | `references/model-routing.md` | `skills/plan`、`skills/develop`（Each plan）、`skills/implement-lite`、`gate-contracts.md`、README |
| 改 `implement-lite` 的覆蓋 fallback | `references/skill-overrides.md` | `skills/develop`、`skills/implement-lite`、`skills/overrides`、`scripts/list-overrides.mjs`、README |
| 改 `validate`／`verify` 的參數或回報格式 | `references/gate-contracts.md`（Validate／Verify contract） | `skills/validate`、`skills/verify`、`skills/develop`（Each plan）、`skills/improve`、`references/skill-overrides.md` 契約表 |
| 改 `implement-lite` 的參數或回報格式 | `references/gate-contracts.md`（Implement-lite contract） | `skills/develop`（Each plan）、`skills/implement-lite`、`references/skill-overrides.md` 契約表、`examples/skill-overrides/devflow-implement-lite/` |
| 改 User Decision Gate | `skills/tradeoff/SKILL.md`、`skills/plan/SKILL.md` | `skills/develop`、`gate-contracts.md` |
| 改 plan commit gate | `skills/checkpoint/SKILL.md` | `skills/review`、`review-severity.md`、`skills/finish` |
| 改輸出格式 | `references/gate-contracts.md` | 所有讀寫該 contract 的 Skills |
| 改 Review 嚴重程度或信心規則 | `references/review-severity.md` | `skills/review`、`skills/improve`、`skills/finish`、`gate-contracts.md`、Reviewer Agents |
| 改狀態檔格式、寫入時機或 resume | `references/workflow-state.md` | `skills/develop`、`skills/checkpoint`、`skills/finish`、`gate-contracts.md`（工作流程進度）、README |
| 改 Review 追查方法 | `references/review-playbook.md` | `agents/code-reviewer.md`、`skills/review` |
| 新增 Skill | 新增 `skills/<name>/SKILL.md`，先依「主對話、Fork 與 Agent 怎麼選」決定執行位置 | `skills/develop`、README、本文件 |
| 新增 Reviewer Agent | 新增 `agents/<name>.md`，先確認它是獨立檢查者而不是流程步驟 | 對應 Review Skill、`skills/develop` |
| 改某個步驟的執行位置（主對話／Fork／Agent） | 該 Skill 的 frontmatter（`context`、`model`）或 `agents/<name>.md` | `references/model-routing.md`、`references/skill-overrides.md`、`gate-contracts.md`（fork 參數）、兩份 README、本文件 |
| 改內建工具 fallback | `references/tool-strategy.md` | 對應 Skill 與 Agent 名稱 |
| 改測試規則（是否寫新測試、測試策略、測試鎖） | `references/testing-integrity.md` | `skills/plan`、`skills/write-tests`、`skills/implement`、`skills/test-review`、`skills/review-routing`、`skills/verify`、`agents/code-reviewer.md`、`agents/test-reviewer.md`、`gate-contracts.md`、`scripts/test-integrity.mjs`、兩份 README |
| 改自動格式化事件 | `hooks/hooks.json` | Script、README |
| 改 formatter 支援 | `scripts/format-after-edit.mjs` | Hook 說明、README |
| 改 Definition of Done | `skills/finish/SKILL.md` | `skills/develop`、review severity |
| 改 review loop 次數 | `skills/develop/SKILL.md` | `skills/improve` 的文字是否仍一致 |
| 改分支、commit 或 specialist review 選擇的預設 | `skills/branch`、`skills/commit`、`skills/review-routing` | `references/skill-overrides.md` 的契約、README |
| 讓新的慣例可以被覆蓋 | 新增一個負責該步驟的 Skill | 呼叫它的 Skill、`references/skill-overrides.md`、`examples/skill-overrides/` |
| 改外部 skill 覆蓋規則 | `references/skill-overrides.md` | 所有 `SKILL.md` 的 `## External override`、`scripts/list-overrides.mjs`、README |

## 撰寫原則：目標與邊界

Skill 與 Agent 只寫模型自己推不出來的事：

- **開頭寫目標**：一句話說明這一步要達成什麼，怎麼做交給模型判斷。
- **接著寫邊界**：不能做什麼、什麼情況停下來、停下來要交給誰。條件分支用「情況 → 做法」的表格。
- **只有順序真的重要時才編號**，例如 `checkpoint` 的 patch identity 流程。`branch`、`commit` 跑在 Haiku 上，保留明確步驟。
- **同一條規則只寫一處**：格式在 `gate-contracts.md`，測試規則在 `testing-integrity.md`，審查清單在 Agent，其他地方只引用。
- **用到才讀**：`develop` 一開始只讀兩份 reference，其餘走到該步驟再讀，主對話才不會每一步都重送。

## 建議的手動修改流程

修改工作流時建議依序進行：

1. 先確認改動屬於共用政策、單一 Gate、Reviewer，還是 Hook。
2. 若是共用政策，先修改 `references/`。
3. 修改負責該行為的單一 `SKILL.md`。
4. 若路由或執行順序改變，修改 `skills/develop/SKILL.md`。
5. 若涉及獨立分析方式，修改對應 Agent。
6. 更新 README 和本維護指南。
7. 視改動性質更新 `plugin.json` 版本。
8. 執行 Plugin、引用與腳本驗證。
9. 重新建立 `devflow.zip`。

最常需要修改的六個核心檔案：

- `skills/develop/SKILL.md`：整體流程與 routing。
- `references/risk-model.md`：風險分級與 meaningful decision。
- `references/gate-contracts.md`：各 Gate 的狀態和輸出格式。
- `references/response-style.md`：繁體中文、排版與 review code 範例規則。
- `skills/checkpoint/SKILL.md`：每個 plan 的 staged-diff review 與 commit gate。
- `skills/finish/SKILL.md`：Definition of Done。

## 驗證方式

### 驗證 Plugin 結構

從 `devflow` 的上層目錄執行：

```bash
claude plugin validate ./devflow
```

### 檢查舊 namespace 或錯誤引用

例如 Plugin 改名後：

```bash
rg -n "old-plugin-name|devflow:" devflow
```

確認每個 `devflow:<name>` 都能對應到：

```text
skills/<name>/SKILL.md
```

或：

```text
agents/<name>.md
```

### 檢查 formatter 腳本語法

```bash
node --check devflow/scripts/format-after-edit.mjs
```

### 建立與檢查 ZIP

不要用 Finder 的「壓縮」：它會把 `.claude/worktrees/` 裡的 worktree 副本和 `__MACOSX/` 一起打包，上傳時會出現 `Zip must contain exactly one plugin.json. Found 2.`。請在 plugin 根目錄執行：

```bash
zip -qrX ../devflow.zip . -x '.git' '.git/*' '.claude/*' '*.DS_Store' '__MACOSX/*' '*.zip'
```

ZIP 根目錄必須直接是 `.claude-plugin/plugin.json`，不能多一層 `devflow/` 資料夾。壓縮後確認：

```bash
unzip -t ../devflow.zip
unzip -l ../devflow.zip | grep plugin.json
```

第二個指令只能出現一行 `.claude-plugin/plugin.json`，也不能有 `.DS_Store`、暫存檔、測試產物或其他不需要交付的內容。

### 實際載入測試

開發或測試時，直接從原始碼路徑載入：

```bash
claude --plugin-dir /absolute/path/to/devflow
```

然後確認主要入口可用：

```text
/devflow:develop <測試需求>
```

測試時確認 Claude 先以繁體中文顯示 `工作流程進度`，方案選定後輸出多段 `執行計畫組` 並停在 `核准狀態：等待使用者`。核准後應一次只執行一個 plan，審查實際 staged diff，以清楚分段顯示紅黃綠 signal；存在明確修法時附上尚未套用的 code／diff 範例。綠燈與黃燈都必須停在 `Commit 確認`，只有使用者後續明確確認該份 exact patch 才可 commit；紅燈不可提交。

### 非測試用途的持久安裝

Claude Code 沒有 `claude plugin add <path>` 或 `--global` 語法。持久安裝需要先加入本機 marketplace，再安裝 `devflow`。

```bash
cd /path/to/your-project
claude plugin marketplace add /absolute/path/to/devflow --scope local
claude plugin install devflow@devflow-local --scope local
```

`local` 只供自己在目前專案使用；`project` 寫入專案設定；`user` 是個人全域且為預設 scope。加入 marketplace 與安裝 plugin 時應使用相同 scope。使用絕對本機路徑的 project-scope 設定只有在協作者也擁有同一路徑時才可攜；團隊共用應改用所有人都能取得的 Git URL。

修改本機來源後，持久安裝版本可用相同 scope 更新，接著重新啟動 Claude Code：

```bash
claude plugin update devflow@devflow-local --scope local
```

若原本安裝在 `project` 或 `user`，請換成相同 scope。

若修改了 Analyze、Tradeoff 或其他複雜 Gate，除了格式驗證，也應用一個真實但安全的範例進行 forward test，確認風險分類、停等使用者決策與後續恢復行為符合預期。
