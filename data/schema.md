# 資料欄位

正式資料請編輯 `data/input/` 內的 CSV；JSON 由部署流程自動產生，不要直接修改。

## `election_results.csv`

2026 年地方選舉當選人名單，獨立於候選人名冊與政見資料；只收當選人，一人一列。欄位依 2026-12-03 設計端交接規格：`city`、`office`（`縣市長`、`縣市議員`、`縣轄市長`）、`district`、`candidate`（含原住民族傳統名字）、`party`、`votes`（正整數）、`result_status`（`開票結果` 或 `公告當選`）、`result_source_title`、`result_source_url`、`result_as_of`（來源資料日期，YYYY-MM-DD）。身分四欄須精確對應 `registered_candidates.csv`；政黨照名冊，原始「無」統一為「無黨籍」。同一縣市、職務、姓名不得重複。

來源限 `https://web.cec.gov.tw/` 或 `https://vote.cec.gov.tw/` 的實際結果或公告網址。有表12時採表12當選人名單，其餘用官方計票結果頁明示「◎」的記錄，均記為 `開票結果`。取得正式公告後須逐筆核對並更新狀態、來源及日期。2027-01-02 已全部改依中選會與各縣選委會的當選人名單公告，狀態均為 `公告當選`；雲林縣長、花蓮縣長與臺中市第 4 選舉區議員採 2026-12-18 更正公告。輸出 `data/election_results.json`，檔案層級以 `sources` 保存 `id`、`title`、`url`、`as_of`，每筆以 `source_id` 對應，不重複附來源欄位。

建置遇名冊無相符身分、非正整數得票、無效狀態／來源／日期、重複當選人或政黨不符時失敗。姓名近似僅提示可能的名冊寫法，仍須人工查核，不能自動配對。完整性依議員選區公告的 `seats`、各縣市長及縣轄市長選區逐區警告。全國議員應選 919 人、縣市長 22 人、縣轄市長 14 人。缺列代表尚未完成核對，不能據此認定落選。

各資料的 `topics` 保留原細標籤；建置依 `config/topic_categories.csv` 產生 `topic_categories`（大類陣列）與 `topic_subcategories`（子類別陣列）。適用於 `candidates`、`civic_policy_calls`、`pledge_fulfillment`、`local_cultural_issues`、`shared_policy_groups`。目前唯一子類別值為 `文化資產／保存`。細標籤未出現在對照表時建置會警告；對照表含 24 類以外的大類時建置會報錯。

## `candidates.csv`

每筆記錄包含：`id`、`city`、`office`、`candidate`、`party`、`publish_id`、`review_status`、`topics`、`summary`、`policy_argument`、`concrete_proposals`、`related_statements`、`editor_notes`、`published_date`、`source_title`、`source_url`、`source_type`、`last_verified`、`proposer_role`、`content_nature`、`role_evidence`、`correction_log`、`related_sources`、`policy_title`、`official_topic`、`official_subtopic`、`source_outlet`。`publish_id` 對應「審核資料」中的發布ID與「發布紀錄」中的發布ID；新資料必填，既有資料暫缺時建置會警告，從其他正式資料表遷入的既有資料亦適用舊資料警告規則。`review_status` 可為 `人工審核` 或 `AI初審待複核`；空值等同 `人工審核`。`editor_notes` 記錄本站的檢核與編輯備註，與候選人發言分開呈現；多項以 `||` 分隔，建置輸出為陣列。`policy_title` 為選填欄位，照來源原文記錄候選人自己的政策名稱；沒有明確名稱時留空，建置輸出空字串。`policy_argument` 記錄整體政策論述；`concrete_proposals` 記錄可辨識的具體措施；`related_statements` 記錄候選人或團隊可核實、但未必構成承諾的公開說法。上述多項欄位皆以 `||` 分隔。候選人資料一列代表候選人自己的單一政策單元；同一政策被多則報導提到時盡量合併一列，其他來源放入 `related_sources`，避免重複收錄。`concrete_proposals` 依來源原順序與用詞以 `||` 分隔；來源有編號時保留順序但不需重複加編號。子項下的細項暫與該子項寫在一起，不另拆列或自創層級。原始資料無法細分時，`concrete_proposals` 留空，只填 `summary` 與 `policy_argument`，不得為了湊分點而硬拆。`topics` 僅作本站篩選與標籤，不用來拆解或重組候選人政策結構。`office` 目前使用 `縣市長` 與 `縣市議員` 兩種值，網站據此分別呈現於首頁與議員政見頁。候選人官網與新聞內容重複時，以官網為主要來源，新聞列入 `related_sources` 作為輔助來源。

