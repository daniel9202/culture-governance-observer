const SPREADSHEET_ID = '1ulT-xd19TY7TsUcC9jBjvHh30ZuUnSbja3bJp2fNh_k';
const BUILD = '2026-12-23-4';
const REVIEW_SHEET = '審核資料';
const HEADERS = ['資料類型','收集時間','縣市','發布日期','來源名稱','來源標題','來源網址','審核狀態','AI摘要','AI分類','AI判斷理由','AI信心分數','候選人／提出者','政黨／提出者類型','職務','政策主張／具體訴求','人工備註','審核者','審核時間','發布ID'];
function duplicateText(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, '').replace(/[「」『』《》〈〉、，。！？：；（）()［］\[\]【】"']/g, '');
}

function addDuplicateHints(rows) {
  const byUrl = {};
  const byTitleActorCity = {};
  rows.forEach(row => {
    const url = String(row['來源網址'] || '').trim().toLowerCase();
    if (url) { if (!byUrl[url]) byUrl[url] = []; byUrl[url].push(row.rowNumber); }
    const title = duplicateText(row['來源標題']);
    const actor = duplicateText(row['候選人／提出者']);
    const city = duplicateText(row['縣市']);
    if (title && actor && city) { const key = `${title}|${actor}|${city}`; if (!byTitleActorCity[key]) byTitleActorCity[key] = []; byTitleActorCity[key].push(row.rowNumber); }
  });
  rows.forEach(row => {
    const hints = [];
    const url = String(row['來源網址'] || '').trim().toLowerCase();
    const sameUrl = (byUrl[url] || []).filter(rowNumber => rowNumber !== row.rowNumber);
    if (sameUrl.length) hints.push(`同來源網址：第 ${sameUrl.join('、')} 列`);
    const title = duplicateText(row['來源標題']);
    const actor = duplicateText(row['候選人／提出者']);
    const city = duplicateText(row['縣市']);
    const sameTitle = title && actor && city ? (byTitleActorCity[`${title}|${actor}|${city}`] || []).filter(rowNumber => rowNumber !== row.rowNumber) : [];
    if (sameTitle.length) hints.push(`同標題、提出者與縣市：第 ${sameTitle.join('、')} 列`);
    row['疑似重複'] = hints.join('；');
  });
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('文化治理觀察站｜雲端審核台').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getBuildInfo() {
  return {build: BUILD, url: ScriptApp.getService().getUrl() || ''};
}

function getDashboard(filters) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REVIEW_SHEET);
  const headers = sheet.getRange(1, 1, 1, HEADERS.length).getDisplayValues()[0];
  if (HEADERS.some((header, index) => headers[index] !== header)) throw new Error('審核資料欄位與程式版本不符。');
  const rows = readRows_(sheet);
  addDuplicateHints(rows);
  const counts = {all: rows.length, pending: 0, accepted: 0, rejected: 0, split: 0};
  rows.forEach(row => { if (Object.prototype.hasOwnProperty.call(counts, row['審核狀態'])) counts[row['審核狀態']] += 1; });
  filters = filters || {};
  const filtered = rows.filter(row => {
    if (filters.status && filters.status !== 'all' && row['審核狀態'] !== filters.status) return false;
    if (filters.city && filters.city !== 'all' && row['縣市'] !== filters.city) return false;
    if (filters.kind && filters.kind !== 'all' && row['資料類型'] !== filters.kind) return false;
    const query = String(filters.query || '').toLowerCase().trim();
    return !query || [row['來源標題'], row['AI摘要'], row['候選人／提出者'], row['縣市'], row['人工備註']].join(' ').toLowerCase().includes(query);
  });
  const direction = filters.sort === 'oldest' ? 1 : -1;
  filtered.sort((a, b) => direction * String(a['收集時間']).localeCompare(String(b['收集時間']), 'zh-Hant', {numeric: true}));
  const offset = Math.max(0, Number(filters.offset) || 0);
  const limit = Math.min(200, Math.max(1, Number(filters.limit) || 200));
  // 審核者與審核時間只用來算指紋，不送到頁面。
  const items = filtered.slice(offset, offset + limit).map(row => {
    const item = Object.fromEntries(HEADERS.slice(0, 17).concat('疑似重複').map(header => [header, row[header] || '']));
    ['原文對照', '政見名稱', '政策論述'].forEach(header => { item[header] = row[header] || ''; });
    return Object.assign(item, {rowNumber: row.rowNumber, fingerprint: fingerprint_(row), table: tableOf_(row), roster: rosterFor_(row)});
  });
  addPublishedUrlHints_(items);
  return {counts, items, totalFiltered: filtered.length, cities: [...new Set(rows.map(row => row['縣市']).filter(Boolean))].sort()};
}

const OFFICE_VALUES = ['縣市長', '縣轄市長', '縣市議員', '不適用'];
// 舊資料的「職務」是 AI 自由填的，先把寫法不同但意思明確的對應回四個選項；
// 對應不到的保持原樣，由審核者在介面上重新選。
const OFFICE_ALIASES = {
  '議員': '縣市議員', '市議員': '縣市議員', '縣議員': '縣市議員', '縣市議員': '縣市議員',
  '直轄市議員': '縣市議員', '市議員候選人': '縣市議員', '議員候選人': '縣市議員',
  '市長': '縣市長', '縣長': '縣市長', '縣市長': '縣市長', '直轄市長': '縣市長',
  '縣市長候選人': '縣市長', '市長候選人': '縣市長',
  '縣轄市長': '縣轄市長',
  '不適用': '不適用', '無': '不適用', '民間團體': '不適用', '公民團體': '不適用',
};
// 縣轄市的市長是縣以下的層級，和「縣市長」不同。OFFICE_ALIASES 是整串比對，
// 「竹北市長」不會被「市長」那一條吃掉，但也對應不到任何選項，所以先比對市名。
const COUNTY_CITY_MAYOR = /^(竹北|頭份|苗栗|彰化|員林|南投|斗六|太保|朴子|屏東|宜蘭|花蓮|臺東|台東|馬公)市長(候選人)?$/;
function normalizeOffice(value) {
  const text = String(value || '').trim();
  if (COUNTY_CITY_MAYOR.test(text)) return '縣轄市長';
  return OFFICE_ALIASES[text] || text;
}

