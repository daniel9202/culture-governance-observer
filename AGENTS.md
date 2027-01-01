# 文化治理觀察站｜AI 協作規則

這份是**現行規則**，所有在這個 repo 工作的 AI（Codex、Claude Code）開工前都要讀。進度與歷史紀錄在 `docs/PROJECT-HANDOFF.md`；兩者衝突時，以本檔為準並回報使用者。

與使用者溝通一律用繁體中文。

## 專案定位

台灣文化政策的觀察入口。2026 地方選舉的文化政見是第一個模組；之後會加入中央與地方文化預算、預算對應的政策與要點、全國文化會議的回應與追蹤。公開網站是 GitHub Pages：<https://culturalpolicywatch.tw/>，推上 `main` 就會部署。

## 網站、網域與公測站（2026-11-05 起）

- **正式站**：<https://culturalpolicywatch.tw/>，`main` 更新就會部署，`main` 由 `staging` 自動更新，不要直接推（見下方「發布流程」）。部署走 GitHub Actions，不需要 `CNAME` 檔。不要移除 Pages 設定裡的 Custom domain，也不要按 Unpublish site。
- **舊網址**：`daniel9202.github.io/culture-governance-observer/` 由 GitHub 自動 301 轉到新網域，子頁與參數都保留。新寫的連結與文件一律用新網址。
- **DNS 在 Cloudflare**：
  - 根網域的 4 筆 A 紀錄和 `www` 的 CNAME 都要維持 **DNS only（灰色雲朵）**，不要照 Cloudflare 的提示改成 proxied。
  - `_github-pages-challenge-daniel9202` 這筆 TXT 不能刪，GitHub 會用它確認網域。
  - 這裡的 DNS 與「資料發布流程」裡停用的 Cloudflare Worker／D1 舊流程無關，那條禁令不變。
  - **流量統計（2026-11-05 起，使用者同意）**：`collect.culturalpolicywatch.tw` 是獨立的統計 Worker 與 D1，只收匿名每日彙總，程式在私有 repo `daniel9202/culture-governance-analytics`。它不是舊流程：不得寫入或讀取政見資料，也不得作為資料來源。前台追蹤碼在 `nav.js`，各頁 CSP 的 `connect-src` 要保留這個網址。
- **公測站**：<https://daniel9202.github.io/culture-governance-observer-beta/>，部署流程放在 `daniel9202/culture-governance-observer-beta`，內容來自本 repo 的 `beta` 分支。
  - 公測站是公開的，「核准前不得出現在公開網站」同樣適用：**未核准的資料不能推到 `beta`**。
  - 排程每 15 分鐘檢查一次，有變更才部署；要立刻更新時，到該 repo 的 Actions 手動執行 **Deploy beta site**。
  - `noindex` 與測試站橫幅由該 repo 的 `scripts/mark-beta.mjs` 在部署時加上，不要寫進本 repo，否則會跟著上正式站。
- **GitHub 帳號**：寫入 `daniel9202` 的 repo 要用 `daniel9202` 帳號。動手前先跑 `gh api user --jq .login` 確認；Danasus 上 `gh` 的預設帳號曾是 `chunjen-paa`，只有讀取權限。token 不得印出或寫進檔案。
- **審核台待部署**：`main` 的 `apps-script/` 已是 BUILD `2026-11-05-1`（「前往公開前台」按鈕改新網址），尚未用 clasp 部署。部署前照「工作環境」的 clasp 規則，並記到交接文件。

## 發布流程（2026-11-05 起）

資料端（以 Codex 為主）與設計端（Claude Code，也是主要管理端）對網站的所有更新都走同一條路，**除非使用者指定，不直接推 `staging` 或 `main`**：

```text
推 beta → 公測站更新 → 使用者在公測站確認沒問題 → 把 beta 推到 staging
→ promote-staging.yml 驗證建置後，自動快轉 main → 正式站部署
```