### 候選人卡片結構（2026-10-30）

候選人卡片分「選舉公報政見」、「官網政見」與「相關新聞」三區，一列資料對應一張子卡（2026-11-17）。

- `source_type`：官網政見區只收 `候選人官網`、`候選人官方社群`、`政黨候選人頁`；新聞一律填 `新聞報導`。舊值（`候選人原文`、`候選人官方網站`、`候選人頁`、`新聞／公開網頁`）逐步改為上述值。
- 選舉公報一律填 `source_type＝選舉公報`，四字必須完全相同；自成「選舉公報政見」區。來源限中選會或各縣市選委會公告的公報原檔，`source_url` 填原檔 PDF 網址，`source_title` 照實際公報名稱，`published_date` 記公報公告日期；未查得日期時不得以投票日、候選人名單公告日、下載日或 PDF 建立時間代填，須註記待查。
- 公報的 `content_nature` 填 `本屆競選政見`；`official_topic`、`official_subtopic` 一律留空，因兩欄僅供官網類來源。`policy_title` 只貼公報原有小標，沒有就留空；`policy_argument` 沒有整體政策論述時留空。
- 公報只收文化相關政策單元，一個政策單元一列，不把整份公報塞入一列。內容依忠於原文規則抄錄；使用 OCR 時，每一句均須與 PDF 原圖逐字核對，OCR 結果及研究摘要不得直接當原文。本站判讀與缺漏寫入 `editor_notes`。
- **公報與官網或新聞即使內容重複，仍分開成列、各自保留**；不把公報併入官網，不刪除或改寫官網列為公報。下方「官網與新聞重複時以官網為主」的去重規則不適用於公報（使用者 2026-11-17 決定）。
- 頁碼目前沒有正式欄位，不寫入其他正式欄位，也不從網址推斷；如需新增頁碼，先提出欄位名稱與格式，待設計端確認後再改欄位契約。
- AI 自行蒐集的公報內容先寫 Google Sheet「審核資料」，由使用者核准後才可寫入正式 CSV；使用者在聊天直接提供的公報原文依專案規則視同核准。推送 `beta` 前仍須使用者確認。
- `official_topic`：官網主題原名，照官網標題照貼，例如 `四大客家政見`。同一主題一列；散在其他列、出自同一主題頁的項目要移回該列。官網沒有分主題時留空，依內容拆列。有值時 `source_type` 必須是官網類（建置檢查）。
- `official_subtopic`：主題底下的子計畫，例如 `新北觀光政見` 之下的 `鑽石山城計畫`；必須搭配 `official_topic`。
- `source_outlet`：新聞媒體名稱，例如 `中央社`；官網資料留空。前台新聞子卡用 `source_title` 的新聞標題當標題、`source_outlet` 當頁尾。
- 新聞列只放官網沒有的項目；與官網重複的項目刪除並在 `editor_notes` 註明。一句話同時含重複與獨有內容時，依忠於原文規則整句保留。
- 獨立成卡的新聞項目，`concrete_proposals` 貼完整原句，不刪節。

`published_date` 原則必填；候選人競選網站的政見頁等來源本身沒有發布日期時可以留空，但 `editor_notes` 必須包含「來源頁面沒有發布日期」，與「尚未查核」區分，前台顯示為「來源未載日期」。

`proposer_role` 供前台標示來源中的提出身分，只能使用 `候選人`、`現任議員`、`推定現任議員`、`待判定`。`現任議員` 用於來源本身就是議會官網議員個人頁的資料，身分由議會網站直接證明；`content_nature` 區分資料語境，可使用 `本屆競選政見`、`現任議員個人頁內容`、`現任問政／提案`；`現任首長施政` 適用於 `office＝縣市長` 或 `縣轄市長`（兩者都是該行政區的民選首長），呈現現任首長任內文化施政，不計入本屆競選政見。`role_evidence` 必須說明判定依據；「現任議員」的 `role_evidence` 填該議會個人頁網址；「推定現任議員」僅適用於同時核對到中選會本屆名冊與議會個人頁者，並非議會提供的現任身分保證。