function saveReview(payload) {
  if (!payload || !['pending', 'accepted', 'rejected'].includes(payload.status)) throw new Error('審核狀態不合法。');
  // 拒絕或退回待審核都不該先要求把資料分類好；只有「接受並送比對」才檢查。
  const office = normalizeOffice(payload.office);
  if (payload.status === 'accepted' && !OFFICE_VALUES.includes(office)) {
    throw new Error('請先選擇職務／提出者身分再接受這筆資料。');
  }
  payload.office = office;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REVIEW_SHEET);
    const row = locateRow_(sheet, payload, ['pending', 'rejected']);
    // H:S is contiguous, so write the whole review in one Sheets request.
    sheet.getRange(row, 8, 1, 12).setValues([[
      payload.status,
      payload.summary || '', payload.category || '', payload.reason || '', payload.confidence || '',
      payload.actor || '', payload.actorType || '', payload.office || '', payload.policy || '',
      payload.note || '', Session.getActiveUser().getEmail() || 'Google 審核者', new Date()
    ]]);
    return {ok: true, rowNumber: row, status: payload.status, fingerprint: rowFingerprint_(sheet, row)};
  } finally { lock.releaseLock(); }
}

function ensureReviewStatusValidation_(sheet) {
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(REVIEW_STATUSES, true)
    .setAllowInvalid(false)
    .build();
  // 「審核資料」若已轉成表格，審核狀態是有類型的欄位，不能用程式設定驗證規則；
  // 這時略過，狀態值照樣寫入，下拉選項由使用者在表格欄位設定裡維護。
  try {
    sheet.getRange(2, 8, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(rule);
  } catch (e) { /* 有類型的表格欄位 */ }
}

function splitReview(payload) {
  if (!payload || !Array.isArray(payload.items) || payload.items.length < 2 || payload.items.length > 20) {
    throw new Error('請至少建立 2 位候選人的拆分資料。');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REVIEW_SHEET);
    const row = locateRow_(sheet, payload, ['pending']);
    const source = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
    const items = payload.items.map(item => ({
      actor: String(item.actor || '').trim(), actorType: String(item.actorType || '').trim(),
      office: String(item.office || '').trim(), summary: String(item.summary || '').trim(),
      policy: String(item.policy || '').trim()
    }));
    items.forEach(item => { item.office = normalizeOffice(item.office); });
    if (items.some(item => !OFFICE_VALUES.includes(item.office))) throw new Error('請為每位候選人選擇職務／提出者身分。');
    if (items.some(item => !item.actor || !item.office || !item.policy)) {
      throw new Error('每位候選人都必須填寫姓名、職務與政策線索。');
    }
    ensureReviewStatusValidation_(sheet);
    const startRow = sheet.getLastRow() + 1;
    const lastColumn = Math.max(sheet.getLastColumn(), HEADERS.length);
    ensureGrid_(sheet, startRow + items.length - 1, lastColumn);
    sheet.getRange(row, 1, 1, lastColumn).copyTo(sheet.getRange(startRow, 1, items.length, lastColumn), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    const reviewer = Session.getActiveUser().getEmail() || 'Google 審核者';
    const reviewedAt = new Date();
    const rows = items.map(item => {
      const next = source.slice();
      next[7] = 'accepted';
      next[8] = item.summary || source[8] || '';
      next[12] = item.actor;
      next[13] = item.actorType || source[13] || '';
      next[14] = item.office;
      next[15] = item.policy;
      next[16] = '由第 ' + row + ' 列拆分；與同批候選人共用此來源。';
      next[17] = reviewer;
      next[18] = reviewedAt;
      next[19] = '';
      return next;
    });
    sheet.getRange(startRow, 1, rows.length, HEADERS.length).setValues(rows);
    sheet.getRange(row, 8, 1, 12).setValues([[
      'split', source[8] || '', source[9] || '', source[10] || '', source[11] || '',
      source[12] || '', source[13] || '', source[14] || '', source[15] || '',
      '已拆分為第 ' + startRow + '–' + (startRow + rows.length - 1) + ' 列，原始綜合列不送整合。', reviewer, reviewedAt
    ]]);
    return {ok: true, sourceRow: row, newRows: rows.map((_, index) => startRow + index)};
  } finally { lock.releaseLock(); }
}

// ── 比對與發布（docs/REVIEW-CONSOLE-COMPARE.md）────────────────────────────
// accepted＝待比對；使用者在比對頁核准後才變成 ready_to_write，寫入 CSV 的 AI 只處理 ready_to_write。
const REVIEW_STATUSES = ['pending', 'accepted', 'rejected', 'split', 'published', 'ready_to_write', 'written', 'pending_check', 'not_included'];
const COMPARE_STATUSES = ['accepted', 'pending_check', 'ready_to_write', 'written', 'not_included'];
// 新欄位放在 AR:AW（第 44–49 欄）；AF:AQ 沒有欄名但部分有資料，不能動。
const COMPARE_HEADERS = ['處理方式', '對應原筆ID', '寫入內容', '更正理由', '寫入commit', '目的資料表'];
const COMPARE_FIRST_COLUMN = 44;
const OPERATIONS = {
  '新增': 'ready_to_write', '更新既有資料': 'ready_to_write', '更正': 'ready_to_write', '只補來源': 'ready_to_write',
  '撤下': 'ready_to_write', '複核通過': 'ready_to_write', '不收錄': 'not_included', '待查': 'pending_check'
};
const NEEDS_TARGET = ['更新既有資料', '更正', '只補來源', '撤下', '複核通過'];
const NEEDS_REASON = ['更新既有資料', '更正', '撤下'];
const WRITES_CONTENT = ['新增', '更新既有資料', '更正', '待查'];
// 目的資料表 → 寫入內容可用的 CSV 欄位、提出者欄位。欄位要和 Index.html 的 TABLES 一致。
// 多值欄位用 CSV 寫法（topics 用 |，其他用 ||）。
const TABLES = {
  candidates: {actor: 'candidate', fields: ['policy_title', 'summary', 'policy_argument', 'concrete_proposals', 'related_statements', 'topics', 'editor_notes']},
  civic_policy_calls: {actor: 'proposer', fields: ['proposer_type', 'summary', 'requested_action', 'topics']},
  local_cultural_issues: {actor: 'related_actor', fields: ['title', 'issue_type', 'summary', 'topics']},
  shared_policy_groups: {actor: 'candidates', fields: ['scope', 'candidates', 'title', 'summary', 'concrete_proposals', 'topics']}
};
const DEFAULT_TABLE = {'民間政策訴求': 'civic_policy_calls', '公民政策倡議': 'civic_policy_calls', '地方文化議題': 'local_cultural_issues'};
const BETA_DATA_URL = 'https://raw.githubusercontent.com/daniel9202/culture-governance-observer/beta/data/';

// getRange 超出格線會直接報錯，寫到新的列或欄之前先把格線補足。
function ensureGrid_(sheet, rows, columns) {
  const maxRows = sheet.getMaxRows(), maxColumns = sheet.getMaxColumns();
  if (rows > maxRows) sheet.insertRowsAfter(maxRows, rows - maxRows);
  if (columns > maxColumns) sheet.insertColumnsAfter(maxColumns, columns - maxColumns);
}

// >>> 共用檢查（Code.gs 與 Index.html 必須逐字相同，由 scripts/test_review_console.mjs 核對）
// level：pass 通過｜note 提醒｜confirm 程式無法判斷，要人確認｜reason 不符，要寫理由｜block 不能送出
function cleanText(text) { return String(text || '').replace(/\|\|/g, '').replace(/\s+/g, ''); }
function splitPieces(text) { return String(text || '').split(/\|\||(?<=[。；！？\n])/).map(s => s.trim()).filter(Boolean); }
function inText(sentence, text) { const t = cleanText(text); return sentence.split(/…+|\.{3,}/).map(cleanText).filter(f => f.length >= 2).every(f => t.includes(f)); }
// 存下的原文如果就是主張本身，比對一定會過，不能當成證據。
function isCopy(source, claim) { return cleanText(source) === cleanText(claim); }
function matchRoster(roster, name) {
  const actor = cleanText(name), all = roster || [];
  if (!actor) return [];
  const exact = all.filter(r => cleanText(r.candidate) === actor);
  return exact.length ? exact : all.filter(r => cleanText(r.candidate).startsWith(actor));
}
function rosterParty(party) { return !party || party === '無' ? '無黨籍' : party; }
function runChecks(i) {
  const out = [], add = (name, level, text) => out.push({name, level, text}), op = i.operation || '新增', c = i.content || {}, old = i.record || {};
  if (!['新增', '更新既有資料', '更正'].includes(op)) return out;
  if (i.table === 'candidates' && op === '新增') {
    const found = matchRoster(i.roster, i.actor);
    if (!i.roster) add('名冊', 'confirm', '讀不到中選會名冊，請自行核對姓名與政黨');
    else if (found.length === 1) add('名冊', 'pass', found[0].candidate + '｜' + found[0].office + '｜' + rosterParty(found[0].party));
    else add('名冊', 'reason', found.length ? '名冊中有 ' + found.length + ' 位符合，請確認是哪一位' : i.city + '名冊中沒有「' + (i.actor || '（空白）') + '」');
  }
  [['concrete_proposals', '具體主張', 'reason'], ['requested_action', '具體要求', 'confirm'], ['policy_title', '政見名稱', 'confirm']].forEach(([key, label, level]) => {
    const added = splitPieces(c[key]).filter(p => !inText(p, old[key]));
    if (!added.length) return;
    if (!cleanText(i.source)) { add(label, 'confirm', '沒有存來源原文，程式無法比對'); return; }
    const missing = added.filter(p => !inText(p, i.source) && !(key === 'policy_title' && inText(p, i.sourceTitle)));
    if (missing.length) add(label, level, '存下的原文裡找不到：' + missing.map(p => '「' + (p.length > 40 ? p.slice(0, 40) + '…' : p) + '」').join('、'));
    else if (key !== 'policy_title' && isCopy(i.source, i.claim)) add(label, 'confirm', '存下的原文就是這段主張，程式看不出有沒有抄錯');
    else add(label, 'pass', '每一句都在存下的原文裡');
  });
  const merged = key => c[key] || old[key], argument = cleanText(merged('policy_argument'));
  if (cleanText(c.policy_argument) && ['summary', 'concrete_proposals'].some(key => cleanText(merged(key)).includes(argument))) add('政策論述', 'block', '和摘要或具體主張重複，請清空');
  if (op === '新增' && i.table === 'candidates') {
    if (!cleanText(c.summary)) add('摘要', 'block', '必填');
    if (!cleanText(i.date) && !String(c.editor_notes || '').includes('來源頁面沒有發布日期')) add('發布日期', 'block', '沒有發布日期；來源頁確實沒有寫時，編輯備註要註明「來源頁面沒有發布日期」');
  }
  if (op === '新增' && cleanText(c.concrete_proposals)) {
    const same = (i.existing || []).find(r => splitPieces(c.concrete_proposals).every(p => inText(p, r.concrete_proposals)));
    if (same) add('重複', 'reason', '具體主張已全部收錄在 ' + same.id);
  }
  return out;
}
// <<< 共用檢查

function reviewSheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REVIEW_SHEET);
}