- **把 `beta` 推到 `staging` 一律要使用者確認**：`git push origin origin/beta:staging`。使用者看過公測站後，由使用者自己或請 AI 執行。推上去就會自動進正式站，中間不再有人工關卡。
- **使用者指定直接更新 `main` 時**：仍然先推 `beta`，再把 `beta` 推到 `main`：`git push origin HEAD:beta` → `git push origin origin/beta:main` → `git push origin origin/beta:staging`。**不要把本機 commit 直接推上 `main`**，否則 `beta` 會少掉這些 commit，下次 `beta` 推 `staging` 就無法快轉（2026-11-14 曾因此分岔）。推完確認三個分支在同一個 commit：`git rev-parse origin/beta origin/staging origin/main`。已經分岔時，在 `beta` 上 merge `origin/main`（不要 rebase、不要強推），建置通過後再照常推進。
- 這一步會把 `beta` 上所有內容一起送出。還沒確認的工作先不要推 `beta`，放在備份分支。
- `staging` 與 `main` 只能快轉，不得強制推送。自動快轉失敗，代表 `main` 被直接改過或分支分岔，停下來回報使用者，不要自行合併或強推。
- **例外**：改動 `.github/workflows/` 的 commit 無法自動快轉（內建權限不能更新 workflow 檔），經使用者確認後，由 `daniel9202` 帳號直接推 `main`，再同步到 `staging` 與 `beta`。

## 工作環境

- **主要工作機是 Danasus，其他電腦也可以直接 clone 工作；同步只透過 GitHub。** 不要用 OneDrive 或 Google Drive 同步 repo：2026-09-14 曾因此產生 `-Danasus` 衝突副本（見 `tmp/conflict-archive/`）。手機一律用遠端連線。
- **同一時間只在一台電腦工作。** 換電腦前，把兩端的工作都 commit 並 push；還沒完成、不能上線的推到備份分支（設計端 `origin/design`、資料端 `origin/data-wip`），不要推 `beta`。到另一台開工先 `git fetch origin`，再 rebase 到 `origin/beta` 或取回備份分支。
- **工作不限電腦**（2026-10-29 使用者取消原本「只在 Danasus 做」的限制）：排程自動化、Apps Script 觸發器、審核、寫入 CSV、push 都可以在任何一台電腦或 AI 雲端環境做，但要遵守「同一時間只在一台」與下方的來源標示。`backups/` 不進 git，也不要複製到其他電腦。`.claude/` 只有 `agents/` 與 `skills/` 進 git（2026-11-14 使用者決定，見「模型分工」），其餘本機設定照舊不進 git、不複製。
- **兩台都可以用 clasp 推審核台**，但 `clasp push` 會整份覆蓋 Google 上的程式，不會合併，所以：
  1. 推之前先 `git pull`，只從 `main`（或使用者指定、比 `main` 更新的分支）推。
  2. 審核台的修改一律先 commit 進 git 再推，不在 Google 編輯器直接改。
  3. 每次推送或部署都記在 `docs/PROJECT-HANDOFF.md`：commit、推到測試還是正式、部署版本號；推之前先對照最近一筆。
  4. 每台電腦自己 `clasp login`、自己建 `.clasp.json`；scriptId 與憑證不進 git、不寫進文件或聊天，也不從別台複製憑證檔。
  5. 動手前先 `clasp list-deployments`，與交接文件最近一筆對照；不一致就停下來回報使用者。兩台電腦不要同時推送或部署。
  6. 測試部署（@HEAD）與正式部署讀寫**同一張 Google Sheet**：測試時的審核動作會真的寫入資料，要用真正要處理的資料實測。
  7. 正式部署的做法：`clasp create-version "<說明>"` 建新版本，再把**既有的正式部署**改指向該版本（`clasp update-deployment <正式部署 ID> -V <版本號>`）。不新增部署，正式網址才不會變。出問題時把正式部署指回前一個版本號即可還原；舊版本不要刪。