`office_category` 可填 `首長`、`民意代表` 或 `已卸任`。`已卸任` 用於任期已屆滿且沒有連任的人，`current_office` 改填「前○○」，紀錄保留但不列入「現任追蹤」。

## `civic_policy_calls.csv`

每筆記錄包含：`id`、`city`、`proposer`、`proposer_type`、`review_status`、`topics`、`summary`、`requested_action`、`published_date`、`source_title`、`source_url`、`source_type`、`last_verified`、`correction_log`。`review_status` 可為 `人工審核` 或 `AI初審待複核`；空值等同 `人工審核`。此類資料記錄地方居民或團體的政策訴求，不代表候選人立場。

## `governments.csv`

每筆記錄包含：`id`、`city`、`year`、`cultural_expenditure_budget`、`cultural_expenditure_final`、`bureau_budget`、`bureau_final`、`total_budget`、`bureau_scope_note`、`methodology`、`official_source_title`、`official_source_url`、`key_policies`、`last_verified`、`notes`。政事別文化支出與文化局（處）的機關別預決算分開保存；`bureau_scope_note` 用來標記兼辦觀光或年度中改制等口徑問題。顯示金額及比例由系統產生。

## `local_finance_totals.csv`

2008–2010 年地方文化支出的全國合計，一年一筆：`year`、`city_count`（當時的縣市數，25）、`cultural_expenditure_budget`、`cultural_expenditure_final`、`total_budget`（單位元）、`source_url`。當時臺中縣、臺南縣、高雄縣尚未合併，因此只用於全國合計趨勢，不拆成各縣市（2026-12-30 使用者核准）。2011 年起的合計由 `governments.csv` 加總，不寫在這裡。輸出在 `research.json`。

## `region_metrics.csv`

每個縣市、年度一筆，記錄文化資產、文化場館、藝文活動、藝術節慶、藝文團體、街頭藝人，以及文化部「社區營造」與「博物館及地方文化館」計畫的中央核定補助和地方配合款。這些欄位只代表上述特定計畫，不代表中央對地方的全部補助；相關經費另列，不併入地方文化局預算或政事別文化支出。原始來源檔名保留於 `source_files`，並記錄 `source_url` 與 `last_verified`。

## `pledge_fulfillment.csv`

每筆記錄一項可查證的文化政策承諾，包含承諾內容、來源、職權範圍、查核狀態與證據。`status` 使用 `fulfilled`、`partial`、`in_progress`、`no_verified_progress`、`not_assessable` 五種值。主要證據填 `evidence_source_title` 與 `evidence_source_url`；同一筆若有多份佐證，填 `additional_evidence`，每筆格式為 `標題::網址`，多筆以 `||` 分隔。

## `shared_policy_groups.csv`

收錄由多位候選人共同提出、但不應誤認為任何一人單獨提出的政見。以 `scope` 區分兩種適用範圍：`party` 為政黨共同政見，依 `party` 與 `office` 套用至已收錄的同黨候選人；`regional` 為區域共同政見，另以 `city`、`office`、`party` 與 `candidates`（多位姓名以 `||` 分隔）指定適用對象。前台會在候選人卡片分開顯示「政黨共同政見」與「區域共同政見」；個人政見與兩類共同政見的來源維持分開。
## `config/election_districts.csv`

中選會選舉區劃分公告（115年8月20日中選務字第1153150253號）的轉檔結果，由 `scripts/import_cec_districts.py` 產生，請勿手動逐筆編輯；公告 PDF 不納入版本庫。全國 221 個議員選舉區，欄位：`city`、`district`（選舉區全名，與 `registered_candidates.csv` 的 `district` 一致）、`district_type`（`區域`、`平地原住民`、`山地原住民`）、`scope`（公告原文的範圍敘述）、`scope_prefix`（以村里劃分時的鄉鎮市名，例如竹北市）、`units`（區域選舉區的鄉鎮市區或村里，以 `|` 分隔）、`unit_level`（`鄉鎮市區` 或 `村里`）、`seats`（應選名額）、`source_title`、`source_url`、`as_of`（公告發文日期）。區域選舉區 161 個，其中新竹市 5 個與新竹縣第1、2選舉區（竹北市）以村里劃分，地圖另用村里界圖合併；原住民選舉區 60 個依身分別劃分，範圍與區域選舉區重疊，不拆 `units`。全表須共用同一來源與 `as_of`；輸出的 JSON 只在檔案層級記錄一次 `source`。
## `registered_candidates.csv`