// 依欄名找欄位；比對欄位不存在時建在 AR:AV（該處欄名必須是空的才寫）。
function compareColumns_(sheet, create) {
  if (create) ensureGrid_(sheet, 1, COMPARE_FIRST_COLUMN + COMPARE_HEADERS.length - 1);
  const lastColumn = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  const map = {};
  headers.forEach((header, index) => { if (header && !(header in map)) map[header] = index + 1; });
  if (create) COMPARE_HEADERS.forEach((header, index) => {
    if (map[header]) return;
    const column = COMPARE_FIRST_COLUMN + index;
    if (headers[column - 1]) throw new Error('第 ' + column + ' 欄已有其他欄名「' + headers[column - 1] + '」，請先確認欄位位置。');
    sheet.getRange(1, column).setValue(header);
    map[header] = column;
  });
  return map;
}

// 一列目前內容的指紋。開啟卡片時取得，存檔時重算：
// 內容被改過就對不上，不會蓋掉別人的決定；整列移動過則依指紋找回，不會寫到別列。
function fingerprint_(item) {
  const text = HEADERS.slice(0, 19).concat(COMPARE_HEADERS).map(header => item[header] || '').join('\u001f');
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8));
}

function readRow_(sheet, row) {
  const columns = sheet.getLastColumn();
  return rowItem_(sheet.getRange(1, 1, 1, columns).getDisplayValues()[0], sheet.getRange(row, 1, 1, columns).getDisplayValues()[0], row);
}