- **標示來源電腦**：每一筆變更都要看得出是哪台電腦做的。
  - Git commit：每台電腦在 `.git/hooks/commit-msg` 裝本機 hook，自動在訊息尾端加上 `Machine: <電腦名稱>`（取自 `%COMPUTERNAME%`）。hook 不進版本庫，換電腦或重新 clone 後要重裝。
  - Google Sheet 的「處理者／裝置」欄：一律填 `<電腦名稱>-<AI>`，例如 `DANASUS-Codex`、`HPDAN-Claude`；AI 雲端環境填 `CLOUD-<AI>`，例如 `CLOUD-Claude`。不要再用 `本機-Codex` 這類看不出電腦的寫法。排程的提示詞也要照此填寫。
  - Apps Script：`clasp create-version` 的說明以電腦名稱開頭，例如 `HPDAN｜審核台：人工備註篩選`；交接文件的部署紀錄也寫上電腦名稱。
- Danasus 上兩個工作端各用一個工作目錄，共用同一個 `.git`：

  | 工作端 | 目錄 | 分支 |
  | --- | --- | --- |
  | 資料端 | `D:\Projects\文化治理觀察站` | `main` |
  | 設計端 | `D:\Projects\文化治理觀察站-design`（git worktree） | `design` |

  其他電腦照同樣分法：資料端在 `main`，設計端用 `git worktree add -b design ../文化治理觀察站-design origin/main` 開第二個目錄（已有 `origin/design` 備份時改從它開）；只用一個 AI 的話，一個 clone 也可以，但開工前要確認目前在哪個分支。
- 不要刪除對方的工作目錄，也不要在自己的目錄切到對方的分支。
- 建置只需要 Node 和 Python：`npm run build`（驗證 CSV、重建 `data/*.json` 與 `dist/`）。

## 分工

| 工作端 | 負責 | 只能提交 |
| --- | --- | --- |
| 設計端 | 前台外觀、互動、頁面架構 | `styles.css`、根目錄 `*.html`／`*.js`、`map-geometry.json`、`config/party_colors.json`、`docs/`、`.claude/agents/`、`.claude/skills/`、本檔 |
| 資料端 | 蒐集、新增、更正資料；Apps Script 審核台與蒐集後台；push | `data/input/`、`data/*.json`、`data/research/`、`data/schema.md`、`scripts/build_data.py` 的驗證規則、`apps-script/` |

審核台介面若要調整，設計端寫成需求交給資料端，不直接修改 `apps-script/`。

`scripts/` 其他檔案、`.github/workflows/`、`config/` 其他設定會影響兩端，修改前先問使用者。

- 看到對方範圍的問題，只回報使用者，由負責的一端處理。
- `docs/` 與本檔只在使用者明確要求時修改，且不得夾帶對方的工作檔案。
- 欄位契約：設計端只顯示 CSV 已有的欄位，不從標題或內文推斷身分或政見性質。資料端新增、改名或刪除欄位前，要先列出來，等設計端確認。

## 模型分工（2026-11-14 起）

兩個工作端的分法不變；這一節只說明 Claude Code 這一端怎麼分配模型，以及與 Codex 的交接。

- **Codex 是資料檔唯一的寫入者**：`data/input/`、`apps-script/`、管線腳本只由資料端寫。Claude Code 碰資料時只讀，或產出清單與結果檔交給資料端。
- **Opus 是主對話**：規格、規則、上線前把關、忠於原文查核、頁面架構與新模組設計。
- **Sonnet 做規則明確、量大或重複的工作**：蒐集初篩、文件比對、例行前台修改。前兩項由主對話派給子代理，回來後由主對話檢查再回報；例行前台修改可以另開 Sonnet 對話直接做。
- 子代理定義在 `.claude/agents/`，流程在 `.claude/skills/`，都進 git，各台電腦一致：

  | 指令 | 做什麼 | 由誰做 |
  | --- | --- | --- |
  | `/release-gate` | `beta` 推 `staging` 前的把關 | Opus |
  | `/fidelity-audit` | 對照來源查核政見文字是否忠於原文 | Opus |
  | `/triage-leads` | 蒐集來源初篩 | Sonnet 子代理 `lead-triager`，Opus 檢查 |
  | `/docs-sync` | 找出過時的文件段落，確認後修改 | Sonnet 子代理 `docs-checker`，Opus 檢查 |

