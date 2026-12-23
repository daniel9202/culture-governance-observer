// 在本機模擬 Google Sheet，測試 apps-script/Code.gs 的存檔保護。不連網、不碰真實資料。
// 用法：node scripts/test_review_console.mjs
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');

class Sheet {
  // 格線大小和真的 Sheet 一樣有上限，超出就報錯；預設剛好等於現有資料。
  constructor(name, rows, maxRows = rows.length, maxColumns = Math.max(1, ...rows.map(r => r.length))) { Object.assign(this, {name, rows, maxRows, maxColumns}); }
  getLastRow() { let n = this.rows.length; while (n && !this.rows[n - 1].some(v => v !== '' && v !== undefined)) n--; return n; }
  getLastColumn() { return Math.max(0, ...this.rows.map(r => r.length)); }
  getMaxRows() { return Math.max(this.maxRows, this.rows.length); }
  getMaxColumns() { return Math.max(this.maxColumns, this.getLastColumn()); }
  insertRowsAfter(after, n) { assert.equal(after, this.getMaxRows()); this.maxRows = after + n; }
  insertColumnsAfter(after, n) { assert.equal(after, this.getMaxColumns()); this.maxColumns = after + n; }
  setFrozenRows() {}
  getRange(row, col, h = 1, w = 1) {
    if (row < 1 || col < 1 || row + h - 1 > this.getMaxRows() || col + w - 1 > this.getMaxColumns()) throw new Error('範圍超出工作表：' + [this.name, row, col, h, w].join());
    const sheet = this, text = v => v instanceof Date ? v.toISOString() : v === undefined ? '' : String(v).replace(/^'/, '');
    return {
      getDisplayValues: () => Array.from({length: h}, (_, i) => Array.from({length: w}, (_, j) => text(sheet.rows[row - 1 + i]?.[col - 1 + j]))),
      getValues() { return this.getDisplayValues(); },
      getDisplayValue() { return this.getDisplayValues()[0][0]; },
      setValue(v) { this.setValues([[v]]); },
      setValues(values) {
        assert.equal(values.length, h); values.forEach(v => assert.equal(v.length, w));
        values.forEach((v, i) => { const r = sheet.rows[row - 1 + i] ??= []; v.forEach((x, j) => { while (r.length < col + j) r.push(''); r[col - 1 + j] = x; }); });
      },
      setNumberFormat() {}, setDataValidation() {}, copyTo() {}
    };
  }
}

export function createConsole() {
  const sheets = {}, cache = {};
  const context = vm.createContext({
    console, URL,
    SpreadsheetApp: {
      openById: () => ({getSheetByName: n => sheets[n] || null, insertSheet: n => sheets[n] = new Sheet(n, [], 1000, 26)}),
      flush() {}, newDataValidation: () => ({requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() {}}), CopyPasteType: {}
    },
    LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
    Session: {getActiveUser: () => ({getEmail: () => 'tester@example.com'})},
    CacheService: {getScriptCache: () => ({get: k => cache[k] ?? null, getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), put(k, v) { cache[k] = v; }, putAll(o) { Object.assign(cache, o); }})},
    UrlFetchApp: {fetch: url => ({getResponseCode: () => 200, getContentText: () => read('data/' + url.split('/').pop())})},
    Utilities: {DigestAlgorithm: {MD5: 1}, Charset: {UTF_8: 1}, computeDigest: (_, t) => crypto.createHash('md5').update(t).digest(), base64Encode: b => b.toString('base64'), formatDate: d => d.toISOString()},
    ScriptApp: {getService: () => ({getUrl: () => 'http://localhost/dev'})}
  });
  vm.runInContext(read('apps-script/Code.gs'), context);
  const headers = vm.runInContext('HEADERS', context);
  const seed = (actor, over = {}) => { const o = {'資料類型': '候選人政見', '收集時間': '2026-12-20', '縣市': '臺北市', '發布日期': '2026-12-01', '來源標題': '測試來源', '來源網址': 'https://example.com/a', '審核狀態': 'pending', 'AI摘要': '摘要', '候選人／提出者': actor, '職務': '縣市議員', '政策主張／具體訴求': actor + '的主張', ...over}; return headers.map(h => o[h] || ''); };
  sheets['審核資料'] = new Sheet('審核資料', [[...headers], seed('甲'), seed('綜合報導')]);
  sheets['錯誤回報'] = new Sheet('錯誤回報', [['時間戳記', '資料 ID（由網站自動帶入，不用填）', '頁面網址（由網站自動帶入，不用填）', '哪一筆資料', '問題類型', '說明', '佐證來源網址', '聯絡方式']]);
  return {sheets, seed, call: (name, ...args) => JSON.parse(JSON.stringify(vm.runInContext(name, context)(...structuredClone(args)) ?? null))};
}