function rowFingerprint_(sheet, row) {
  SpreadsheetApp.flush();
  return fingerprint_(readRow_(sheet, row));
}

function locateRow_(sheet, payload, allowed) {
  const wanted = payload && payload.fingerprint, row = Number(payload && payload.rowNumber);
  if (!wanted) throw new Error('頁面版本過舊，請重新整理。');
  let item = Number.isInteger(row) && row >= 2 && row <= sheet.getLastRow() ? readRow_(sheet, row) : null;
  if (!item || fingerprint_(item) !== wanted) {
    const moved = readRows_(sheet).filter(other => other['來源網址'] === payload.sourceUrl && fingerprint_(other) === wanted);
    if (moved.length !== 1) throw new Error('這筆資料已被修改，請重新整理後再處理。');
    item = moved[0];
  }
  if (!allowed.includes(item['審核狀態'])) throw new Error('這筆目前是「' + item['審核狀態'] + '」，不能在這裡修改。');
  return item.rowNumber;
}

function rowItem_(headers, row, rowNumber) {
  const item = {rowNumber};
  headers.forEach((header, column) => { if (header && !(header in item)) item[header] = row[column] || ''; });
  return item;
}

function readRows_(sheet) {
  const lastRow = sheet.getLastRow(), lastColumn = sheet.getLastColumn();
  if (lastRow < 2) return [];
  const values = sheet.getRange(1, 1, lastRow, lastColumn).getDisplayValues();
  const headers = values[0];
  return values.slice(1).map((row, index) => rowItem_(headers, row, index + 2));
}

// 同一次執行內只解析一次：比對頁每張卡片都會用到。每次呼叫伺服器都是新的執行，不會留到下一次。
const ROSTER = 'registered_candidates';
const betaMemo_ = {};
function betaRecords_(table) {
  return betaMemo_[table] || (betaMemo_[table] = loadBetaRecords_(table));
}

// 公開的 beta 資料，切塊快取 10 分鐘（CacheService 單一值上限 100KB）。
function loadBetaRecords_(table) {
  if (table !== ROSTER && !Object.prototype.hasOwnProperty.call(TABLES, table)) throw new Error('不支援的目的資料表：' + table);
  const cache = CacheService.getScriptCache(), prefix = 'beta2_' + table + '_';
  const meta = cache.get(prefix + 'n');
  if (meta) {
    const keys = Array.from({length: Number(meta)}, (_, i) => prefix + i);
    const parts = cache.getAll(keys);
    if (keys.every(key => parts[key] !== undefined)) return JSON.parse(keys.map(key => parts[key]).join(''));
  }
  const response = UrlFetchApp.fetch(BETA_DATA_URL + table + '.json', {muteHttpExceptions: true});
  if (response.getResponseCode() !== 200) throw new Error('讀不到 beta 分支的 ' + table + '.json（HTTP ' + response.getResponseCode() + '）。');
  const join = (value, mark) => Array.isArray(value) ? value.join(mark || '||') : String(value || '');
  const config = TABLES[table];
  const records = (JSON.parse(response.getContentText()).records || []).map(r => {
    if (table === ROSTER) return {city: r.city, office: r.office, candidate: r.candidate, party: r.party};
    const record = {
      id: r.id, city: r.city || '', office: r.office || '', actor: join(r[config.actor], '、'), party: r.party || '',
      heading: r.policy_title || r.title || '', source_url: r.source_url || '', source_title: r.source_title || '', published_date: r.published_date || '',
      related_sources: Array.isArray(r.related_sources) ? r.related_sources : [], last_verified: r.last_verified || '',
      correction_log: Array.isArray(r.corrections) ? r.corrections : [], content_nature: r.content_nature || '', review_status: r.review_status || ''
    };
    config.fields.forEach(field => { record[field] = join(r[field], field === 'topics' || field === 'candidates' ? '|' : '||'); });
    return record;
  });
  const text = JSON.stringify(records), size = 25000, parts = {};
  for (let i = 0; i * size < text.length; i++) parts[prefix + i] = text.slice(i * size, (i + 1) * size);
  try { cache.putAll(parts, 600); cache.put(prefix + 'n', String(Object.keys(parts).length), 600); } catch (e) { /* 快取失敗不影響結果 */ }
  return records;
}