- Codex 讀不到 `.claude/`。兩端都要遵守的規則只寫在本檔，不要只寫在 skill 裡。
- 不從 Claude Code 直接驅動 Codex：資料端的 push 與 clasp 都要使用者確認，交接走 Google Sheet 的狀態欄、結果檔與固定格式的交接訊息。

## 開工與收工

開工與每次 push 前，都要先讀 GitHub 上最新的規則與進度，有變動就照新的做：

```bash
git fetch origin
git show origin/main:AGENTS.md
git log origin/main -5 --stat -- AGENTS.md docs/PROJECT-HANDOFF.md
```

開工：

```bash
git fetch origin
git status --short --branch
```

收工：

- **只 `git add` 自己範圍的檔案。** 禁止 `git add .`、`git reset --hard`、`git clean -fd`。
- 跑 `npm run build`，確認通過。設計端要確認沒有把建置重產的 `data/` 檔案一起 stage。
- 資料端：`git pull --rebase origin beta`，經使用者確認後 `git push origin HEAD:beta`。
- 設計端：`git rebase origin/beta`，再 `git push origin HEAD:beta`。尚未完成的工作可以推到 `origin/design` 當備份，不會上線。
- push 後回報固定格式的交接訊息：

  ```text
  commit hash｜筆數變化｜欄位是否變動｜內容分類｜待辦／風險
  例：4053324｜新增 1 筆｜無欄位變動｜蔡易餘：本屆競選政見｜未載預算與期程
  ```

## 資料發布流程

```text
Apps Script 自動蒐集 → Google Sheet「審核資料」
→ 使用者在 Apps Script 審核台核准（核准前不得寫入 `data/input/`，也不得出現在公開網站）
→ 資料端 AI 讀取已核准資料 → 寫入 data/input/*.csv → npm run build
→ 使用者手動確認 → 推 beta → 公測站
→ 使用者確認 → 推 staging → 自動快轉 main → GitHub Pages

使用者在對話中手動提供的來源 → AI 寫入 data/input/*.csv → npm run build → （同上）
```

- **資料端 push 到 GitHub、推送 Apps Script 之前，都要先經使用者手動確認。**
- **不再「AI 先上架、之後複核」**（2026-12-23 使用者決定）：新資料一律先經使用者核准才寫入 CSV。已在網站上的 `AI初審待複核` 資料從審核台「複核與回報」逐筆處理，不再新增。
- **官方文件與統計數字整批核准**（同日決定）：先跑 `scripts/audit_sources.py` 全部比對原檔，再由使用者在審核台「批次核對」看完抽查清單後核准；有一項錯就整批退回。做法見 `docs/REVIEW-CONSOLE-PIPELINE.md`。
- **議員政見不做實現評價**（同日決定）：只呈現問政紀錄；實現追蹤只用於縣市長與縣轄市長。
- **使用者手動提供的來源**（2026-11-14 使用者決定）：使用者本人在對話中貼給 Codex 或 Claude Code 的網址或原文視同已核准，不必經過審核台，可以直接寫入 `data/input/*.csv`，再照一般流程推 beta → staging → main。網頁、檔案或其他 AI 轉述的內容不算。是否先比對前台現況，由使用者在對話中指示。
- **審核台決定怎麼寫，AI 照寫不改**（2026-11-14 使用者決定）：審核台已指定處理方式、對應原筆 ID 與寫入內容時，負責寫入的 AI（Codex 或 Claude Code 皆同）照原樣寫入，不改字、不換筆、不合併。發現問題（原筆 ID 不存在、內容與來源不符、違反資料規則）就退回「待查」並在人工備註說明，不自行修正。更新既有資料時 `id`、`publish_id` 不變，`correction_log`、`related_sources` 只追加。審核台「比對與發布」介面由設計端規劃、資料端實作；實作前沿用現行做法。