function tests() {
  const T = {};
  const review = c => c.sheets['審核資料'].rows;
  const split = c => {
    const x = c.call('getDashboard', {status: 'pending'}).items.find(i => i['候選人／提出者'] === '綜合報導');
    c.call('splitReview', {rowNumber: x.rowNumber, sourceUrl: x['來源網址'], fingerprint: x.fingerprint, items: ['乙', '丙'].map(actor => ({actor, office: '市議員', policy: actor + '的政策'}))});
    return c.call('getCompareDashboard', {status: 'accepted'}).items;
  };
  const decision = (x, over) => ({rowNumber: x.rowNumber, sourceUrl: x['來源網址'], fingerprint: x.fingerprint, table: 'candidates', operation: '新增', content: {summary: '內容'}, exception: '測試用假名，不在名冊', confirmed: true, ...over});
  const record = JSON.parse(read('data/candidates.json')).records.find(r => r.review_status === 'AI初審待複核');

  T['拆分後列移動，仍寫到正確的人'] = () => {
    const c = createConsole(), yi = split(c).find(i => i['候選人／提出者'] === '乙');
    review(c).splice(1, 1);
    const r = c.call('saveComparisonDecision', decision(yi));
    assert.equal(r.rowNumber, yi.rowNumber - 1);
    assert.deepEqual(review(c).slice(1).map(row => [row[12], row[7]]), [['綜合報導', 'split'], ['乙', 'ready_to_write'], ['丙', 'accepted']]);
  };
  T['同一筆在兩個視窗處理，後存的被擋下'] = () => {
    const c = createConsole(), yi = split(c)[0];
    c.call('saveComparisonDecision', decision(yi));
    assert.throws(() => c.call('saveComparisonDecision', decision(yi, {operation: '不收錄', note: 'x'})), /已被修改/);
  };
  T['存檔後用新指紋可以再改'] = () => {
    const c = createConsole(), yi = split(c)[0], r = c.call('saveComparisonDecision', decision(yi));
    assert.equal(c.call('saveComparisonDecision', decision({...yi, fingerprint: r.fingerprint}, {operation: '待查', note: '再查'})).status, 'pending_check');
  };
  T['舊頁面沒有指紋時擋下'] = () => { const c = createConsole(); assert.throws(() => c.call('saveReview', {rowNumber: 2, status: 'rejected', sourceUrl: 'https://example.com/a'}), /版本過舊/); };
  T['已寫入的列不能改'] = () => {
    const c = createConsole(); review(c)[1][7] = 'written';
    const x = c.call('getCompareDashboard', {status: 'written'}).items[0];
    assert.throws(() => c.call('saveComparisonDecision', decision(x)), /不能在這裡修改/);
    assert.throws(() => c.call('returnToSources', x), /不能在這裡修改/);
  };
  T['接受、退回資訊蒐集'] = () => {
    const c = createConsole(), x = c.call('getDashboard', {status: 'pending'}).items[0];
    c.call('saveReview', {rowNumber: x.rowNumber, sourceUrl: x['來源網址'], fingerprint: x.fingerprint, status: 'accepted', office: '市議員', actor: x['候選人／提出者']});
    const y = c.call('getCompareDashboard', {status: 'accepted'}).items[0];
    assert.equal(c.call('returnToSources', y).status, 'pending');
  };
  T['審核者 email 不送到頁面'] = () => { const c = createConsole(); split(c); for (const n of ['getDashboard', 'getCompareDashboard']) assert.ok(!JSON.stringify(c.call(n, {status: 'accepted'})).includes('tester@')); };
  T['更正與撤下必須有原筆與理由'] = () => {
    const c = createConsole(), x = split(c)[0];
    assert.throws(() => c.call('saveComparisonDecision', decision(x, {operation: '更正', reason: '錯字'})), /原筆 ID/);
    assert.throws(() => c.call('saveComparisonDecision', decision(x, {operation: '撤下', targetId: record.id})), /要填理由/);
    c.call('saveComparisonDecision', decision(x, {operation: '撤下', targetId: record.id, reason: '歸錯人'}));
    const saved = c.call('getCompareDashboard', {status: 'ready_to_write'}).items[0];
    assert.equal(saved['處理方式'], '撤下'); assert.equal(saved['寫入內容'], '');
  };
  T['民間訴求寫進自己的資料表'] = () => {
    const c = createConsole(); review(c).push(c.seed('某團體', {'資料類型': '公民政策倡議', '縣市': '新北市', '審核狀態': 'accepted', '職務': '不適用', '來源網址': 'https://example.com/c'}));
    const x = c.call('getCompareDashboard', {status: 'accepted'}).items[0];
    assert.equal(x.table, 'civic_policy_calls'); assert.ok(x.existing.length);
    c.call('saveComparisonDecision', decision(x, {table: x.table, content: {requested_action: '保存', policy_title: '不屬於這張表'}}));
    const saved = c.call('getCompareDashboard', {status: 'ready_to_write'}).items[0];
    assert.deepEqual(saved.content, {requested_action: '保存'}); assert.equal(saved['目的資料表'], 'civic_policy_calls');
  };
  T['AR:AW 已被占用時不覆蓋'] = () => { const c = createConsole(), x = split(c)[0]; review(c)[0][45] = '別的欄位'; assert.throws(() => c.call('saveComparisonDecision', decision(c.call('getCompareDashboard', {status: 'accepted'}).items.find(i => i.rowNumber === x.rowNumber))), /已有其他欄名/); };
  T['待複核送進比對頁，不能重複送'] = () => {
    const c = createConsole(), before = c.call('getFollowups');
    assert.equal(before.counts.reviews, JSON.parse(read('data/candidates.json')).records.concat(JSON.parse(read('data/civic_policy_calls.json')).records).filter(r => r.review_status === 'AI初審待複核').length);
    c.call('sendToCompare', {kind: 'review', id: record.id});
    assert.throws(() => c.call('sendToCompare', {kind: 'review', id: record.id}), /處理中/);
    const x = c.call('getCompareDashboard', {status: 'accepted'}).items[0];
    assert.equal(x['對應原筆ID'], record.id);
    c.call('saveComparisonDecision', decision(x, {operation: '複核通過', targetId: record.id}));
    assert.equal(c.call('getFollowups').counts.reviews, before.counts.reviews - 1);
  };
  T['讀者回報：送比對、結案，不外送聯絡方式'] = () => {
    const c = createConsole(), s = c.sheets['錯誤回報'];
    s.rows.push(['2026-12-22', record.id, '', '某筆', '內容有誤', '錯字', '', 'reader@example.com'], ['2026-12-22', '', '', '', '其他', '建議', '', '']);
    const f = c.call('getFollowups');
    assert.equal(f.counts.reports, 2); assert.ok(!JSON.stringify(f).includes('reader@')); assert.equal(f.reports[1].found, false);
    c.call('sendToCompare', {kind: 'report', ...f.reports[0], id: record.id, kind: 'report'});
    assert.throws(() => c.call('closeReport', {...f.reports[1], note: ''}), /原因/);
    c.call('closeReport', {...f.reports[1], note: '非錯誤'});
    assert.equal(c.call('getFollowups').counts.reports, 0);
    assert.match(c.call('getCompareDashboard', {status: 'accepted'}).items[0]['人工備註'], /讀者回報.*錯字/);
  };
  // 用名冊裡真的有的人，加上不同的來源原文，測新增時的把關。
  const person = JSON.parse(read('data/registered_candidates.json')).records.find(r => r.party === '無' && r.city === '臺北市');
  const ready = (over = {}, source) => {
    const c = createConsole(), rows = review(c); rows.push(c.seed(person.candidate, {'審核狀態': 'accepted', '政黨／提出者類型': '候選人', '職務': '不適用', '政策主張／具體訴求': '推動閒置空間活化。', '人工備註': '原有備註', ...over}));
    if (source !== undefined) { while (rows[0].length < 30) rows[0].push(''); rows[0][29] = '原文對照'; rows[3][29] = source; }
    const x = c.call('getCompareDashboard', {status: 'accepted'}).items[0];
    return {c, x, row: () => review(c)[3], save: more => c.call('saveComparisonDecision', decision(x, {exception: '', confirmed: false, content: {summary: '摘要', concrete_proposals: '推動閒置空間活化。'}, ...more}))};
  };
  T['把關：原文相符可直接送出，政黨與職務依名冊'] = () => {
    const r = ready({}, '他表示，將推動閒置空間活化。並增加經費。'); r.save();
    assert.equal(r.row()[7], 'ready_to_write'); assert.equal(r.row()[13], '無黨籍'); assert.equal(r.row()[14], person.office); assert.equal(r.row()[16], '原有備註');
  };
  T['把關：改寫原文要寫例外理由，並留下紀錄'] = () => {
    const r = ready({}, '他表示，將推動閒置空間再利用。'); assert.throws(() => r.save(), /找不到：「推動閒置空間活化。」/); assert.throws(() => r.save({confirmed: true, exception: '好'}), /例外理由/);
    assert.equal(r.row()[7], 'accepted');
    const saved = r.save({exception: '原頁圖片上的字句'}); assert.equal(r.row()[16], '原有備註〔檢查〕例外：原頁圖片上的字句');
    r.c.call('saveComparisonDecision', decision({...r.x, fingerprint: saved.fingerprint}, {content: {summary: '摘要', concrete_proposals: '推動閒置空間活化。'}, exception: '第二次的理由'}));
    assert.equal(r.row()[16], '原有備註〔檢查〕例外：第二次的理由');
  };
  T['把關：沒有原文、原文就是主張時，不能算通過'] = () => {
    for (const source of [undefined, '', '推動閒置空間活化。']) { const r = ready({}, source); assert.throws(() => r.save(), /勾選確認/); r.save({confirmed: true}); assert.match(r.row()[16], /已開來源核對/); }
  };
  T['把關：不在名冊、缺日期、論述重複'] = () => {
    const source = '將推動閒置空間活化。另有說明。';
    assert.throws(() => ready({'候選人／提出者': '查無此人'}, source).save(), /名冊中沒有/);
    assert.throws(() => ready({'發布日期': ''}, source).save({exception: '例外也不行', confirmed: true}), /發布日期/);
    ready({'發布日期': ''}, source).save({content: {summary: '摘要', concrete_proposals: '推動閒置空間活化。', editor_notes: '來源頁面沒有發布日期'}});
    assert.throws(() => ready({}, source).save({content: {summary: '推動閒置空間活化。', policy_argument: '閒置空間活化'}}), /請清空/);
  };
  T['把關：已收錄的主張不能無理由重複新增；更新時沿用的舊句不用重驗'] = () => {
    const old = JSON.parse(read('data/candidates.json')).records.find(r => r.concrete_proposals.length && r.office !== '縣轄市長'), text = old.concrete_proposals.join('||');
    const over = {'縣市': old.city, '候選人／提出者': old.candidate, '職務': old.office, '政策主張／具體訴求': text};
    assert.throws(() => ready(over, '前言。' + text).save({content: {summary: '摘要', concrete_proposals: text}}), /已全部收錄在/);
    ready(over, '完全不同的新報導').save({operation: '更新既有資料', targetId: old.id, reason: '補充', content: {concrete_proposals: text}});
  };
  T['把關：不收錄、待查、只補來源不受影響'] = () => {
    for (const more of [{operation: '不收錄', note: '非文化'}, {operation: '待查', note: '再查'}]) ready({'候選人／提出者': '查無此人', '發布日期': ''}).save(more);
    ready({}).save({operation: '只補來源', targetId: record.id});
  };
  T['Code.gs 與 Index.html 的共用檢查逐字相同'] = () => {
    const part = path => read(path).replace(/\r\n/g, '\n').match(/\/\/ >>> 共用檢查[\s\S]*?\/\/ <<< 共用檢查/)[0];
    assert.equal(part('apps-script/Index.html'), part('apps-script/Code.gs'));
  };
  const report = () => ({batch: 'B20261223-1', file_problems: [], tables: {central_finance: {total: 3, levels: {cell: 3}, diff: {added: 1, changed: 0, deleted: 0}, review: {must: [{key: '2024', field: 'f', value: '=1+1', source_url: 'https://example.com', level: 'miss', detail: ''}], strong: [{key: '2023', field: 'f', value: '2', source_url: '', level: 'cell', detail: ''}]}}}});
  T['批次：沒看完、有錯都不能核准'] = () => {
    const c = createConsole(); c.call('importBatch', report());
    assert.throws(() => c.call('importBatch', report()), /已匯入過/);
    const b = c.call('getBatchDashboard', {status: 'pending'}).items[0], key = b['批次鍵'];
    assert.equal(b.checks.length, 2);
    assert.throws(() => c.call('decideBatch', {key, decision: 'approved'}), /2 項沒看完/);
    assert.throws(() => c.call('saveBatchChecks', {key, checks: [{key: b.checks[0]['項目鍵'], result: '有誤'}]}), /正確內容/);
    c.call('saveBatchChecks', {key, checks: [{key: b.checks[0]['項目鍵'], result: '有誤', note: '應為 3'}, {key: b.checks[1]['項目鍵'], result: '正確'}]});
    assert.throws(() => c.call('decideBatch', {key, decision: 'approved'}), /退回整批/);
    assert.throws(() => c.call('decideBatch', {key, decision: 'returned'}), /退回原因/);
    c.call('decideBatch', {key, decision: 'returned', note: '一項錯'});
    assert.throws(() => c.call('saveBatchChecks', {key, checks: [{key: b.checks[0]['項目鍵'], result: '正確'}]}), /已經處理過/);
  };
  T['批次：全部正確才核准；原檔有問題不能核准'] = () => {
    for (const problems of [[], ['雜湊不符：a.pdf']]) {
      const c = createConsole(); c.call('importBatch', {...report(), file_problems: problems});
      const b = c.call('getBatchDashboard', {status: 'pending'}).items[0], key = b['批次鍵'];
      c.call('saveBatchChecks', {key, checks: b.checks.map(x => ({key: x['項目鍵'], result: '正確'}))});
      const approve = () => c.call('decideBatch', {key, decision: 'approved'});
      if (problems.length) assert.throws(approve, /原檔有問題/); else assert.equal(approve().status, 'approved');
    }
  };
  T['Code.gs 與 Index.html 的欄位清單一致'] = () => {
    const names = (text, pattern) => [...text.matchAll(pattern)];
    const server = vm.runInNewContext(read('apps-script/Code.gs').match(/const TABLES = (\{[\s\S]*?\n\});?/)[1].replace(/^/, '(') + ')');
    const client = vm.runInNewContext('(' + read('apps-script/Index.html').match(/^const TABLES=(.*);$/m)[1] + ')');
    for (const t of Object.keys(server)) assert.deepEqual([...client[t].fields.map(f => f[0])], [...server[t].fields]);
    assert.equal(names(JSON.stringify(Object.keys(client)), /"/g).length, Object.keys(server).length * 2);
  };
  let failed = 0;
  for (const [name, run] of Object.entries(T)) { try { run(); console.log('通過｜' + name); } catch (e) { failed++; console.log('失敗｜' + name + '\n' + e.stack); } }
  console.log(`${Object.keys(T).length - failed}／${Object.keys(T).length} 通過`);
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url.endsWith(encodeURI(process.argv[1].replace(/\\/g, '/').split('/').pop()))) tests();