function normalizeUrl_(url) {
  return String(url || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[#?].*$/, '').replace(/\/+$/, '');
}

// 只用來排序：字元二元組的重疊比例。
function similarity_(a, b) {
  const grams = text => { const t = duplicateText(text), set = {}; for (let i = 0; i < t.length - 1; i++) set[t.slice(i, i + 2)] = 1; return set; };
  const ga = grams(a), gb = grams(b), ka = Object.keys(ga);
  if (!ka.length) return 0;
  const hit = ka.filter(k => gb[k]).length;
  return hit / Math.sqrt(ka.length * Math.max(Object.keys(gb).length, 1));
}

// 中選會名冊中同縣市、姓名相符的人；讀不到名冊時回傳 null，由檢查結果請人確認。
function rosterFor_(row) {
  try { return matchRoster(betaRecords_(ROSTER).filter(r => r.city === row['縣市']), row['候選人／提出者']); } catch (e) { return null; }
}

function parseContent_(text) {
  if (!text) return null;
  try { const value = JSON.parse(text); return value && typeof value === 'object' ? value : null; } catch (e) { return null; }
}

function tableOf_(row) {
  return TABLES[row['目的資料表']] ? row['目的資料表'] : (DEFAULT_TABLE[row['資料類型']] || 'candidates');
}

// 候選人政見只列同一人；其他三張表列同縣市。依內容相似度排序。
function existingRecords_(table, row, basis) {
  const actor = String(row['候選人／提出者'] || '').trim(), office = normalizeOffice(row['職務']);
  return betaRecords_(table).filter(r => {
    if (r.id === row['對應原筆ID']) return true;
    if (table !== 'candidates') return !row['縣市'] || r.city === row['縣市'];
    return r.actor === actor && r.city === row['縣市'] && (!OFFICE_VALUES.includes(office) || office === '不適用' || r.office === office);
  }).map(r => Object.assign({score: Math.round(similarity_(basis, TABLES[table].fields.map(field => r[field]).join(' ')) * 100)}, r))
    .sort((a, b) => b.score - a.score);
}

// 比對頁改選目的資料表時，重新載入該表的既有資料。
function getExisting(payload) {
  return existingRecords_(payload.table, payload.row || {}, String(payload.basis || ''));
}

function getCompareDashboard(filters) {
  filters = filters || {};
  const sheet = reviewSheet_();
  const rows = readRows_(sheet);
  const counts = {};
  COMPARE_STATUSES.forEach(status => { counts[status] = 0; });
  rows.forEach(row => { if (row['審核狀態'] in counts) counts[row['審核狀態']] += 1; });
  const status = COMPARE_STATUSES.includes(filters.status) ? filters.status : 'accepted';
  const query = String(filters.query || '').toLowerCase().trim();
  const filtered = rows.filter(row => {
    if (row['審核狀態'] !== status) return false;
    if (filters.city && filters.city !== 'all' && row['縣市'] !== filters.city) return false;
    return !query || [row['來源標題'], row['AI摘要'], row['候選人／提出者'], row['縣市'], row['人工備註']].join(' ').toLowerCase().includes(query);
  });
  const direction = filters.sort === 'oldest' ? 1 : -1;
  filtered.sort((a, b) => direction * String(a['收集時間']).localeCompare(String(b['收集時間']), 'zh-Hant', {numeric: true}));
  const offset = Math.max(0, Number(filters.offset) || 0);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 50));
  const page = filtered.slice(offset, offset + limit);
  const records = page.length ? betaRecords_('candidates') : [];
  const urlIndex = {};
  records.forEach(r => [r.source_url].concat(r.related_sources).forEach(url => {
    const key = normalizeUrl_(url); if (key) (urlIndex[key] = urlIndex[key] || []).push(r.id);
  }));
  const items = page.map(row => {
    const item = Object.assign({}, row);
    const content = parseContent_(row['寫入內容']) || {};
    const basis = Object.values(content).concat(row['政策主張／具體訴求'], row['AI摘要']).join(' ');
    item.fingerprint = fingerprint_(row);
    delete item['審核者'];
    item.table = tableOf_(row);
    item.existing = existingRecords_(item.table, row, basis);
    item.urlHits = [...new Set(urlIndex[normalizeUrl_(row['來源網址'])] || [])];
    item.content = content;
    item.roster = rosterFor_(row);
    return item;
  });
  return {counts, items, totalFiltered: filtered.length, cities: [...new Set(rows.map(row => row['縣市']).filter(Boolean))].sort()};
}

