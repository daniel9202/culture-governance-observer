# 文化治理觀察站｜專案交接文件

## 2026-12-19 HPDAN-Codex｜H4 公測版與研究資料庫

### 新對話從這裡開始

先讀 [AGENTS.md](../AGENTS.md)，再讀本節。下方歷史紀錄中的分支、帳號、部署及審核台狀態只反映當時情況。部分舊文提到直接推 main，現行發布流程以 AGENTS.md 為準。

- [公測站](https://daniel9202.github.io/culture-governance-observer-beta/) 的最近功能版本為 `73b7960`，[部署成功](https://github.com/daniel9202/culture-governance-observer-beta/actions/runs/50420667917)，已用 390px 手機寬度驗證。交接文件另有後續提交。當時 `main` 和 `staging` 均為 `b917695`，尚未上正式站。
- 在同一台主機的「文化治理觀察站」專案接續。本次工作分支為 `codex/h4-preview`，追蹤 `origin/beta`。先執行 `git fetch origin`、`git status --short --branch` 並比對目前版本。若手機開新對話後看不到本機原檔，先確認所選主機和專案。
- 使用者常在手機預覽。已獲准發布時提供可直接開啟的公測子頁連結。新工作需依現行規則確認發布範圍，過去的確認只適用於原次工作。未經確認不推 staging 或 main。
- 可貼給新對話的第一句話如下。

> 請用繁體中文接續文化治理觀察站。先讀最新 AGENTS.md 和 origin/beta 的 docs/PROJECT-HANDOFF.md 最上方交接，核對本機與遠端版本，簡短告訴我目前進度及待辦。先不改檔、不部署。

### 版面和功能

定位為台灣文化政策智庫與公共資料入口，中央與地方並重。優先讓讀者探索官方資料，暫緩自動撰寫政策觀察。H4 採加寬版面及深松綠 B2 標誌，三片重疊、右片在最前。首頁保留主題入口與研究分類，避免在首頁放互動圖表或用總筆數作為按鈕文案。

- 中央按政策主題進入，地方同時提供主題和地圖。選舉追蹤另有入口。[縣市比較](https://daniel9202.github.io/culture-governance-observer-beta/#compare) 有 22 縣市、8 項指標，可選 2 至 4 縣市。共同年度為 2024 年，人均指標採同年年底戶籍人口。2025 年中央預算與全國活動暫時值另列。
- 研究資料庫分官方報告和學術研究。各報告子頁先列資料年度、方法與視覺化，原檔連結置於下方。[文創年報](https://daniel9202.github.io/culture-governance-observer-beta/#reports-3) 僅列 6 期目錄與官方連結，尚未轉 Markdown。[學術研究](https://daniel9202.github.io/culture-governance-observer-beta/#journal) 有 CPME 9 期、72 筆書目，含編者序。另有[全站搜尋](https://daniel9202.github.io/culture-governance-observer-beta/#find)。
- 相關前台在 `index.html`、`app.js`、`explore.js`。調整 JS 時連同 HTML 引用與模組匯入版本一起更新。保留分享篩選條件、數值表、原表連結、CSV 及 PNG 下載。

### 圖表與資料口徑

連續年度直接顯示折線，可再選一項比較。單期分類和排名保留長條圖。缺年留空，不補零、不跨缺口連線。日期、分母、單位和來源隨圖表呈現。

| 頁面 | 已核對範圍與注意事項 |
| --- | --- |
| [文化幣](https://daniel9202.github.io/culture-governance-observer-beta/#reports-1) | 2023 年至 2026 年第 3 季。全年和同季分開比，季報為當年累計，不加總各季。 |
| [消費趨勢](https://daniel9202.github.io/culture-governance-observer-beta/#reports-2) | 2020–2024 年接觸率、付費率按領域比較。2025 年付費閱聽族群獨立呈現。 |
| [文化參與](https://daniel9202.github.io/culture-governance-observer-beta/#reports-4) | 2014/15 至 2024/25 共 10 期，27 項整體指標、13 項可分年齡，合計 374 筆。2022/23 年註明「文化部未公布該年資料」。僅限這項調查，未確認缺期原因。 |
| [縣市財政](https://daniel9202.github.io/culture-governance-observer-beta/#local-1) | 2011–2024 年折線與最新年度排名，金額採當年價格。 |

最近一次依使用者提供的[文化部概況表第 2 頁](https://stat.moc.gov.tw/ImportantPointer_LatestDownload.aspx?sqno=48#page=2)補了 14 項、70 筆參與率。2023/24 年繪畫書法類採概況表 30.0%，年度明細 E-1-13 為 25.9%，已註記差異。第 3 頁參與頻率尚未納入。

### 原檔、檢查與後續工作

1. 正式資料以 `data/input/` CSV 為準。報告和研究相關檔案為 `policy_reports.csv`、`participation_reports.csv`、`participation_metrics.csv`、`research_metrics.csv`、`regional_indicators.csv`、`coin_guides.csv`、`cpme_articles.csv`。執行 `npm run build` 驗證及產生 JSON 和 dist。勿夾帶只改建置日期的無關檔案。
2. 每份報告保留兩份原檔，分別存於本機知識庫的 `40_附件/文化治理觀察站/研究報告/` 和專案的 `sources/研究報告/`。各有 38 份 PDF，含 28 份報告、6 份統計表、3 份政策說明和 1 份補充報告。兩邊的 `原檔清冊.csv` 及 SHA-256 已核對。專案原檔庫由 Git 忽略，僅在原主機可用。公開網站仍連官方，未取得轉載確認前不公開上傳原檔。排除公司資產及演藝團隊資料。
3. HPDAN 的裝置排程每週一上午 9 點執行來源檢查及雙份核對。公開連結檢查程式為 `scripts/check_public_sources.py`。本機另以 Python 執行 `sources/研究報告/核對原檔.py --verify`。換機不會自動帶入本機腳本、原檔或排程。文策院曾有 17 個網址回傳 403，應另查一般訪客能否下載，不能直接判為失效。
4. 後續候選工作包括人工確認公測版手機操作、核對文策院連結、評估新增參與頻率。大型年報轉檔、全文檢索、雲端後端與 Google 備份仍待規劃。以上均未排入自動發布。
5. 節省上下文時先看本節與本次相關程式，歷史紀錄按關鍵字查找。先比對清冊雜湊，僅擷取需要的表格頁，透過程式批次核對筆數、年份、單位及重複值。使用者授權分工後，才將規則明確的重複作業交給小模型。保留原檔，來源衝突與發布由主對話把關。

## 2026-11-14 HPDAN-Codex｜比對與發布實作前檢查（尚未部署）

使用者已確認新增 AR:AV 五欄（處理方式、對應原筆ID、寫入內容、更正理由、寫入commit），新增 ready_to_write、written、pending_check、not_included 四個審核狀態，accepted 顯示「待比對」。本次只讀 Sheet 追查與記錄；尚未修改 apps-script、寫入 Sheet、commit、push 或 clasp 部署。需求依遠端 beta commit `47227184d47f8aded02c0455732b974aceacab39` 的 `docs/REVIEW-CONSOLE-COMPARE.md`。

### 無正式欄名的舊分析資料：原樣保留

- 實查「審核資料」AF2:AJ1690：非空資料位於第1399–1605列，共207列，AF:AJ五欄各207個非空儲存格；不是空白預留欄。
- 補查AF1399:AQ1605，其內容依次符合舊AI分析格式：AF=AI摘要、AG=AI分類、AH=AI判斷理由、AI=信心分數、AJ=候選人／提出者、AK=政黨／提出者類型、AL=職務、AM=政策主張／具體訴求、AN=人工備註。這是依儲存值及舊程式schema辨識的用途，沒有將目前預設標題重新命名。
- 抽查A1399:AQ1403，左側來源收集時間為2026-10-26T08:32:04+00:00；AF之後是同一批來源的較早分析版本。例如第1403列童子瑋，左側I:P已是後續修訂的客家政見內容，AF:AM仍留較早摘要與「職務不適用」判讀。不能拿右側舊分析覆蓋已審核內容。
- `scripts/google_review_pipeline.py` 舊版（可見commit `9e985f4`）的summary/category/reason/confidence/actor/actor_type/office/policy_or_request/note輸出順序，與AF:AN相符；現行程式已改成固定範圍寫入並讀回驗證，註解也記錄2026-10-26 append API表格結尾判斷異常。據此可判斷是歷史AI分析輸出遺留；**尚無當次寫入回應或版本紀錄，不能確認究竟是哪次呼叫、操作者或哪個偏移錯誤造成，不能把推測寫成已證實原因**。
- AO:AQ也一律保留，不清空、不改標題。新功能只使用有正式欄名的資料；AR:AV接在現有43欄之後，避免占用或覆寫任何歷史內容。

### Git與部署阻礙

- 本工作階段環境明確將repo的`.git`設為read；`.git`及`FETCH_HEAD`的NTFS ACL另可見sandbox SID之Deny Write規則。`git fetch origin`再試仍報cannot open '.git/FETCH_HEAD': Permission denied。不是單純檔案唯讀屬性，不能在此工作階段繞過或移除sandbox限制；需由執行環境恢復Git中繼資料的正常寫入權限。
- `.git/hooks/commit-msg`已存在，未設定覆蓋的core.hooksPath；hook以`git interpret-trailers --in-place --if-exists doNothing --trailer "Machine: $machine"`加註來源，machine優先取COMPUTERNAME，目前為HPDAN。沒有修改hook，也尚未實際commit驗證。
- `gh api user --jq .login`目前回HTTP 401 Requires authentication；本機CLI登入尚未能確認為daniel9202。GitHub連接工具的登入不等同本機gh登入。
- 依使用者要求，先修好Git再進第二步；目前停在此阻礙。正式部署未動，沒有執行任何審核核准。後續推@HEAD後，只做讀取及截圖，等第三步匯入真資料才由使用者實測審核。
- 本次交接紀錄只新增在現有文件，未以遠端整份文件覆蓋本機；Git恢復後須先同步最新beta，再保留此段完成commit。不要夾帶其他未提交資料。

更新日期：2026-10-02（Asia/Taipei；補上跨帳號資料／版面協作規約；設計端更新工作進度、地圖、現任追蹤）

適用對象：接手本專案的另一台電腦、開發者或 AI。

## 專案目的

這是 2026 台灣地方選舉的文化治理資料網站。公開端整理：

- 縣市長與縣市議員的文化政見；
- 地方居民／團體提出的文化政策訴求（不等同候選人立場）；
- 地方文化預算、決算與施政口徑；
- 文化政策承諾的實現追蹤；
- 縣市文化資產、場館、活動與特定中央補助指標。

公開網站由 GitHub Pages 部署；目前主要審核流程使用 Google Sheet 與 Google Apps Script。Cloudflare Worker／D1 曾是未來或 staging 架構，已不再使用：2026-10-01 起前台不再讀取其已核准資料 API，2026-10-03 起前台完全不連 Cloudflare，2026-10-08 起 `cloudflare/` 原始碼已從版本庫移除（git 歷史中仍可取回）。詳見下方「尚未處理的缺口」。

## 工作分工（2026-10-01 起，使用者指定）

目前有兩個工作端同時使用這個 repo：

| 工作端 | 負責 | 可以提交的檔案 |
| --- | --- | --- |
| 設計端 | 前台外觀與互動 | `styles.css`、根目錄 `*.html`／`*.js`、`map-geometry.json`、`docs/` |
| 資料端 | 新增與更正資料、Apps Script 審核台與蒐集後台，經使用者確認後 push | `data/input/`、`data/*.json`、`data/research/`、`apps-script/` |

- 不要提交對方負責的檔案；看到對方範圍的問題（例如政黨欄位不符），回報使用者，由負責的一端處理。
- 提交時只 `git add` 自己範圍的檔案，不要 `git add .`。
- push 前先 `git fetch`，遠端有新提交就先 `git pull --rebase`，避免覆蓋另一端的工作。
- `apps-script/` 審核台由資料端負責並以 clasp 推送（2026-10-02 更正：先前誤寫為設計端）。設計端要改審核台介面時，寫成需求交給資料端。現行規則以根目錄 `AGENTS.md` 為準。

### 跨帳號協作規約（2026-10-02 新增）

為避免資料意義與前台呈現互相覆寫，兩端依下列契約協作：

1. **唯一正式資料來源**：`data/input/*.csv` 是公開網站資料的唯一正式來源；Google Sheet 僅作人工補件、匯入與查核清單，不能反向覆蓋 CSV。
2. **欄位契約**：設計端只能依 CSV 已有欄位顯示，不自行從文字推斷候選人身分或政見性質。資料端如需新增、改名或刪除欄位，必須先在交接訊息明列並等設計端確認。
3. **內容分類**：
   - 同時出現在中選會本屆名冊、且來源是議會「個人頁」時，`提出身分` 可標為「推定現任議員」；這是可操作的推論，不等同議會提供的現任身分保證，因部分議會網站可能保留歷屆頁面。盤點結果寫入 `data/research/councilor-incumbent-source-inventory.csv`（2026-10-02：22 筆推定、6 筆非個人頁不推定）。
   - 有「政見、當選後、未來四年、競選承諾」等可核對用語，才標為「本屆競選政見」。
   - 質詢、提案、要求縣府或爭取經費，標為「現任問政／提案」；不可自動視為本屆選舉承諾。
   - 出席活動、既有建設成果或一般表態，標為「既有施政／活動」，不以候選人政見上架。
   - `candidates.csv` 已有 `proposer_role`、`content_nature`、`role_evidence` 三個正式欄位；設計端應直接依其顯示標籤，不得再從來源標題或內文自行推論。
4. **提交範圍**：資料端只提交資料範圍；設計端只提交前台範圍。文件可在使用者明確要求下更新，但不得夾帶對方工作檔案。任何一端均不得使用 `git add .`。
5. **固定交接訊息**：每次 push 後都回報「commit hash、筆數變化、欄位是否變動、內容分類、待辦／風險」。例如：`4053324｜新增 1 筆｜無欄位變動｜蔡易餘：本屆競選政見｜未載預算與期程`。
6. **開始與結束**：開始前先 `git fetch` 與檢查工作目錄；若遠端已有他端提交，先處理 rebase。結束前只 stage 自己範圍、執行適用驗證、commit、push，再交接。看見對方範圍的問題只回報，不直接修改。

### 雲端 session 的例外（2026-10-23）

這天的工作是在 claude.ai 的雲端 session（Claude Code on the web）做的，與 AGENTS.md 的常規流程有三點不同，**屬一次性例外，不是新規則**：

- 工作分支是系統指派的 `claude/sweet-curie-3o472b`，不是 `main`／`design`／`data-wip`。推這條分支不會部署；上線一律另外快轉合併進 `main` 再推。
- 單一 commit 同時含資料端與設計端的檔案（選舉區對照表、`scripts/build_data.py`、`data/schema.md`，以及 `map.js`、`styles.css`、各 HTML），經使用者同意「當特例處理」，沒有依分工拆開。
- commit 的來源標記寫 `Machine: CloudSession-Claude`。雲端容器沒有 `%COMPUTERNAME%`，也沒有本機的 commit-msg hook，與「標示來源電腦」規則的寫法不同。

另外，雲端容器的網路政策擋掉 `web.cec.gov.tw` 與 `data.gov.tw`，所以中選會公告與圖資都是由使用者下載後上傳到 session，不是 AI 自己抓的。

### 跨帳號的 GitHub 權限（2026-10-23 發現，待決定）

兩台電腦各自登入兩個 Claude 帳號（個人與辦公室），辦公室帳號連接的 GitHub 是 `chunjen-paa`，對本倉庫沒有寫入權，push 會得到 403。待使用者決定：只用 `daniel9202` 推（本機用 per-repo 憑證、雲端只在個人帳號開 session），或把 `chunjen-paa` 加為 collaborator（則 `Machine:` 標記要同時標帳號）。

### 設計端可用的資料介面（2026-10-02）

提交 `68aae0a` 已將下列欄位輸出到 `data/candidates.json`；設計端可直接讀取，無須從來源標題或內文自行判斷：

| 欄位 | 可用值 | 目前筆數 |
| --- | --- | ---: |
| `proposer_role` | `候選人`、`推定現任議員`、`待判定` | 82／22／6 |
| `content_nature` | `本屆競選政見`、`現任議員個人頁內容`、`現任問政／提案` | 82／22／6 |
| `role_evidence` | 對應提出身分的判定依據 | 每筆必填 |

- 「推定現任議員」僅表示同時核對到中選會本屆名冊與議會個人頁，不應顯示為議會官方保證的現任身分。
- 建議前台以 `proposer_role` 顯示「推定現任議員」標籤，以 `content_nature` 顯示內容脈絡；`待判定` 不應套用現任標籤。
- 設計端只需調整前台讀取與顯示，不需改動 CSV 欄位或研究盤點檔。

## 快速開始（換電腦）

```powershell
git clone https://github.com/daniel9202/culture-governance-observer.git "D:\Projects\文化治理觀察站"
cd "D:\Projects\文化治理觀察站"
npm run build
```

需求：Node.js、Python 3。Windows 的 `npm run build` 會優先使用 `py -3`；若沒有 Python Launcher，會再尋找系統 Python 或 `.tools\python\python.exe`。

日常開始前先執行：

```powershell
git status --short --branch
```

只有在工作目錄乾淨時才執行 `git pull --rebase`。不要使用 `git add .`、`git clean -fd` 或 `git reset --hard`。

### 重建 clasp 設定（`.clasp.json`）

`.clasp.json` 在 `.gitignore` 裡、不進版本庫，所以重新 clone 或新開工作目錄（包含設計端的 `git worktree` 目錄）之後都不會有，而且兩個工作目錄不共用，要推審核台的那個目錄自己建一份。

**不要從別台電腦或別的目錄複製**（`AGENTS.md` 規則）：每台電腦自己 `clasp login`、自己建 `.clasp.json`。也不要用 `clasp clone` 代替——它會把 Google 上的程式拉下來覆蓋 `apps-script/`，方向正好相反。

在要推送的工作目錄下：

1. `clasp login --status` 確認已登入；沒有就 `clasp login`。
2. 到 Apps Script 專案的「專案設定」複製指令碼 ID（scriptId）。**不要寫進 git、文件或聊天訊息。**
3. 在該工作目錄的根目錄建 `.clasp.json`：

   ```json
   { "scriptId": "<從專案設定複製>", "rootDir": "apps-script" }
   ```

   `rootDir` 一定要填 `apps-script`。漏掉的話 `clasp push` 會把整個 repo 當成 Apps Script 專案上傳，而 `clasp push` 是整份覆蓋、不合併。
4. `clasp list-deployments`，與下面「審核台部署紀錄」最近一筆對照（現為第 13 版，commit `dae2d99`，BUILD `2026-10-24-2`）。不一致就停下來回報使用者，不要先推。
5. `git pull --rebase`，確認在 `main`（或使用者指定、比 `main` 更新的分支）之後才 `clasp push`。

## 系統與資料流

```text
研究原料／來源
  → Google Sheet「審核資料」（pending → accepted/rejected/split）
  → Google Apps Script 審核台
  → Google Sheet「整合草稿」（draft_ready → published/rework）
  → 正式 CSV：data/input/
  → npm run build（驗證 CSV 並重建 JSON + dist）
  → main 分支 → GitHub Actions → GitHub Pages
```

重要規則：未經人工確認的資料不可公開；候選人個人政見、共同政見、民間訴求與政府統計資料不可混為同一類。

## 目錄與職責

| 位置 | 用途 | 是否手動編輯 |
| --- | --- | --- |
| `data/input/` | 唯一正式資料來源 CSV | 是 |
| `data/*.json` | 前台使用的衍生資料 | 否，透過建置產生 |
| `data/inbox/` | 歷史／暫存的來源收件資料 | 非現行佇列，勿作為新流程依據 |
| `scripts/build_data.py` | CSV 驗證與 JSON 產生 | 維護程式時才改 |
| `scripts/build-site.mjs` | 呼叫資料建置並輸出 `dist/` | 維護程式時才改 |
| 根目錄 `*.html`、`*.js`、`styles.css` | 靜態公開前台 | 是 |
| `apps-script/` | Google Apps Script 審核台（`Code.gs` 後端、`Index.html` 介面） | 是；修改後需另行部署 Apps Script |
| `.github/workflows/` | PR 驗證、main 分支 Pages 部署 | 是 |
| `config/` | 蒐集設定、官方來源與議題標籤 | 是，需審慎查核 |
| `backups/` | 本機備份，現未納入 Git | 保留，不應隨意提交 |
| `dist/` | 可部署網站建置輸出 | 否，忽略檔 |

## 正式資料結構

所有 CSV 的完整欄位定義見 [`data/schema.md`](../data/schema.md)。目前筆數：

| 檔案 | 用途 | 筆數 |
| --- | --- | ---: |
| `candidates.csv` | 候選人文化政見 | 95 |
| `civic_policy_calls.csv` | 民間文化政策訴求 | 4 |
| `governments.csv` | 各縣市年度文化預決算 | 308 |
| `local_cultural_issues.csv` | 地方文化議題 | 4 |
| `pledge_fulfillment.csv` | 政策承諾實現追蹤 | 13 |
| `region_metrics.csv` | 區域文化指標 | 22 |
| `registered_candidates.csv` | 中選會登記參選人名冊（縣市長 81、縣市議員 1,492、縣轄市長 38；轉檔產生） | 1,611 |
| `shared_policy_groups.csv` | 政黨／區域共同政見 | 2 |

資料層級：

```text
data/input/*.csv       人工維護的來源事實與欄位
        ↓ build_data.py（格式、日期、URL、列舉值等驗證）
data/*.json            網頁載入的資料
        ↓ build-site.mjs
dist/                  GitHub Pages 發布內容
```

資料注意事項：

- `topics` 多值以 `|` 分隔；部分來源／更正等多值欄以 `||` 分隔，詳見 schema。
- `office` 目前限定 `縣市長`、`縣市議員`。
- 金額採新臺幣元；政事別文化支出與文化局（處）機關別預決算必須分開。
- `pledge_fulfillment.status` 僅可使用 `fulfilled`、`partial`、`in_progress`、`no_verified_progress`、`not_assessable`。
- JSON 不應直接編輯，即使 Git 顯示它有變更，也應以對應 CSV 和建置結果為準。

## 建置、驗證與部署

```powershell
npm run build
```

此命令先執行 `scripts/build_data.py`，成功後清空並重建 `dist/`，再複製公開前台檔案與資料 JSON。若要交付資料或程式修改，至少應確認此命令通過。

- Pull request 只要涉及 `data/input/**` 或 `scripts/build_data.py`，GitHub Actions 會執行資料驗證。
- 推送至 `main` 會建置 `dist/` 並部署 GitHub Pages。
- 公開前台連結目前為：<https://culturalpolicywatch.tw/>。

## 審核台與外部設定

- Apps Script 使用固定的 Google Sheet；Sheet ID、部署網址、權限及任何憑證不應寫進交接文件、commit 或公開聊天。
- `apps-script/Code.gs` 定義兩張工作表：`審核資料` 與 `整合草稿`，並對審核動作使用 Script Lock 避免多人同時覆寫。
- `config/collector.json` 是候選人／民間訴求蒐集範圍設定；改名單、官方站點或查詢字詞前要先查證。
- Cloudflare 所需的 `ALLOWED_EMAIL`、`INGEST_TOKEN` 等屬部署機密，僅在安全的服務設定中處理。

## 目前 Git 與工作進度（2026-10-02 設計端更新）

分支：`main`，追蹤 `origin/main`，已全部推送。資料端的提交見其交接訊息；設計端 2026-10-01～02 推送的提交如下（舊到新）：

| 提交 | 內容 |
| --- | --- |
| `529c357`～`7904fde` | 10-01 早先：中選會名冊、文化政見地圖上線、名冊檢查與政黨色、停用 Cloudflare 已核准資料 API |
| `6faa915` | 地圖兩級填色（後由 `07ea87d` 取代）、地圖側欄改淺色、全站色票收斂成 paper／surface／tint ＋ ink |
| `abe64ba` | 9 筆縣市長資料（使用者確認）、高虹安政黨「無」→「無黨籍」、金門附圖點座標修正（此後資料改由資料端負責） |
| `76e6cca` | 全站補上 `?v=` 版本參數，修正快取訪客拿到舊 `map.js` |
| `9ec9890` | 地圖議員模式改成每縣市一個總數徽章 |
| `8f45c21` | 首頁卡片滑過效果改成淡沙色底，不用強調色 |
| `5c6165c` | 交接文件：工作分工 |
| `07ea87d` | 地圖改成統一底色，滑過／選取才變色；移除填色圖例與比較表色塊 |
| `711767c` | 前台只算本屆競選政見；「政見實現追蹤」改名「現任追蹤」並新增議員分頁；地圖側欄與議員頁連到議員分頁 |

### 縣轄市長納入收錄（2026-10-26，commit `be06c24`）

2026 同時改選鄉鎮市長，審核佇列裡已經出現縣轄市長的內容（例：竹北市長候選人曾聖凱），但職務欄只有「縣市長／縣市議員／不適用」三種值，AI 只能填成「縣市長」，會讓他被算進新竹縣長的統計。因此新增第三種職務。

- **收錄範圍（使用者指定）**：只收 **14 個縣轄市**的市長——竹北、頭份、苗栗、彰化、員林、南投、斗六、太保、朴子、屏東、宜蘭、花蓮、臺東、馬公。**鄉長、鎮長與市民代表不收**。來源是中選會「115年鄉鎮市長選舉候選人登記彙總表」（7-1.pdf，115.09.07 製表），全表 459 人，取出 38 位。
- **只能用附加模式匯入**：`py -3 scripts/import_cec_registrations.py <PDF 資料夾> --as-of 2026-09-07 --township-only`。主表已依審定公告刪除 10 位不符規定者，**整份重跑會把他們救回來**，所以縣轄市長一律附加寫入，只替換既有的縣轄市長列。
- **名冊的來源變成兩份**：四合一是審定公告（115.10.16），縣轄市長是登記彙總表（115.09.07，**還是登記版**；鄉鎮市長的資格審定由各縣選委會另辦，中選會 10/16 的審定公告不含這一類）。`build_data.py` 原本要求全表共用同一來源，已改成同職務內一致即可；輸出的 JSON 由 `source` 改為 `sources` 陣列，前台的來源註記會列出全部公告。
- **`district` 欄填市名**（例「竹北市」），與縣市長填縣市名、議員填選舉區名的慣例一致。
- **前台兩個會算錯的地方已修**，新增職務時務必檢查同類寫法：
  - `map.js` 的縣市長判斷原本是 `!office.includes('議員')`，縣轄市長會被算進縣市長的圓點與人數；已改為精確比對。**地圖不收縣轄市長**——縣轄市在縣以下，底圖只到縣市層級，沒有對應範圍。
  - `region.js` 的議員人數原本是「不是縣市長的都算」，同樣會誤算；已改為精確比對，並在有資料時另列縣轄市長。
- **縣轄市長併進「縣市長政見」頁**，不另開分頁（14 個市、資料量少），卡片以既有的職務標籤區分。
- **審核台已加入第四個職務選項**（BUILD `2026-10-26-1`）：`google_review_pipeline.py` 的 schema enum、`Index.html` 的下拉與 `Code.gs` 的 `OFFICE_VALUES`／`OFFICE_ALIASES` 都加了「縣轄市長」，AI 提示詞也列出 14 個縣轄市並說明鄉鎮長不收錄。「市長→縣市長」是整串比對，不會吃掉「竹北市長」，但這類寫法本來也對不到任何選項，所以另加一條 14 市市名的比對（`COUNTY_CITY_MAYOR`，`Code.gs` 與 `Index.html` 各一份、要同步）。
- **已部署**：2026-10-26 由 HPDAN 推送並建立第 14 版，正式部署已改指第 14 版（見「審核台部署紀錄」）。審核資料第 548 列（曾聖凱）在測試部署上的職務下拉已正確顯示「縣轄市長」，儲存時不再被職務驗證擋下；Sheet 內該列職務欄的實際值未回查。

### 蒐集佇列大掃除（2026-10-25，commit `0b81022`）

「審核資料」有 1,153 列、670 筆待審，其中 **582 筆（87%）的來源網址是 `news.google.com` 轉址**，AI 取不到正文，278 筆從未分析、54 筆標為 error。這批佔了整個佇列的多數，是當時真正的瓶頸。

- **轉址解法**：HTTP 跟隨轉址 0／5、Base64 解碼 0／5（內容是 protobuf，無明文網址），**`batchexecute` 介面 5／5 成功**，最終 582 筆解開 581 筆（唯一失敗是第 1045 列）。解析紀錄在 `data/research/google_news_url_resolution.json`，工具在 `scripts/google_news_urls.py`、`scripts/repair_google_news_urls.py`、`scripts/resolve_pending_google_news_urls.py`。
- **根治**：`collect_candidates.py` 改為在寫入 inbox 之前就解析 Google News RSS 的連結，解析失敗則警告並略過，不留半成品。**不要退回舊版**，否則下一批又會卡住。
- **inbox 344 筆改為 `superseded`**：Sheet 的網址改寫後，inbox 裡舊的 Google News 列若維持 `pending`，下次跑一般模式會因為比對不到而把它們當成新資料 append，憑空多出 344 筆重複列。候選人 270 筆、民間 74 筆已改狀態，`pending` 中已無 Google News 網址。
- **Sheet 驅動的重抓模式**：`google_review_pipeline.py --reanalyze [--limit N] [--rows ...]`。原本的流程是 inbox 驅動，只走訪 `data/inbox/*.csv` 裡 `pending` 的列；但 Sheet 有 1,153 列、inbox 只有 431 列，當時 670 筆待審中只有 54 筆在 inbox 是 pending，其餘都是 pipeline 永遠碰不到的孤兒。重抓模式直接走訪 Sheet 上「待審且 AI摘要為空」的列，只覆寫既有列、不新增。
- **重抓的防呆**（缺了會寫出看似完成、實為編造的資料）：網域是 `news.google.com`、正文少於 200 字、或含入口頁特徵時，一律不呼叫 OpenAI，標 `error` 並清空 I:Q。先前有 92 筆是「狀態 complete 但內容由標題編造」，已清除重做。
- **提示詞**（`98e7669` 與 `06a9946`）：原文若列出具體項目要逐一寫出、具體主張以 `||` 分隔、含預算與期程的句子不得省略；**一則報導含兩位以上候選人時只寫主要對象，並在 `AI判斷理由` 開頭標「本則另含：○○」**提醒使用拆分功能。最後一條是實測發現的：柯志恩與賴瑞隆的客家政策原本被合併在同一列。
- **全量重抓結果**：547 筆目標，`complete` 523、`error` 24（SSL 9、403 6、正文防呆 6、逾時 1、404 1、網址未解析 1）。這 24 筆屬對方網站問題，繞過的投報率低，建議人工開連結處理。
- **批次拒絕 122 筆**（只改 Sheet，不進 git）：重複 117、非政策 5。重複的判準是「同資料類型＋同縣市＋同候選人」再比摘要／標題／政策主張的相似度，保留順序為官方第一手 → 中央社 → 原生媒體 → 地方媒體 → 聚合轉載。**同一個非新聞網域的多頁不算重複**（候選人官網的不同頁面是不同政見，沈伯洋、蘇巧慧、江啟臣各有一組曾被誤判）。非政策的 5 筆是法務部矯正署的展覽報導，被 AI 判成民間政策訴求。
- 處理後待審 548 筆。其中「公民政策倡議」27 筆**沒有發布路徑**：`publish_google_reviews.py` 只認「候選人政見」與「民間政策訴求」，第三種類型核准了也不會寫進任何 CSV。要接通需補寫入 `local_cultural_issues.csv` 的分支，以及 `issue_type`、`title` 兩個 Sheet 沒有的欄位。

### 蒐集與分析管線大修（2026-10-26）

同一天修掉七個問題，其中兩個會**靜默掉資料**，而且程式會回報成功。

| commit | 問題 |
| --- | --- |
| `9732fdd` | `collect_candidates.py` 把 `resolution_error` 一起塞進 row，但 `csv.DictWriter` 的欄位清單沒有這一欄，只要有新列要寫就丟 `ValueError`，整份 inbox 寫不出來。 |
| `4240371` | `google_review_pipeline.py` 用 `ws.append_rows()` 寫 Sheet。這張工作表有大量預先格式化的空白列，append API 判斷表格結尾會出錯，**回報成功、列數增加，但資料沒有落在任何一列**；程式照樣印 `appended=130`，實際一列都沒進去。改為自算最後一列有網址的資料列、寫固定範圍、寫完讀回 G 欄驗證，對不上就以非零結束。同一筆也補上一般模式原本沒填的 U/V/X。 |
| `b369daa` | 一般模式原本全部分析完才寫一次，中途失敗整輪白跑（當天因此損失 130 列的分析）。改為每 `--chunk` 列（預設 20）寫一次並印列號。同時新增 `--force`：換過提示詞後重跑已有摘要的列。 |
| `9935149` | AI 分析改輸出結構化欄位，整併改在入庫前完成（見下節）。 |
| `baa0612` | `topics` 為空時會退回舊的自由字串 `category`，把 `candidate` 寫進 AI分類欄。移除 `category`；新增 `nature` 區分競選政見與現任施政成果；`event_key` 留空時由程式補。 |
| `44d6770` | `--force` 之後「摘要已填」不再是排除條件，只靠 `--limit` 每次都挑到同一批前 N 列、反覆覆蓋。新增 `--offset`，`--rows` 支援區間。 |
| `18cf6cb` | 匯出的 `matched` 在挑滿 `--limit` 後就停，總數被低估（回報 24、實際 206）。匯出正文上限 3000→8000 字並可用 `--body-limit` 調整；3000 字會切掉報導後段的政見（當天列 1419 重做後才出現文化主張）。 |

另有 `append_rows` 時代留下的殘骸：第 1605 列整筆資料從 A 欄被推到 X 欄（位移 23 欄），當天清空。掃描確認只有這一列。

### AI 分析的結構化 schema（2026-10-26，`9935149`、`baa0612`、`4b59eb1`）

舊 schema 只給一串 `policy_or_request`，記者的敘事句、候選人的主張與政見名稱混在同一句，同一場發布會的多則報導各寫一次，整併只能事後人工做——2026-10-25 那批 220 列併成 81 列，成本幾乎都在這裡。

新增欄位：`policy_title`、`policy_argument`、`concrete_proposals`（陣列）、`source_sentences`（逐項原文整句，供審核對照）、`topics`（從 `config/topic_categories.csv` 出現兩次以上的 62 個標籤選，不得自創）、`event_key`（同一場發布會的不同報導要得到相同值）、`nature`（本屆競選政見／現任施政成果／其他）。

提示詞新增：不得輸出報導敘事句、非文化主張不列入、`source_sentences` 與 `concrete_proposals` 等長、不得為湊分點拆句、`event_key` 不得帶日期。

**Sheet 的 A:T 是審核台的欄位契約（`Code.gs` 會驗證），完全沒動。** 新欄位寫在 **AA:AE**：政見名稱、政策論述、分組鍵、原文對照、內容性質，標題列由程式補一次。AI分類欄改放 `topics`、政策主張欄改放 `concrete_proposals`。審核台看不到 AA:AE——審到「摘要有內容但政策主張空白」的列時，那多半是 `nature＝現任施政成果`，內容在政策論述欄。

### 不經 OpenAI API 的分析路徑（2026-10-26，`c01615f`）

2026-10-26 兩天內 API 呼叫逾 242 次，大半是重跑。Codex 能自己產結構化 JSON，用的是它自己的模型額度，所以把管線切成三段：

```text
--export-pending FILE   挑出待分析的列，連同正文（走快取不重抓）寫成 JSONL，
                        同時產生同名的 .prompt.md（由 analysis_prompt() 產生，
                        與 API 版本同一份規則）
→ 由 Codex 讀 JSONL 與 prompt.md，產出結果 JSONL
--import-results FILE   先全部驗證再寫回 Sheet，有一列不合格就整批不寫
```

驗證項目：必填欄位、`concrete_proposals` 與 `source_sentences` 等長、`topics` 在固定清單內、`office` 與 `nature` 在列舉值內、`row` 在工作表範圍內。兩個模式都不建立 OpenAI client，不需要 `OPENAI_API_KEY`。

另加本機快取 `tmp/pipeline-cache/`（不進版本庫）：`article` 以網址為鍵存正文，`analysis` 以提示詞版本＋資料類型＋網址＋正文雜湊為鍵存模型輸出。改提示詞時把 `PROMPT_VERSION` 進版，快取自然失效。

**2026-10-26 第一輪結果**：206 列全部用新 schema 重跑，零 API 呼叫。內容性質分佈為本屆競選政見 62、現任施政成果 15、其他 129（全部主張空白、全部標「AI 建議排除」）。分組鍵有 107 列帶日期，180 組中 162 組只有一列，`event_key` 當時形同失效，已於 `4b59eb1` 修正，該批不重跑、整併時另行處理。

### 審核台部署紀錄

| 日期 | commit | BUILD | 動作 | 備註 |
| --- | --- | --- | --- | --- |
| 2026-09-24 | — | — | 建立第 11 版並指向正式部署 | 長期停留於此版；不含 `b1a56f5`（準備上架工作區／審核後只移除單卡）與 `dadb27c`（人工備註篩選）。該部署的說明寫「審核後立即移除卡片」，描述的是意圖而非內容。 |
| 2026-10-07 | `460b90e` | — | clasp push 至測試部署（@HEAD） | 正式部署未動。 |
| 2026-10-24 | `7767270` | `2026-10-24-1` | 建立第 12 版，既有正式部署改指第 12 版 | 未新增部署，正式網址不變；測試部署仍為 @HEAD。出問題可把同一個部署指回 `-V 11`，舊版本不要刪。 |
| 2026-10-24 | `dae2d99` | `2026-10-24-2` | 建立第 13 版，既有正式部署改指第 13 版 | 修正第 12 版的職務驗證：拒絕與退回待審核不再被擋，舊寫法（議員／市議員／市長等）自動對應，對應不到的在下拉顯示原值。未新增部署，正式網址不變；測試部署仍為 @HEAD。出問題可指回 `-V 12`。 |
| 2026-10-26 | `839a7c9` | `2026-10-26-1` | 建立第 14 版，既有正式部署改指第 14 版 | 職務加入第四個選項「縣轄市長」，並以 `COUNTY_CITY_MAYOR` 把 14 個縣轄市的「○○市長」對應過去。審核台程式來自 `551c5a9`，推送時的工作樹為 `839a7c9`；由 HPDAN 推送。未新增部署，正式網址不變；測試部署仍為 @HEAD。出問題可指回 `-V 13`，舊版本不要刪。 |
| 2026-11-14 | `8696852` | `2026-11-14-1` | clasp push 至測試部署（@HEAD） | 新增「比對與發布」分頁、拿掉「準備上架」與整合稿流程（需求見 `docs/REVIEW-CONSOLE-COMPARE.md`）；新欄位 AR:AV 在第一次核准時才寫入欄名。分支 `review-compare`，尚未進 beta。含 BUILD `2026-11-05-1` 的前台網址修正。由 HPDAN-Claude 推送。正式部署仍為第 14 版。新增 UrlFetchApp（讀 GitHub beta 的 candidates.json），開測試網址時需重新授權。 |

| 2026-11-15 | `41d4362` | `2026-11-15-1` | clasp push 至測試部署（@HEAD） | 「審核資料」已轉成表格，審核狀態欄是有類型欄位，程式設定下拉驗證會失敗並擋下核准；改為失敗時略過，狀態照樣寫入。分支 `review-compare`，尚未進 beta。由 HPDAN-Claude 推送。正式部署仍為第 14 版。 |
| 2026-11-15 | `2c67748` | `2026-11-15-2` | clasp push 至測試部署（@HEAD） | 比對核准改為逐欄寫入，失敗時錯誤訊息指出欄名與欄號；審核狀態最後才寫，中途失敗不會留下內容不完整的 ready_to_write。用於查出表格中哪個有類型欄位拒絕寫入。分支 `review-compare`。由 HPDAN-Claude 推送。正式部署仍為第 14 版。 |
| 2026-12-23 | `66a1cbc` | `2026-12-23-2` | clasp push 至測試部署（@HEAD） | 新增內容指紋存檔保護、目的資料表（AW 欄，第一次比對核准時建立）、批次核對、複核與回報；寫入前先補足 Sheet 格線。推送前線上版本與 `2c67748` 相同，推送後抓回核對三個檔案一致。整份 Sheet 已先備份成 xlsx，放在 HPDAN 的 `backups/`（不進 git）。分支 `review-pipeline`，尚未進 beta。由 HPDAN-Claude 推送。正式部署仍為第 14 版。尚未用真實 Sheet 實測。 |
| 2026-12-23 | `1d7c371` | `2026-12-23-4` | clasp push 至測試部署（@HEAD） | 切分頁立即顯示、背景更新；比對頁送出前由程式檢查名冊、原文、日期與重複（規則見 `docs/REVIEW-CONSOLE-PIPELINE.md`）；沒有原文時不再顯示為照貼。推送前線上版本與 `66a1cbc` 相同，推送後抓回核對三個檔案一致。分支 `review-pipeline`，尚未進 beta。由 HPDAN-Claude 推送。正式部署仍為第 14 版。尚未用真實 Sheet 實測。 |
**第 14 版的已知小問題**：頁首只顯示「版本 2026-10-26-1」，少了「｜測試部署」或「｜正式部署」。`Index.html` 是拿 `ScriptApp.getService().getUrl()` 的結尾與瀏覽器網址列的結尾比對，兩者同為 `/dev` 或同為 `/exec` 才標示；實測從 `/dev` 開啟時該 API 回的是 `/exec`，比對不上就留白。版本號本身正確，不影響功能，下次改審核台時一併修。

第 12 版的內容：`Index.html` 由「1 個基底 ＋ 3 層覆寫 ＋ `doGet()` 注入」壓成單層；頁首顯示 BUILD 與部署別；清單改為分頁並顯示「顯示 N／共 M」；審核後就地更新統計與移除單卡；加收集時間排序；職務改下拉（縣市長／縣市議員／不適用），資料類型為民間政策訴求時標籤改「提出者身分」；`getDashboard` 改讀三段指定範圍而非全表 `getDataRange()`；`scripts/google_review_pipeline.py` 的 AI schema `office` 由自由字串改為 enum。

**尚未合併或未追蹤的項目：**

| 狀態 | 檔案 | 判讀 |
| --- | --- | --- |
| 已上線（2026-10-24；main commit `7767270`，第 12 版） | `apps-script/Code.gs`、`apps-script/Index.html` | 「準備上架」工作區、人工備註篩選、統計卡片「全部」標籤連同本次重寫一併進入正式部署，見上方部署紀錄。 |
| 未追蹤 | `backups/` | 含 `cloudflare-d1-20260914/` 的 D1 schema 與資料快照。視為本機備份，在確認資料敏感性與需求前不要加入版本庫。 |

前台資源版本參數（改檔時要同步更新各 HTML）：`styles.css?v=20261002-9`；`nav.js` 為 `20261003-1`；`public-candidates.js`、`map.js`、`candidate-list.js`、`app.js`、`fulfillment.js` 為 `20261002-8`。

## 文化政見地圖（2026-10-01 上線）

頁面：`map.html`（導覽列「文化政見地圖」，首頁入口區最上方有橫幅卡片）。

- **底圖**：內政部國土測繪中心「直轄市、縣市界線」（COUNTY_MOI_1140318，<https://data.gov.tw/dataset/7442>）。原始 shapefile 放在 `tmp/admin-map/source/`（已被 `.gitignore` 忽略）；以 `py -3 scripts/build_map_geometry.py` 產生 `map-geometry.json`（約 54 KB，需提交）。
- **外島規則（使用者指定）**：只畫澎湖本島（含相連的白沙、西嶼）、大小金門、馬祖南北竿，三者都放在左側放大附圖框；其他外島（龜山島、綠島、蘭嶼、小琉球、望安、七美、烏坵、莒光、東引等）不畫。北竿刻意往南竿平移縮短間距（示意，非實際距離），頁面註記已說明。
- **統計口徑**：沿用 `public-candidates.js` 的 `loadCandidateDataset()` + `groupCandidateRecords()`，與縣市長／議員頁一致；候選人以「縣市＋職務＋姓名」去重。議員含區域共同政見連署者（例：新竹市 7 位民眾黨議員候選人）。
- **參選人數**：取自中選會登記名冊（`data/registered_candidates.json`）。直轄市長／直轄市議員分別併入「縣市長」「縣市議員」。比對規則：名冊姓名等於或以本站姓名開頭（名冊可能附原住民族傳統名字）。
- **互動（2026-10-02 現況）**：
  - 縣市長／議員切換。縣市一律同一個暖灰底 `#e6e2d7`；滑鼠移過的縣市變淡灰紫 `#dcd6ea`，選取中的縣市為灰紫 `#c3bbd6` 加墨色外框。不再用填色表示「有沒有人提出」——使用者判斷各縣市最終都會補齊資料，填色只用來凸顯目前位置。
  - 縣市長模式：一位候選人一個圓點，顏色＝政黨。議員模式：每縣市一個墨色數字徽章（`countBadge()`），不分政黨，因為各黨人數差異多半反映收錄進度。
  - 點選縣市看側欄（登記人數、已提出者、未收錄的縣市長參選人姓名）；側欄底部有「此縣市另有 N 位○○候選人」及「本縣市另有 N 位議員的任內文化問政紀錄（非本屆政見）」連結。
  - 滑鼠移過顯示提示框；比較表每格有「已提出／登記」比例；下方政黨長條圖為全國合計，保留。
- **2026-10-10 邊線修正**：滑過與選取的外框改畫在所有縣市上面一層（`.county-outline-hover`、`.county-outline-active`），避免後畫的相鄰縣市蓋住一半外框、邊線粗細不一（`55ce7f7`）。
- **設計端備忘（2026-10-10 使用者指定，待做）**：縣市長模式下，**現任縣市長登記參選連任的縣市改用另一個底色**；該縣市候選人都不是現任者就維持現狀（暖灰底）。需要資料端先提供「誰是現任縣市長、有沒有登記連任」的欄位（前台不得自行推斷身分，見 AGENTS.md 欄位契約），再加圖例說明。
- **數字**：會隨資料端更新變動，以線上頁面為準，不再在此維護逐縣市表格。2026-10-02 `711767c` 時為縣市長 31/81 位、議員 43/1,502 位（只算本屆競選政見）、21/22 縣市有人提出（澎湖目前只有現任議員內容）。

### 議員選舉區與圖資流程（2026-10-23 上線）

選舉區劃分依中選會 115 年 8 月 20 日公告（中選務字第1153150253號，<https://web.cec.gov.tw/central/article/63625>），全國 221 個議員選舉區。

| 用途 | 原始圖資／檔案 | 解壓或存放位置 | 腳本 | 產出（須提交） |
| --- | --- | --- | --- | --- |
| 縣市底圖 | 直轄市、縣市界線 COUNTY_MOI_1140318（<https://data.gov.tw/dataset/7442>） | `tmp/admin-map/source/` | `scripts/build_map_geometry.py` | `map-geometry.json` |
| 選舉區範圍對照 | 中選會選舉區劃分公告 PDF | 任意資料夾（傳給腳本） | `scripts/import_cec_districts.py <PDF> --as-of 2026-08-20` | `config/election_districts.csv` → `data/election_districts.json` |
| 選舉區界線 | 鄉鎮市區界線 TOWN_MOI_1140318（<https://data.gov.tw/dataset/7441>） | `tmp/admin-map/town/` | `scripts/build_district_geometry.py` | `district-geometry.json` |
| 新竹市與竹北市的選舉區 | 村里界圖 VILLAGE_NLSC_1150817（<https://data.gov.tw/dataset/7438>） | `tmp/admin-map/village/` | 同上 | 同上 |

- `tmp/` 已被 `.gitignore` 忽略，**原始 shapefile 與 PDF 都不進版本庫**，換電腦要重新下載。
- 鄉鎮市區那份壓縮檔另含 `Town_Majia_Sanhe`（屏東瑪家鄉三和村飛地），不要放進 `tmp/admin-map/town/`，腳本是用 `glob("*.shp")` 取第一個檔。
- 選舉區界線的作法：把同一選舉區內部、被兩個鄉鎮市區（或村里）共用的邊去掉，剩下的邊接成外框，所以是真正的合併輪廓。投影與離島附圖沿用 `build_map_geometry.py`，可直接疊在縣市底圖上。
- **221 區中有 155 個有圖形**。沒有圖形的：60 個原住民選舉區（依身分別劃分、範圍與區域選舉區重疊，畫不成互斥的面，改用圖層切換以人數徽章呈現）、6 個所屬離島未繪入底圖（屏東第7 琉球鄉、臺東第6 綠島鄉、澎湖第5 望安、第6 七美、連江第3 莒光、第4 東引）。
- 外島不能用面積門檻排除（琉球鄉 22 px²、永和區 22.7 px²，一樣大），改為判斷圖形是否落在縣市底圖已繪出的範圍內。
- 新竹市與竹北市的「未編定村里」（軍事用地）不屬於任何選舉區，公告也沒列，圖上留空。
- 若沒有放村里圖資，新竹市 5 區與新竹縣第1、2選舉區會退回整個鄉鎮市區、共用一塊並標記 `approximate`，不是錯誤呈現。

### 中選會登記名冊

- 來源：<https://web.cec.gov.tw/central/article/64709>（115.09.07 製表）；新聞稿 <https://web.cec.gov.tw/central/article/64711>。解析筆數與新聞稿一致：直轄市長 23、直轄市議員 610、縣（市）長 58、縣（市）議員 892。
- 2026-10-01 已取得使用者同意並下載 1-1、2-1、3-1、4-1 四份 PDF（存於當時 session 的暫存資料夾，未進版本庫）。更新時重新下載後執行：`py -3 scripts/import_cec_registrations.py <PDF 資料夾> --as-of YYYY-MM-DD`（需 `pdfplumber`；腳本會檢查筆數）。
- **已更正（2026-10-01，使用者確認以中選會為準）**：政黨欄位一律以中選會登記名冊的「推薦之政黨」為準。林筱薇（臺北市第7選舉區，登記為「林筱薇IcyangTamana」）原標小民參政歐巴桑聯盟，她是該黨發言人，但不是該黨推薦的候選人；薛兆基（高雄市第4選舉區）原標「台灣前進」，那是小黨與無黨籍候選人的聯合，不是政黨。兩人都改成「無黨籍」，`correction_log` 有記錄。其餘 29 位候選人的政黨與中選會一致。地圖的政黨色表也已移除「台灣前進」。
- **已更新（2026-10-23，`4b53d50`）**：中選會 10/16 公告候選人資格審定結果（<https://web.cec.gov.tw/central/article/65213>），直轄市議員與縣（市）議員各有 5 人不符規定，共 10 人。該公告只列不符規定者、不是完整名冊，所以**不重跑轉檔**，而是直接從 `data/input/registered_candidates.csv` 刪除這 10 筆，全表的 `source_title`／`source_url`／`as_of` 改為審定公告；不記不符規定的事由。議員 1,502→1,492，縣市長 81 不變。**重跑 `import_cec_registrations.py` 會依 9/7 名冊把這 10 人還原**，腳本開頭已加警語。這 10 人都沒有收錄文化政見，`candidates.csv` 未受影響。
- 已移除先前暫用的 `config/collector.json` 追蹤名單邏輯（建置也不再複製該檔）。

### 候選人資料的自動檢查（2026-10-01 新增）

`scripts/build_data.py` 的 `check_against_registration()` 會在每次 `npm run build`（本機發布前、`pages.yml` 部署前、`validate-data.yml` 的 PR 驗證）比對中選會名冊：

- **錯誤**：縣市寫法、職務、政黨和中選會不符。
- **警告**：名冊找不到該候選人，或比對到多人。在 GitHub Actions 會以 annotation 顯示。

細節寫在 `docs/LOCAL-AI-REVIEW-AUTOMATION.md` 第 6 點。政黨色集中在 `config/party_colors.json`：`build_data.py` 會檢查色碼，輸出 `data/party_colors.json` 給地圖用。設定檔裡沒有的政黨，地圖一律顯示成「其他政黨」，建置時會跳警告。2026-10-01 與使用者確認的規則如下：

- 顏色以英文維基百科 Module:Political party 的政黨色為準。民眾黨用 `#28C7C7`，國民黨用 `#000099`。
- 無黨籍畫成空心圈，避免和民眾黨的青色搞混。
- 歐巴桑聯盟依使用者指定，沿用粉紅 `#D6478A`。
- 時代力量、新黨顏色偏淺，加深色外框。
- 尚未設定顏色的政黨，新增前要先和使用者討論：
  - 綠黨、台灣工黨、台灣麻將最大黨：顏色是綠色系，和民進黨相近
  - 社民黨：粉紅色，和歐巴桑聯盟相近
  - 勞動黨：維基只寫 red，沒有色碼
  - 其他小黨：沒有公認的政黨色

尚未處理的缺口：
- Apps Script 審核台與「整合草稿」沒有名冊檢查，錯誤要等建置時才會發現。可以讓 Apps Script 用 `UrlFetchApp` 讀線上的 `data/registered_candidates.json`，在審核卡片上提示，但需要另外部署 Apps Script，並在實際環境測試。
- 2026-10-01 已移除前台讀取 Cloudflare 已核准資料的程式碼，經使用者同意；移除前確認兩個 API 都是 0 筆：`public-candidates.js` 的 `/api/public/candidates`、`civic.js` 的 `/api/public/civic-calls`。`updates.js` 只用來插入 Cloudflare 資料，而且本來就沒列在建置清單裡，已一併刪除。現在前台只讀經過 `build_data.py` 驗證的 JSON。
- 2026-10-03 依使用者指示移除前台剩下的 Cloudflare 相依：`nav.js` 的匿名造訪統計（`/api/public/visit`）、各頁 CSP `connect-src` 裡的 Worker 網址、首頁「人工查核 ↗」連結，並刪除 `review.html`、`review.js`、`review-api.js`（建置清單同步移除）。原本的造訪統計只寫進 Cloudflare D1，從未接到 Apps Script 或任何使用者看得到的介面，移除沒有實際損失；目前網站沒有造訪統計。`review.html` 當時是一個轉址到 Google Apps Script 審核台的頁面，等於把審核台的部署網址公開在網站上，移除後已不再出現（git 歷史中仍有）。
- 2026-10-08 依使用者指示移除 `cloudflare/` 資料夾（Worker 與 ingest 原始碼、wrangler 設定、schema 與 migration；git 歷史中仍可取回）。移除前已確認前台沒有任何相依：各頁 CSP 都是 `connect-src 'self'`，建置清單（`scripts/build-site.mjs`）與 GitHub Actions 都沒有引用。
- Cloudflare 帳號上的 Worker（`culture-review-api-staging`、`culture-review-ingest-staging`）與 D1 資料庫（`culture-governance-review`）**還在**，需使用者自行在 Cloudflare 後台停用或刪除，並清掉 `ALLOWED_EMAIL`、`INGEST_TOKEN` 兩個 Worker secret。`review_events`、`review_items` 已有本機快照（`backups/cloudflare-d1-20260914/`，10-04 更新）；`traffic_visits`（匿名造訪統計）**沒有備份**，刪除 D1 就會消失，該表從未接到任何使用者看得到的介面。

### 地圖相關的提交建議

設計端只提交前台檔案，不碰 `apps-script/` 與 `backups/`；`data/*.json` 等建置產物由資料端提交（見「工作分工」）。提交前再跑一次 `npm run build`，並確認沒有把建置重產的 `data/` 檔案一起 stage。

## 待辦（2026-10-29 新增）

- [ ] **部署審核台 BUILD `2026-11-05-1`**（2026-11-05 新增）：只改了「前往公開前台」按鈕的網址，舊網址會自動轉址所以不急，可以等下次改審核台時一起部署。部署後記到「審核台部署紀錄」。
- [ ] **資料蒐集移到 AI 雲端環境**：雲端 secrets 設 `GOOGLE_SERVICE_ACCOUNT_JSON`、`GOOGLE_REVIEW_SPREADSHEET_ID`；setup 跑 `pip install -r requirements-automation.txt`；每輪依序跑 `collect_candidates.py` → `google_review_pipeline.py --append-pending` → `--export-pending` → 雲端 AI 分析 → `--import-results`。開始前要先處理：
  - `google_review_pipeline.py` 的裝置欄寫死 `{COMPUTERNAME 或 HOSTNAME}-Codex`，雲端會變成隨機主機名，要改成可以用環境變數指定（例：`CLOUD-Claude`）。
  - `tmp/pipeline-cache/` 在雲端不會保留，每輪都會重抓正文。
  - 雲端不推 `main`，只推備份分支；核准、寫入 CSV、push 仍照現行流程。（AGENTS.md「只在 Danasus 做」的限制已於 2026-10-29 取消；雲端的裝置欄填 `CLOUD-<AI>`。）
- [ ] **向中選會取得候選人號次**：號次抽籤公告出來後，補進登記名冊資料。`import_cec_registrations.py` 會依 9/7 名冊還原 10/16 已刪除的 10 人，不要直接重跑，要另外處理。欄位新增前要先列出來，等設計端確認。
- [ ] **檢視類別標籤的分類是否合理**（2026-10-30 使用者列為待辦）：候選人頁與地圖只保留類別標籤（`topics` 欄經 `config/topic_categories.csv` 歸成大類）。要看的是：各筆的 `topics` 是否貼切、小類歸到哪個大類是否合理、同一人合併後前 6 個標籤能否代表整體。同日已移除候選人頁的「政見名稱標籤」（`policy_title` 原文標題，來源標題不統一）與地圖卡名字下方的第一筆摘要；`policy_title` 欄位仍留在 CSV，只是前台不顯示。若之後要在地圖放候選人層級的一句歸納（例：「涵蓋原民、客家、文化觀光」），需新增候選人層級欄位，由人工或 AI 歸納，並先和設計端確認欄位。

## 建議續作順序（2026-10-01 晚間）

### 使用者指定的下一步：文化政見地圖（優先）

**A. 改行政區（縣市）填色——已完成（2026-10-01），2026-10-02 再改**
- **10-02 現況（`07ea87d`）**：資料補齊後 22 縣市幾乎都上色，兩級填色失去區辨力；使用者決定改成統一底色，只用滑過與選取凸顯目前位置（色碼見上方「文化政見地圖」）。`fillLevel`、`.fill-0`／`.fill-1`、填色圖例與比較表色塊都已移除。以下為 10-01 的紀錄。
- 使用者決定改成「有／沒有」兩級：`.fill-0` 尚未收錄 `#e1ddd2`、`.fill-1` 已有候選人提出 `#c3bbd6`（灰紫）。`map.js` 的 `fillLevel` 只回傳 0 或 1；圖例與頁首說明文字同步改。
- 選灰紫的理由：主要政黨沒有紫色系，政黨圓點不撞色；萊姆（撞民進黨綠、時力／新黨黃）與暖石灰（和網站紙色太接近）都被否決。唯一相近的是「其他政黨」`#7D6F8F`。
- 地圖右側欄 `.map-detail` 從墨黑改成淺色（卡片底、墨色字、橘色小標）；「查看完整政見」按鈕維持萊姆，使用者看過墨黑／深紫／淡萊姆／外框四個方案，暫不更動。

**全站配色統一——已完成（2026-10-01）**
- `styles.css` 的 `:root` 新增 `--surface:#fdfcf9`（卡片、面板）與 `--tint:#e7e4d9`（統計區、註記卡、長條圖軌道）；`--paper:#f2f0e8` 為頁面底，也用於卡片內嵌區塊（政策層、共同政見）。舊的 `#faf9f4`、`#f4f3ed`、`#f4f0e7`、`#e5e2d7`、`#fff` 背景都已併入這三階。
- 深色只留 `--ink #151712`（頁首、手機選單、地圖提示框）；`--dark` 改成同值，`#1b1d18`、`#22241f` 已不再使用。
- 單一縣市頁的施政卡、財政圖表、`.section-dark`、首頁地圖入口卡都改成淺底；圖表系列 1 從萊姆改成墨色，系列 2 維持橘色。
- 新增元件時請用 `var(--paper)`／`var(--surface)`／`var(--tint)`，不要再寫死米白色碼；深色區塊需先和使用者確認。
- `--white` 仍保留，只用在深色底上的文字顏色。
- **改 `styles.css` 或前台 JS 時，記得同步更新各 HTML 引用的 `?v=` 版本參數**（目前版本見「目前 Git 與工作進度」）。否則有快取的訪客會拿到舊檔：2026-10-01 曾因此讓舊 `map.js` 搭配新 CSS，在 `abe64ba` 之後才補上版本參數。

**B. 縣市議員模式的圓點數量會爆炸——已完成（2026-10-01）**
- 使用者選「單一數字標記」：議員模式每縣市一個墨色徽章（`map.js` 的 `countBadge()`），不分政黨；圖例改成文字說明。縣市長模式維持一人一點。
- 理由（使用者）：依政黨合併會在個別縣市呈現各黨人數差異，但差異多半來自本站收錄進度，數字會被誤讀。
- 頁面下方的政黨長條圖保留，因為它是全國合計、不按個別縣市比較。
- 以下為原始方案紀錄。

**（原紀錄）B. 縣市議員模式的圓點數量會爆炸**
- 現況（`map.js` 的 `dots()`）：每位候選人畫一個點，排成一列，間距 13px。新竹市目前已經有 7 個點，一路延伸到海上；各縣市議員登記人數多達 14～112 位，收錄變多之後會畫不下。
- 要先和使用者確認改成哪一種畫法：
  1. **依政黨合併**：每個政黨一個點，點裡或點旁標人數，例如「民眾黨 7」。點的大小可以依人數放大。
  2. **單一數字標記**：縣市上只放一個總數徽章，例如「12」。政黨組成改看提示框和側欄。
  3. **縣市長維持一人一點，議員才合併**：縣市長每縣市最多 7 人，一人一點還畫得下。
- 不論選哪一種，提示框、側欄、比較表都已經有完整名單，地圖上只要能看出「多少人、哪些政黨」就夠了。
- 比較表的議員欄也是一人一個小方塊，人數多時會很長。可以一起改成依政黨合併，再加上「展開全部」。

**C. 2026-10-01 新增 9 筆縣市長資料——已上線**
- 使用者確認後發布 `data/input/candidates.csv` 新增的 9 筆縣市長（沈伯洋、蘇巧慧、高虹安、陳玉珍、黃世杰、張啓楷、吳宗憲、林國漳、温世政）。
- 高虹安（新竹市）政黨原填「無」，已改成「無黨籍」。`build_data.py` 比對名冊時把「無」視同無黨籍所以不會報錯，但 JSON 會原樣輸出「無」，地圖就把它當成色表外的政黨。新資料一律填「無黨籍」。
- 金門縣附圖的圓點座標原為 y=314（落在澎湖框內），已改到金門框左下角 y=236。
- `data/research/` 的研究檔後來由設計端（3 個縣市長檔，`f244c86`）與資料端（議員檔）分別提交；之後 `data/` 一律由資料端處理。

**D. 只算本屆競選政見、新增「現任追蹤」議員分頁——已上線（2026-10-02，`711767c`）**
- **篩選位置**：`public-candidates.js` 的 `loadCandidateDataset()`。`records` 只保留 `content_nature` 為 `本屆競選政見` 的資料；其餘（`現任議員個人頁內容`、`現任問政／提案`）放在 `incumbent_records`。所有讀候選人資料的頁面（首頁、地圖、縣市長、議員、地方儀表板）因此只顯示並統計本屆政見。`content_nature` 空白或為其他值的資料也不會進入政見統計。
- **現任追蹤**：導覽列「政見實現追蹤」改名「現任追蹤」（使用者選定），首頁卡片同步改名，數字為首長實現紀錄＋議員任內紀錄。`fulfillment.html` 分兩個分頁：
  - 「首長｜政見實現」：原內容不動。
  - 「議員｜任內問政」：讀 `incumbent_records`，依縣市→議員分組，可篩選縣市；卡片顯示 `推定現任議員` 標籤（`待判定` 不標）、`content_nature`、具體主張、`role_evidence`、來源；**不顯示實現狀態**。頁面註明「不是本屆競選政見、不評估是否實現」，以及「推定現任議員依中選會本屆名冊與議會個人頁推定，並非議會官方認證」。
  - 網址參數：`fulfillment.html?tab=council&city=縣市`。
- **連結**：地圖側欄（兩種模式）與議員頁（`candidate-list.js`，依縣市篩選）顯示「本縣市另有 N 位議員的任內文化問政紀錄（非本屆政見）→」。共用函式為 `incumbentNamesByCity()`、`incumbentLink()`。
- 資料方法頁的「政見實現追蹤」小節標題（說明首長查核方法）未改；如要補充議員分頁的方法說明，另行處理。

1. **中選會審定名單**：10/16 前完成資格審查、10/23 號次抽籤。審定名單公告後，下載新的 PDF 重跑 `scripts/import_cec_registrations.py`，並更新 `--as-of` 與 `map.html` 底部「統計口徑」的人數和日期文字。
2. **審核台修改**：已於 2026-10-07 合併 `review-console-wip` 並以 clasp 推送測試程式，來源 main commit `460b90e`；使用者實測「全部」標籤及事後補審篩選後，再決定是否正式部署。之後可考慮整理成單一腳本。
   - **新增「審核資料」列**：使用會自動擴充列數的附加列方式（append）；若需指定列號寫入，先檢查工作表列數並加開足夠列數，避免發生 `exceeds grid limits`。
3. **Cloudflare**：前台相依 2026-10-03 移除，`cloudflare/` 資料夾 2026-10-08 移除。只剩帳號上的 Worker 與 D1 待使用者在 Cloudflare 後台停用或刪除（見「尚未處理的缺口」）。若日後需要造訪統計，要另選方案並更新各頁 CSP。
4. **審核當下就檢查**：可以讓 Apps Script 審核台讀線上的 `data/registered_candidates.json`，在審核卡片上提示政黨或姓名與中選會不符。需要另外部署 Apps Script。
5. **文件**：`docs/manual-update.md` 已於 2026-10-08 改寫成 Google Sheet／Apps Script 現行流程，並列出所有已停用的舊做法與各 CSV 的現行欄位契約。剩下的問題是 `scripts/local_review.py`、`data/inbox/`、`config/collector.json` 三個舊流程遺留檔要不要刪——屬 `scripts/` 與 `config/` 共用範圍，待使用者決定。
6. **出現新政黨時**：若候選人資料出現 `config/party_colors.json` 沒有的政黨，建置會跳警告。補顏色前先和使用者確認。
7. **Apps Script 欄位讀寫**：`apps-script/Code.gs` 目前以固定欄位位置讀寫 A:T；重建流程時改為依標題名稱讀寫。在完成前，不要在 A:T 中間插入欄位。
## 文件一致性提醒

下列文件的定位與優先度（含歷史流程的不能單獨當作現行操作規範）：

- `docs/LOCAL-AI-REVIEW-AUTOMATION.md` 與 `docs/MULTI-COMPUTER-WORKFLOW.md` 明確把 Google Sheet／Apps Script 作為現行流程，優先度較高。
- `docs/manual-update.md` 2026-10-08 已改寫成現行流程，可以當操作規範；它同時列出已停用的舊做法，避免 AI 或人員誤啟用。
- `docs/google-sheets-review-automation.md` 只是保留檔名的舊版說明。

## 交接前檢查清單

- [ ] 記錄 `git status --short --branch`，並明確交代未提交檔案的歸屬。
- [ ] 確認沒有把 `.secrets/`、`.clasp.json`、`.tools/` 或外部服務憑證提交。
- [ ] 若修改正式資料，已執行 `npm run build`。
- [ ] 若修改 Apps Script，已在 Apps Script 專案部署並測過 Sheet 權限與寫入。
- [ ] 已確認 GitHub Actions 和公開 Pages 結果。
- [ ] 同步端只留一台電腦處理同一張 Google Sheet 工作列，避免重複審核或發布。