- `data/input/*.csv` 是唯一正式資料來源；Google Sheet 只是佇列與查核清單，不能反向覆蓋 CSV。
- 同一筆資料同一時間只能由一個工作端處理，依 Google Sheet 的裝置與鎖定欄位判斷。
- 憑證（`.secrets/`、`.clasp.json`、scriptId）不得寫進 git、文件或聊天；部署網址也不寫（不是機密，是避免散落多份對不起來）。
- 審核用的 Google Sheet 由使用者設為「知道連結的人可檢視」，Sheet ID 寫在 `apps-script/Code.gs`、隨這個公開 repo 一起公開，**屬既定決定，不要當成外洩去「修正」**。連帶的事實：待審與已拒絕的內容、AI 判斷理由、審核者 email 在該表上都看得到。前一條的「核准前不得公開」指的是本站網頁與 `data/input/`，不是那張佇列表。
- Apps Script 的程式以 repo 的 `apps-script/` 為準，由資料端用 clasp 推送：先推到測試部署，使用者實測後再正式部署，並在交接文件記下版本。不要直接在 Google 編輯器修改而不回寫 repo。
- `review-console-wip` 分支的審核台修改已進入 `main`（與 `main` 只差統計列的「全部」標籤），以 `main` 為準。2026-10-24：正式部署已更新為第 13 版（commit `dae2d99`，BUILD `2026-10-24-2`；同日先升第 12 版 `7767270`／`2026-10-24-1`，再修正職務驗證），先前長期停留的第 11 版（2026-09-24）不含 `b1a56f5` 與 `dadb27c`。**不要以部署說明判斷版本**——第 11 版的說明寫「審核後立即移除卡片」，描述的是意圖而非內容；要看版本就看頁首的 BUILD。
- 審核台頁面必須顯示版本資訊（`Code.gs` 的 `BUILD` 常數，以及測試／正式部署的辨識）；commit 訊息、交接文件的部署紀錄要用同一個版本字串，三者對得起來。
- `MULTI-COMPUTER-WORKFLOW.md` 列出的舊流程（Cloudflare Worker／D1 發布、GitHub source-lead PR、Service Account 發布）不得啟用。

## 資料規則

- **政黨**以中選會登記名冊的「推薦之政黨」為準。中選會寫「無」就填 `無黨籍`，不要填 `無`（`build_data.py` 比對時不會報錯，但前台會把它當成未知政黨）。擔任政黨發言人不等於該黨推薦；「台灣前進」是聯盟，不是政黨。
- **內容性質**（`content_nature`）：只能填 `本屆競選政見` 或 `公職政績`，填其他值建置會失敗。前台的政見與統計只算 `本屆競選政見`；`公職政績` 只出現在「現任追蹤」，並必須填 `office_category`（`首長` 進首長分頁、`民意代表` 進民意代表分頁，`已卸任` 保留資料但不列入現任追蹤）與 `current_office`（例：`現任臺北市議員`；已卸任填 `前高雄市議員`）。舊值 `現任議員個人頁內容`、`現任問政／提案`、`現任首長施政` 已併入 `公職政績`，不要再用。
- **提出身分**（`proposer_role`）：來源本身就是議會官網議員個人頁的，填 `現任議員`，`role_evidence` 放該頁網址；`推定現任議員` 依中選會本屆名冊與議會個人頁推定，前台必須註明「並非議會官方認證」；`待判定` 不套用現任標籤。
- 候選人個人政見、共同政見、民間訴求、政府統計不可混為同一類。
- **忠於原文，不加油添醋**（2026-10-10 使用者要求）：`policy_title`、`concrete_proposals` 直接複製來源原句：一句在 80 字以內就整句照貼（含標點）；超過才刪減，刪掉的地方用「……」標出，只能拿掉整段子句，不換詞、不調語序、不把兩段接成來源沒有的句子，含預算數字或期程的部分不刪；不為了湊分點而拆句；`summary`、`policy_argument` 來源有現成的短句（例如政見小標下的說明）就直接照貼，需要濃縮時只能用來源裡有的主張與用詞，不推論效果、不補形容（例如來源沒說「形成文化廊帶」「帶動觀光」就不要寫）。本站自己的判讀與缺漏說明一律寫在 `editor_notes`。
- **政策論述**（`policy_argument`，2026-10-29 使用者定義）：放「這位候選人在這個主題上的整體方向」的一句或一小段來源原文，例如願景、問題意識、施政主軸；客家、原住民族、新住民等專章政策若來源有開頭的背景或立場段落，也放這裡。**沒有就留空，留空是常態**。不放：與 `summary` 或 `concrete_proposals` 相同或只是其子句的句子、單一計畫名稱或片段、「某某主張／提出……」這類報導敘事句、現任施政成果。寫的時候先對照 `summary`：兩欄不能是同一句話。