function saveComparisonDecision(payload) {
  if (!payload || !Object.prototype.hasOwnProperty.call(OPERATIONS, payload.operation)) throw new Error('請選擇處理方式。');
  const operation = payload.operation, targetId = NEEDS_TARGET.includes(payload.operation) ? String(payload.targetId || '').trim() : '';
  const reason = String(payload.reason || '').trim(), note = String(payload.note || '').trim();
  const table = payload.table;
  if (!Object.prototype.hasOwnProperty.call(TABLES, table)) throw new Error('請選擇目的資料表。');
  const content = {};
  if (WRITES_CONTENT.includes(operation)) TABLES[table].fields.forEach(field => { const value = String((payload.content || {})[field] || '').trim(); if (value) content[field] = value; });
  if (operation === '新增' && !['policy_title', 'title', 'summary', 'concrete_proposals', 'requested_action'].some(field => content[field])) throw new Error('新增至少要有名稱、摘要或具體內容。');
  if (operation === '只補來源' && table !== 'candidates') throw new Error('這張資料表沒有補充來源欄位，請改用「更新既有資料」。');
  if (operation === '複核通過' && table !== 'candidates' && table !== 'civic_policy_calls') throw new Error('這張資料表沒有複核狀態。');
  if (NEEDS_TARGET.includes(operation) && !targetId) throw new Error('請指定原筆 ID。');
  if (NEEDS_REASON.includes(operation) && !reason) throw new Error('「' + operation + '」要填理由。');
  if ((operation === '不收錄' || operation === '待查') && !note) throw new Error(operation === '待查' ? '請寫下待查事項。' : '請寫下不收錄的原因。');
  if (targetId && !betaRecords_(table).some(r => r.id === targetId)) throw new Error('beta 資料裡找不到原筆 ID：' + targetId);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = reviewSheet_();
    const row = locateRow_(sheet, payload, ['accepted', 'pending_check', 'ready_to_write']);
    const current = readRow_(sheet, row), roster = rosterFor_(current);
    const checks = runChecks({
      table, operation, content, roster, city: current['縣市'], actor: current['候選人／提出者'], date: current['發布日期'],
      source: current['原文對照'], claim: current['政策主張／具體訴求'], sourceTitle: current['來源標題'],
      record: targetId ? betaRecords_(table).find(r => r.id === targetId) : null,
      existing: operation === '新增' ? existingRecords_(table, current, '') : []
    });
    const at = level => checks.filter(c => c.level === level).map(c => c.name + '：' + c.text).join('；');
    const exception = String(payload.exception || '').trim();
    if (at('block')) throw new Error('還不能送出。' + at('block'));
    if (at('reason') && exception.length < 4) throw new Error('檢查不符，請修正或寫下例外理由。' + at('reason'));
    if (at('confirm') && payload.confirmed !== true) throw new Error('請先打開來源核對並勾選確認。' + at('confirm'));
    const columns = compareColumns_(sheet, true);
    ensureReviewStatusValidation_(sheet);
    const status = OPERATIONS[operation];
    // 先寫比對欄位，最後才改狀態：中途失敗時這筆仍停在原狀態，不會變成內容不完整的 ready_to_write。
    // 每一欄分開寫，失敗時錯誤訊息會指出是哪一欄（「審核資料」是表格，有類型的欄位會拒絕不合類型的值）。
    const put = (column, label, value) => {
      try { sheet.getRange(row, column).setValue(value); }
      catch (e) { throw new Error('寫入「' + label + '」欄（第 ' + column + ' 欄）失敗：' + e.message); }
    };
    put(columns['處理方式'], '處理方式', operation);
    put(columns['對應原筆ID'], '對應原筆ID', targetId);
    put(columns['寫入內容'], '寫入內容', Object.keys(content).length ? JSON.stringify(content) : '');
    put(columns['更正理由'], '更正理由', NEEDS_REASON.includes(operation) ? reason : '');
    put(columns['目的資料表'], '目的資料表', table);
    // 名冊已確定是誰時，政黨與職務以中選會為準（AGENTS.md「資料規則」）。
    if (operation === '新增' && table === 'candidates' && roster && roster.length === 1) {
      put(14, '政黨／提出者類型', rosterParty(roster[0].party));
      put(15, '職務', roster[0].office);
    }
    // 檢查紀錄接在人工備註後面；重新送出時換掉舊紀錄，保留原本的備註。
    const base = note || current['人工備註'].replace(/〔檢查〕.*$/, '');
    const record = [at('confirm') && '已開來源核對', at('reason') && '例外：' + exception].filter(Boolean).join('；');
    const remark = base + (record ? '〔檢查〕' + record : '');
    if (remark !== current['人工備註']) put(17, '人工備註', remark);
    put(18, '審核者', Session.getActiveUser().getEmail() || 'Google 審核者');
    put(19, '審核時間', new Date());
    put(8, '審核狀態', status);
    return {ok: true, rowNumber: row, status, fingerprint: rowFingerprint_(sheet, row)};
  } finally { lock.releaseLock(); }
}

// 比對頁「退回資訊蒐集」：回到 pending，保留已填的比對欄位供下次參考。
function returnToSources(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = reviewSheet_();
    const row = locateRow_(sheet, payload, ['accepted', 'pending_check', 'ready_to_write']);
    sheet.getRange(row, 8).setValue('pending');
    return {ok: true, rowNumber: row, status: 'pending'};
  } finally { lock.releaseLock(); }
}

// 資訊蒐集卡片：來源網址已在 beta 資料某筆的 source_url／related_sources 出現時提示。讀不到 beta 資料時不提示，不擋審核。
function addPublishedUrlHints_(items) {
  if (!items.length) return;
  let records;
  try { records = betaRecords_('candidates'); } catch (e) { return; }
  const index = {};
  records.forEach(r => [r.source_url].concat(r.related_sources).forEach(url => {
    const key = normalizeUrl_(url); if (key) (index[key] = index[key] || []).push(r.id);
  }));
  items.forEach(item => { item.urlHits = [...new Set(index[normalizeUrl_(item['來源網址'])] || [])]; });
}

// ── 批次核對（docs/REVIEW-CONSOLE-PIPELINE.md）───────────────────────────
// 官方文件與數字整批看：匯入 scripts/audit_sources.py 產生的 report.json，逐項確認抽查清單後核准整批。
const BATCH_SHEET = '批次核對';
const BATCH_HEADERS = ['批次鍵', '批次ID', '資料表', '匯入時間', '總項數', '程式比對結果', '新增筆數', '修改筆數', '刪除筆數', '檔案問題', '狀態', '人工備註', '審核者', '審核時間', '寫入commit'];
const BATCH_ITEM_SHEET = '批次核對項目';
const BATCH_ITEM_HEADERS = ['項目鍵', '批次鍵', '類別', '資料', '欄位', '本站內容', '來源網址', '程式比對', '說明', '人工結果', '備註', '審核者', '審核時間'];
const BATCH_GROUPS = {must: '必看', outlier: '大幅變動', weak: '抽查：程式無法確認', strong: '抽查：程式已核對'};

function ensureSheet_(name, headers) {
  const book = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = book.getSheetByName(name);
  if (!sheet) {
    sheet = book.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  if (headers.some((header, index) => current[index] !== header)) throw new Error('「' + name + '」分頁的欄位與程式版本不符。');
  return sheet;
}

// 全部以純文字寫入，避免「=」開頭的內容變成公式、日期或數字被改格式。
function appendText_(sheet, rows) {
  if (!rows.length) return;
  ensureGrid_(sheet, sheet.getLastRow() + rows.length, rows[0].length);
  const range = sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length);
  range.setNumberFormat('@');
  range.setValues(rows.map(row => row.map(value => String(value === undefined || value === null ? '' : value).slice(0, 5000))));
}