中選會「候選人登記彙總表」的轉檔結果，用於計算各縣市參選人數，**不是本站查核的政見資料**。由 `scripts/import_cec_registrations.py` 從中選會 PDF 產生，請勿手動逐筆編輯。欄位：`city`、`office`（`縣市長` 或 `縣市議員`；直轄市長、直轄市議員分別併入）、`district`（選舉區，議員為「臺北市第1選舉區」等）、`candidate`（照名冊登錄，可能含原住民族傳統名字）、`party`（推薦之政黨，未推薦為「無」）、`registered_date`、`incumbent`（僅用「是」或留空；標示現任縣市長，依 2026-10-10 的現任職務與中選會登記名冊判定，僅供地圖樣式使用）、`source_title`、`source_url`、`as_of`（名冊製表日期）。全表須共用同一來源與 `as_of`；輸出的 JSON 只在檔案層級記錄一次 `source`。2026-10-16：依中選會候選人資格審定公告刪除 10 位不符規定者（議員 1,502→1,492，縣市長 81 不變），全表來源與 `as_of` 同步改為審定公告；重跑 `import_cec_registrations.py` 會還原這 10 人，見該腳本說明。2027-01-02：補列花蓮縣第 5 選舉區周駿宥（審定後經法院裁定恢復參選，議員 1,492→1,493）；因全表共用來源，該列仍標審定公告。

## `ballot_numbers.csv`

2026-11-18 使用者核准：`ballot_source_url` 另允許 `https://eebulletin.cec.gov.tw/` 官方選舉公報實際網址；此規則擴充下段原有的網域限制。公報來源同樣必須核對原文、號次與登記名冊，掃描型公報須先回報使用者決定是否進行 OCR 與逐筆原圖核對。

候選人號次資料，一位候選人一列。欄位：`city`、`office`（只收 `縣市長`、`縣市議員`）、`district`、`candidate`（四者必須與 `registered_candidates.csv` 完全相符）、`ballot_number`（正整數）、`ballot_source_title`、`ballot_source_url`（地方選委會實際公告或附件 URL，必須以 `https://web.cec.gov.tw/` 開頭）、`ballot_as_of`（公告或製表日期）。同一選區內號次不可重複。輸出為 `ballot_numbers.json`，來源在檔案層級以 `sources` 與 `source_id` 去重記錄；尚未取得的名冊候選人只警告，不補猜號次。

## `policy_plans.csv`

文化部歷年施政計畫逐條原文：`year`、`level`（`主要目標` 或 `工作項目`）、`item_no`、`text`、`detail`、`topics`、`mentions`、`is_draft`、`page`、`source_url`。

- `text`、`detail` 照原文。`topics`、`mentions` 是本站歸類，多個議題以 `|` 分隔，只能用 `scripts/build_data.py` 的 `POLICY_TOPICS`，另可用 `行政管理` 與 `（未點名議題）`。
- `mentions` 一行一個議題，格式為「議題：原文片段」。草案年度的 `is_draft` 填 `是`。
- `source_url` 須以 `#page=頁碼` 結尾，與 `page` 一致。

## `plan_budgets.csv`

預算書分支計畫對照議題：`year`、`agency`、`program`、`item`、`thousand`（千元）、`topics`、`note`、`page`、`source_url`。同年合計須等於 `institution_amounts.csv` 的主管歲出預算加一般性補助款，不符時建置失敗。

## `conference_opinions.csv`

三屆全國文化會議意見與議題：`record_id`、`edition`、`stage`、`topic`、`item`、`venue`、`text`、`issue_categories`、`page`、`source_url`。

- `record_id` 已在 `conference_tracking.csv` 的，`text` 留空，建置時帶入該表原文；更正原文只改 `conference_tracking.csv`。
- `issue_categories` 是本站歸類，最多三個，以 `|` 分隔。看不出議題時留空。
- 不收錄發言者姓名，`venue` 只寫場次。

## `institution_amounts.csv` 的 `note` 與 `scope`

`note` 記錄數字取自隔年預算書，或隔年書列數不同。`scope` 為 `主管歲出預算（含於文化部）` 的列，經費已含在文化部本部，加總時不計。`一般性補助款（主管歲出外）` 為 2026 年起改列直轄市及縣市政府項下的地方補助，與 `主管歲出預算` 相加才能和前幾年比較。