## 前台設計規則

- **色票：介面松綠、資料梅紫**（2026-12-23 使用者定案，取代原本的萊姆色規則）。變數定義在兩處，改色時要一起改：`index.html` 內嵌樣式的 `body`，以及 `styles.css` 的 `:root` 與 `body.h4`（其他頁面）。樣式一律用變數；JS 產生的圖表若必須寫色碼，只能用下列數值。新增下列以外的顏色或深色區塊前先問使用者。
  - **介面**：松綠 `#006861`（`--t`／`--teal`）用於連結、按鈕、選取中的分頁與線條；文字深墨 `#132f37`，頁面底 `#fffefa`。`body.h4` 的 `--lime` 只是沿用舊名，值已是松綠，不要再用萊姆色 `#d7ff48`。
  - **資料分類**：第一組或單一資料用梅紫 `#7a4a80`（`--viz`），第二組用赭 `#b44824`（`--o`），第三組用湖藍 `#3f86b5`（尚未使用）。一張圖最多三色，超過就拆成小圖。
  - **選取**：選到的項目用梅紫，其他退成 `#c4a2c9`（`--viz-mid`），選取列底色用 `#f0e7f1`（`--viz-soft`）；疊加圖不退色，只標出選到的那一列。
  - **數值深淺**：由淺到深 `#e6d8e8`、`#c4a2c9`、`#a077a7`、`#7a4a80`、`#4f2d54`。
  - **增減**：減少逾 10% `#b44824`、減少 1–10% `#f0cdbd`、持平 ±1% `#e3e5e2`、增加 1–10% `#d6bfda`、增加逾 10% `#7a4a80`；最深的兩色配白字，其餘配深墨字，並附圖例或數字，不只靠顏色辨識。
  - **沒有資料**：留空或用灰斜線，並以文字說明，不能畫成 0。
  - 政黨色與政見地圖不套用這套資料配色，照下方規則。
- **改 `styles.css` 或前台 JS 時，同步更新所有 HTML 引用的 `?v=` 版本參數**，否則有快取的訪客會拿到舊檔。
- **地圖**：縣市統一底色，只用滑過與選取凸顯位置。縣市長一人一點、顏色為政黨；議員每縣市一個總數徽章，不在個別縣市呈現各黨人數（差異多半來自收錄進度）。全國合計的政黨長條圖可以保留。外島只畫澎湖本島、大小金門、馬祖南北竿。
- **政黨色**集中在 `config/party_colors.json`；新增政黨的顏色前先問使用者。
- **配色或版面決策**：先在本機預覽，把實際截圖傳給使用者比較再定案。使用者常透過遠端操作，看不到 Danasus 的瀏覽器畫面。
- 滑過效果不用強調色，只做輕微的底色變化。