function withLock_(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return work(); } finally { lock.releaseLock(); }
}

function now_() { return Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd HH:mm:ss'); }
function reviewer_() { return Session.getActiveUser().getEmail() || 'Google 審核者'; }

function importBatch(report) {
  const id = String(report && report.batch || '').trim();
  if (!/^B\d{8}-\d+$/.test(id)) throw new Error('批次 ID 格式應為 B 加日期與序號，例如 B20261223-1。');
  const tables = Object.keys(report.tables || {});
  if (!tables.length || tables.some(table => !/^[a-z_]+$/.test(table))) throw new Error('這不是抽查工具產生的 report.json。');
  return withLock_(() => {
    const batches = ensureSheet_(BATCH_SHEET, BATCH_HEADERS), items = ensureSheet_(BATCH_ITEM_SHEET, BATCH_ITEM_HEADERS);
    const known = readRows_(batches).map(row => row['批次鍵']);
    if (tables.some(table => known.includes(id + '|' + table))) throw new Error('批次 ' + id + ' 已匯入過，修正後請換新的批次 ID。');
    const itemRows = [], batchRows = [];
    tables.forEach(table => {
      const result = report.tables[table], key = id + '|' + table, diff = result.diff || {};
      let number = 0;
      Object.keys(BATCH_GROUPS).forEach(group => ((result.review || {})[group] || []).forEach(item => {
        number += 1;
        itemRows.push([key + '|' + number, key, BATCH_GROUPS[group], item.key, item.field, item.value, item.source_url, item.level, item.detail, '', '', '', '']);
      }));
      const problems = (report.file_problems || []).concat(result.problems || []);
      batchRows.push([key, id, table, now_(), result.total, JSON.stringify(result.levels || {}), diff.added, diff.changed, diff.deleted, problems.join('；'), 'pending', '', '', '', '']);
    });
    // 先寫項目再寫批次：中途失敗時不會出現沒有抽查項目、可直接核准的批次。
    appendText_(items, itemRows);
    appendText_(batches, batchRows);
    return {ok: true, batches: batchRows.length, items: itemRows.length};
  });
}

function getBatchDashboard(filters) {
  const book = SpreadsheetApp.openById(SPREADSHEET_ID);
  const batches = book.getSheetByName(BATCH_SHEET), items = book.getSheetByName(BATCH_ITEM_SHEET);
  const counts = {pending: 0, approved: 0, returned: 0, written: 0};
  if (!batches || !items) return {counts, items: [], totalFiltered: 0, cities: []};
  const status = (filters && filters.status) in counts ? filters.status : 'pending';
  const rows = readRows_(batches), grouped = {};
  rows.forEach(row => { if (row['狀態'] in counts) counts[row['狀態']] += 1; });
  readRows_(items).forEach(item => { delete item['審核者']; (grouped[item['批次鍵']] = grouped[item['批次鍵']] || []).push(item); });
  const picked = rows.filter(row => row['狀態'] === status).reverse();
  return {counts, totalFiltered: picked.length, cities: [], items: picked.map(row => { delete row['審核者']; return Object.assign(row, {checks: grouped[row['批次鍵']] || []}); })};
}

function findByKey_(sheet, header, key) {
  const row = readRows_(sheet).filter(item => item[header] === key);
  if (row.length !== 1) throw new Error('找不到「' + key + '」，請重新整理。');
  return row[0];
}

function saveBatchChecks(payload) {
  const checks = payload && payload.checks;
  if (!Array.isArray(checks) || !checks.length || checks.some(c => !['正確', '有誤'].includes(c.result))) throw new Error('請標示「正確」或「有誤」。');
  if (checks.some(c => c.result === '有誤' && !String(c.note || '').trim())) throw new Error('標示「有誤」時，請在備註寫正確內容。');
  return withLock_(() => {
    const batch = findByKey_(ensureSheet_(BATCH_SHEET, BATCH_HEADERS), '批次鍵', payload.key);
    if (batch['狀態'] !== 'pending') throw new Error('這批已經處理過，不能再改抽查結果。');
    const sheet = ensureSheet_(BATCH_ITEM_SHEET, BATCH_ITEM_HEADERS), byKey = {};
    readRows_(sheet).forEach(item => { if (item['批次鍵'] === payload.key) byKey[item['項目鍵']] = item.rowNumber; });
    if (checks.some(c => !byKey[c.key])) throw new Error('抽查項目已變更，請重新整理。');
    checks.forEach(c => {
      const range = sheet.getRange(byKey[c.key], 10, 1, 4);
      range.setNumberFormat('@');
      range.setValues([[c.result, String(c.note || '').trim(), reviewer_(), now_()]]);
    });
    return {ok: true, saved: checks.length};
  });
}

function decideBatch(payload) {
  if (!payload || !['approved', 'returned'].includes(payload.decision)) throw new Error('請選擇核准或退回。');
  const note = String(payload.note || '').trim();
  if (payload.decision === 'returned' && !note) throw new Error('請寫下退回原因。');
  return withLock_(() => {
    const sheet = ensureSheet_(BATCH_SHEET, BATCH_HEADERS), batch = findByKey_(sheet, '批次鍵', payload.key);
    if (batch['狀態'] !== 'pending') throw new Error('這批已經處理過，請重新整理。');
    if (payload.decision === 'approved') {
      const checks = readRows_(ensureSheet_(BATCH_ITEM_SHEET, BATCH_ITEM_HEADERS)).filter(item => item['批次鍵'] === payload.key);
      if (batch['檔案問題']) throw new Error('原檔有問題，不能核准：' + batch['檔案問題']);
      if (!checks.length) throw new Error('這批沒有抽查項目，不能核准。');
      if (checks.some(item => !item['人工結果'])) throw new Error('還有 ' + checks.filter(item => !item['人工結果']).length + ' 項沒看完。');
      if (checks.some(item => item['人工結果'] === '有誤')) throw new Error('有項目標示「有誤」，請退回整批修正。');
    }
    const range = sheet.getRange(batch.rowNumber, 11, 1, 4);
    range.setNumberFormat('@');
    range.setValues([[payload.decision, note, reviewer_(), now_()]]);
    return {ok: true, status: payload.decision};
  });
}

// ── 複核與回報 ─────────────────────────────────────────────
// 待複核：已在網站上、review_status 仍是「AI初審待複核」的資料。回報：讀者表單寫入的「錯誤回報」分頁。
const REPORT_SHEET = '錯誤回報';
const REPORT_STATE = '處理狀態';
const FOLLOWUP_NOTE = {review: '由待複核清單送入', report: '由讀者回報送入'};
const OPEN_STATUSES = ['accepted', 'pending_check', 'ready_to_write'];

function reportRows_() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REPORT_SHEET);
  if (!sheet) return [];
  return readRows_(sheet).map(row => {
    const pick = prefix => { const key = Object.keys(row).find(name => name.indexOf(prefix) === 0); return key ? row[key] : ''; };
    const text = Object.keys(row).filter(name => name !== REPORT_STATE && name !== 'rowNumber').map(name => row[name]).join('\u001f');
    return {
      rowNumber: row.rowNumber, time: pick('時間戳記') || pick('Timestamp'), id: pick('資料 ID'), page: pick('頁面網址'), record: pick('哪一筆資料'), type: pick('問題類型'),
      detail: pick('說明'), evidence: pick('佐證來源網址'), hasContact: !!pick('聯絡方式'), state: row[REPORT_STATE] || '',
      fingerprint: Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text, Utilities.Charset.UTF_8))
    };
  }).filter(row => row.detail || row.type);
}

function findRecord_(id) {
  for (const table of Object.keys(TABLES)) {
    const record = betaRecords_(table).find(r => r.id === id);
    if (record) return {table, record};
  }
  return null;
}

function getFollowups() {
  const open = {};
  readRows_(reviewSheet_()).forEach(row => { if (OPEN_STATUSES.includes(row['審核狀態']) && row['對應原筆ID']) open[row['對應原筆ID']] = row['審核狀態']; });
  const reviews = [];
  ['candidates', 'civic_policy_calls'].forEach(table => betaRecords_(table).forEach(r => {
    if (r.review_status === 'AI初審待複核') reviews.push({table, id: r.id, city: r.city, office: r.office, actor: r.actor, heading: r.heading || r.summary.slice(0, 40), nature: r.content_nature, source_url: r.source_url, open: open[r.id] || ''});
  }));
  const reports = reportRows_().filter(row => !row.state).map(row => Object.assign(row, {found: !!(row.id && findRecord_(row.id)), open: open[row.id] || ''}));
  return {counts: {reviews: reviews.filter(r => !r.open).length, reports: reports.length}, reviews, reports};
}

function setReportState_(report, state) {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(REPORT_SHEET);
  const current = reportRows_().filter(row => row.fingerprint === report.fingerprint && !row.state);
  if (!current.length) throw new Error('這則回報已處理或已變更，請重新整理。');
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  let column = headers.indexOf(REPORT_STATE) + 1;
  if (!column) { column = headers.length + 1; ensureGrid_(sheet, 1, column); sheet.getRange(1, column).setValue(REPORT_STATE); }
  const target = current.find(row => row.rowNumber === report.rowNumber) || current[0];
  sheet.getRange(target.rowNumber, column).setValue(state);
}

// 在「審核資料」最後新增一列，帶入目前網站內容，接著走比對頁。
function sendToCompare(payload) {
  const kind = payload && payload.kind;
  if (!FOLLOWUP_NOTE[kind]) throw new Error('來源不正確。');
  const found = findRecord_(String(payload.id || ''));
  if (!found) throw new Error('beta 資料裡找不到這筆 ID，請先查明是哪一筆。');
  return withLock_(() => {
    const sheet = reviewSheet_(), {table, record} = found;
    if (readRows_(sheet).some(row => row['對應原筆ID'] === record.id && OPEN_STATUSES.includes(row['審核狀態']))) throw new Error('這筆已在比對頁處理中。');
    const report = kind === 'report' ? reportRows_().find(row => row.fingerprint === payload.fingerprint && !row.state) : null;
    if (kind === 'report' && !report) throw new Error('這則回報已處理或已變更，請重新整理。');
    const columns = compareColumns_(sheet, true), row = sheet.getLastRow() + 1;
    ensureGrid_(sheet, row, 1);
    const content = {};
    TABLES[table].fields.forEach(field => { if (record[field]) content[field] = record[field]; });
    const type = {civic_policy_calls: '民間政策訴求', local_cultural_issues: '地方文化議題'}[table] || '候選人政見';
    const note = FOLLOWUP_NOTE[kind] + (report ? '（' + report.type + '）：' + report.detail + (report.evidence ? '｜佐證：' + report.evidence : '') : '；請對照來源原文。');
    // 狀態最後才寫：中途失敗時這列沒有狀態，不會出現在任何清單。
    sheet.getRange(row, 1, 1, HEADERS.length).setValues([[
      type, new Date(), record.city, record.published_date, '', record.source_title, record.source_url, '', record.summary || '', '', '', '',
      record.actor, record.party, record.office || '不適用', record.concrete_proposals || record.requested_action || '', "'" + note, '', '', ''
    ]]);
    sheet.getRange(row, columns['對應原筆ID']).setValue(record.id);
    sheet.getRange(row, columns['寫入內容']).setValue(JSON.stringify(content));
    sheet.getRange(row, columns['目的資料表']).setValue(table);
    sheet.getRange(row, 8).setValue('accepted');
    if (report) setReportState_(report, '已送比對');
    return {ok: true, rowNumber: row};
  });
}

function closeReport(payload) {
  const note = String(payload && payload.note || '').trim();
  if (!note) throw new Error('請寫下不需修改的原因。');
  return withLock_(() => { setReportState_(payload, '不需修改：' + note); return {ok: true}; });
}
