import {
  histories,
  params,
  remember,
  encodeCSV,
  save,
  select,
  ext,
  esc,
  num,
} from "./explore.js?v=20261222-2";

export const sections = {
  institutions: ["文化部與所屬機構預算", "central", "中央文化政策"],
  tracking: ["全國文化會議政策追蹤", "conference", "全國文化會議"],
  resources: ["縣市文化資源歷年比較", "local", "地方文化政策"],
  frequency: ["文化參與頻率", "reports-4", "文化參與調查"],
  downloads: ["資料下載中心", "library", "研究資料庫"],
};
const unique = (a) => [...new Set(a)];
function download(records, title) {
  const fields = Object.keys(records[0]);
  save(
    new Blob([encodeCSV([fields, ...records.map((r) => fields.map((k) => r[k]))])], {
      type: "text/csv;charset=utf-8",
    }),
    title + ".csv",
  );
}
let pending;
export async function observe(host, key, load, existing) {
  const [title, back, label] = sections[key];
  host.innerHTML = `<a class="back" href="#${back}">← ${label}</a><h1>${title}</h1><div class="observatory"><p role="status">載入資料中…</p></div>`;
  const panel = host.lastElementChild;
  try {
    pending ??= load("data/observatory.json?v=20261223-1");
    const { records, checked_on } = await pending;
    if (!panel.isConnected) return;
    panel.replaceChildren();
    const render = { institutions, tracking, resources, frequency, downloads };
    render[key](panel, { ...existing, ...records });
    panel.insertAdjacentHTML(
      "beforeend",
      `<p class="guide">資料核對日　${esc(checked_on)}　${key === "downloads" ? "" : '<a href="#downloads">下載完整資料 →</a>'}</p>`,
    );
  } catch (error) {
    pending = null;
    console.error(error);
    panel.textContent = "資料載入失敗，請重新整理或稍後再試。";
  }
}

function trends(host, options) {
  host.insertAdjacentHTML(
    "beforeend",
    `<div class="study"><div><h2>選擇指標</h2><div class="choices"></div><p class="guide"></p><div class="sources"></div></div><figure><div class="choices"></div><div class="viz"></div></figure></div>`,
  );
  const box = host.lastElementChild;
  const metric = select("metric", "指標", Object.keys(options));
  box.querySelector(".choices").append(metric);
  const draw = () => {
    const { rows, unit, name, value, url, note, credit, links, preferred, span } = options[metric.value];
    const groups = Object.create(null);
    for (const r of rows)
      (groups[r[name]] ??= []).push({
        year: +r.year,
        value: +r[value],
        source_url: r[url],
        span,
        note: r.table || note,
      });
    const controls = box.querySelector("figure .choices");
    controls.replaceChildren();
    box.querySelector(".guide").textContent = note;
    box.querySelector(".sources").innerHTML = links;
    histories(box.querySelector(".viz"), controls, metric.value, unit, groups, note, credit, preferred);
  };
  metric.onchange = () => {
    remember({ metric: metric.value, field: null, against: null });
    draw();
  };
  draw();
}

function directory(host, records, filters, placeholder, content, render, filename) {
  host.insertAdjacentHTML(
    "beforeend",
    `<div class="directory"><div class="choices"><input type="search" placeholder="${placeholder}" aria-label="${placeholder}"/></div><div class="choices"><span role="status"></span><button type="button">下載篩選結果 CSV</button></div><div class="results"></div><div class="choices"><button>上一頁</button><span></span><button>下一頁</button></div></div>`,
  );
  const root = host.lastElementChild,
    input = root.querySelector("input"),
    list = root.querySelector(".results");
  const [csv, prev, next] = root.querySelectorAll("button");
  const selectors = Object.entries(filters).map(([key, label]) => {
    const el = select(key, label, [label, ...unique(records.map((r) => r[key]))]);
    input.before(el);
    return [key, el];
  });
  input.value = params().get("q") || "";
  let page = Math.max(1, parseInt(params().get("page")) || 1);
  const refresh = () => {
    const query = input.value.trim().toLowerCase().replaceAll("台", "臺").split(/\s+/u);
    const matches = records.filter(
      (r) =>
        selectors.every(([k, s]) => !s.selectedIndex || r[k] === s.value) &&
        query.every((t) => content(r).toLowerCase().replaceAll("台", "臺").includes(t)),
    );
    const pages = Math.max(1, Math.ceil(matches.length / 10));
    page = Math.min(pages, page);
    root.querySelector('[role="status"]').textContent = matches.length
      ? `共 ${matches.length} 筆`
      : "查無符合資料，請更換條件。";
    list.innerHTML = matches
      .slice((page - 1) * 10, page * 10)
      .map(render)
      .join("");
    prev.parentElement.hidden = pages === 1;
    prev.disabled = page === 1;
    next.disabled = page === pages;
    prev.nextElementSibling.textContent = `第 ${page} / ${pages} 頁`;
    csv.disabled = !matches.length;
    csv.onclick = () => download(matches, filename);
    remember({
      q: input.value,
      page: page > 1 ? page : null,
      ...Object.fromEntries(selectors.map(([k, s]) => [k, s.selectedIndex ? s.value : null])),
    });
  };
  const reset = () => {
    page = 1;
    refresh();
  };
  for (const [, s] of selectors) s.onchange = reset;
  input.oninput = reset;
  for (const b of [prev, next])
    b.onclick = () => {
      page += b === prev ? -1 : 1;
      refresh();
      root.scrollIntoView();
    };
  refresh();
}

function institutions(host, { budget_books: books, institution_amounts: amounts }) {
  host.innerHTML =
    '<p>從文化部主管預算看各機關歲出，或查閱下方的行政法人、基金會與歷年預算書。　<a href="#central-0">全國文化財政 →</a></p>';
  const sets = {};
  for (const scope of ["主管歲出預算", "主管歲出決算", "行政法人支出預算"]) {
    const rows = amounts.filter((r) => r.scope === scope);
    const links = unique(
      rows.map((r) =>
        ext(
          r.source_url,
          scope.startsWith("主管")
            ? `${books.find((b) => b.book_id === r.book_id).year} 年主管預算書 p.${r.page}`
            : `${r.year} 年預算書 p.${r.page}`,
        ),
      ),
    ).join("<br>");
    sets[scope] = {
      rows,
      unit: "千元",
      name: "agency",
      value: "thousand",
      url: "source_url",
      links,
      credit: "預算書原表",
      note:
        scope === "主管歲出預算"
          ? "文化部主管歲出，經常門與資本門合計。選單中的文化部為本部，不含其他機關。"
          : scope === "主管歲出決算"
            ? "採主管預算書前年度決算欄。2023 年分項加總比原表合計 20,718,134 千元多 1 千元，照錄各項。"
            : "目前收錄國家表演藝術中心，2025 年採修訂版。機構支出含自有財源，不能與主管歲出相加。",
    };
  }
  trends(host, sets);
  host.insertAdjacentHTML(
    "beforeend",
    `<h2>法人與基金會支出預算</h2><p>2025 年各機構自編支出，單位為新臺幣千元。金額不代表文化部補助，點選金額可回查原表。</p><div class="ledger">${amounts
      .filter((r) => r.year === "2025" && !r.scope.startsWith("主管"))
      .sort((a, b) => b.thousand - a.thousand)
      .map((r) => `<div><b>${esc(r.agency)}</b>${ext(r.source_url, num(+r.thousand))}</div>`)
      .join("")}</div>
 <h2>歷年預算書</h2><p>依機關原有文件名稱區分預算案、預算和修訂版。2027 年資料仍可能調整。清冊範圍依已取得的原檔，各機構涵蓋年度不同。</p>`,
  );
  directory(
    host,
    [...books].sort((a, b) => b.year - a.year),
    { category: "所有機構類型", year: "所有年度", agency: "所有機構" },
    "搜尋機構或文件名稱",
    (r) => [r.agency, r.document, r.year].join(" "),
    (r) =>
      `<div class="entry"><div><small>${r.year} 年 · ${esc(r.category)} · ${r.pages} 頁</small><b>${esc(r.agency)}　${esc(r.document)}</b></div><div>${ext(r.source_url, "來源")}　${ext(r.file_url, "預算書")}</div></div>`,
    "預算書目錄",
  );
}

// 多個單位分別回應時，response_unit 以「；」分隔，response_full 每段以「【單位】」開頭。
function replyHtml(parent) {
  const units = parent.response_unit.split("；");
  if (units.length < 2 || !units.every((unit) => parent.response_full.includes(`【${unit}】\n`)))
    return `<p>${esc(parent.response_full)}</p>`;
  return units
    .map((unit, i) => {
      const start = parent.response_full.indexOf(`【${unit}】\n`) + unit.length + 3;
      const end = i + 1 < units.length ? parent.response_full.indexOf(`【${units[i + 1]}】\n`) : undefined;
      return `<b>${esc(unit)}</b><p>${esc(parent.response_full.slice(start, end).trim())}</p>`;
    })
    .join("");
}

function tracking(host, { conference_tracking: records }) {
  host.innerHTML = `<p>依會議原表對照提問、政策建議與政府答覆。2021–2022 年收錄分區、專家論壇，2026 年收錄分區論壇及全國大會。辦理情形以文件發布時為準，回覆不代表已完成。</p><p class="guide">展開條目可查閱原文與頁碼。共用回應會標示原案與出處。　<a href="#conference">歷屆文件與白皮書 →</a></p>`;
  const byId = new Map(records.map((r) => [r.record_id, r]));
  const reply = (r) => byId.get(r.response_shared_with || r.record_id);
  directory(
    host,
    records,
    { edition: "所有屆次", stage: "所有會議", topic: "所有議題" },
    "搜尋建議、回應或單位",
    (r) => [r.record_id, r.topic, r.text, r.session, r.response_unit, reply(r).response_full].join(" "),
    (r) => {
      const parent = reply(r);
      return `<details><summary><small>${esc([r.edition, r.stage, r.session, r.topic].filter(Boolean).join(" · "))}　＃${esc(r.source_no)}</small><b>${esc(r.text.slice(0, 68))}${r.text.length > 68 ? "…" : ""}</b></summary>
 <div class="pair"><div><h3>${esc(r.record_type)}</h3><p>${esc(r.text)}</p>${ext(r.source_url, "原表 p." + r.pdf_pages.replaceAll(";", "、"))}</div>
 <div><h3>${esc(r.response_column_label)}</h3>${r.response_unit && !parent.response_full.startsWith("【" + parent.response_unit.split("；")[0] + "】\n") ? `<b>${esc(r.response_unit)}</b>` : ""}${r.response_shared_with ? `<small>與第 ${esc(parent.source_no)} 案共用回應　${ext(parent.source_url, "回應原頁")}</small>` : ""}${replyHtml(parent)}</div></div></details>`;
    },
    "會議建議與回應",
  );
}

function resources(host, { resource_history: rows }) {
  host.innerHTML =
    '<p>選擇一項指標，再加入第二個縣市。金額為當年新臺幣，未調整物價。　<a href="#compare">查看 2024 年全臺比較 →</a></p>';
  const sets = {};
  for (const [label, value, unit, url, note] of [
    [
      "每人文化預算",
      "per_capita",
      "元",
      "budget_url",
      "2020–2024 年文化支出預算除以同年 12 月底戶籍人口。為方便比較而換算，不代表居民實領金額。",
    ],
    ["文化支出預算", "budget", "元", "budget_url", "政事別文化支出預算，涵蓋地方政府各單位。"],
    ["展演場所", "venues", "處", "venues_url", "採文化部展演場所合計，包含學校、戶外及非專職場地。"],
    ["藝文活動", "events", "個", "events_url", "依文化部各縣市藝文活動個數合計，活動個數與演出場次不同。"],
    [
      "出席人次",
      "attendance_thousand",
      "千人次",
      "events_url",
      "依文化部各縣市藝文活動出席人次，同一人可重複計入。",
    ],
  ]) {
    const data = rows.filter((r) => r[value] !== "");
    const links =
      ext(data[0][url], "文化部統計原表") +
      (value === "per_capita"
        ? "<br>內政部年底人口　" + unique(data.map((r) => ext(r.population_url, r.year))).join("　")
        : "");
    sets[label] = { rows: data, unit, name: "city", value, url, note, credit: "文化部統計", links };
  }
  trends(host, sets);
}
function frequency(host, { participation_frequency: rows }) {
  host.innerHTML =
    "<p>以全體受訪者為分母，包含未參與者。電影、表演與展覽看每年次數，閱讀和廣電看每週時數。不同單位分圖比較。</p>";
  const sets = {};
  for (const unit of ["次／年", "小時／週"]) {
    const data = rows.filter((r) => r.unit === unit);
    sets[unit === "次／年" ? "每年參與次數" : "每週閱讀與收聽收視時數"] = {
      rows: data,
      unit,
      name: "activity",
      value: "value",
      url: "source_url",
      span: true,
      preferred: unit === "次／年" ? "電影" : "書籍",
      note: "前五期採《文化參與概況》表 2（暫時性資料），2024–2025 期採《2025 文化統計》表 3-5-3 的年度欄。",
      credit: "文化部原表",
      links:
        ext(data[0].source_url, "文化參與概況 · 表 2") +
        "<br>" +
        ext(data.at(-1).source_url, "2025 文化統計 · 表 3-5-3"),
    };
  }
  trends(host, sets);
}
function downloads(host, d) {
  host.innerHTML =
    "<p>整份資料以 UTF-8 CSV 提供，每列保留來源。進入圖表頁可選擇比較項目，下載圖表 PNG 或目前選取的數值。原始報告請從各系列頁查閱。</p>";
  const sets = [
    ["中央文化財政", d.central, "central-0", "文化部政事別文化支出預算、決算及總預算，單位為元。"],
    [
      "機關與法人預決算",
      d.institution_amounts,
      "institutions",
      "金額以千元計。按機關歲出與法人支出分列，書目編號可對照原書。",
    ],
    [
      "預算書目錄",
      d.budget_books,
      "institutions",
      "依原書版本分列，含頁數、原始網址與 SHA-256。預算案與法定預算分列。",
      true,
    ],
    [
      "全國文化會議建議與回應",
      d.conference_tracking,
      "tracking",
      "每列一項提問或建議，共用回應編號（response_shared_with）對應原案編號（record_id）。",
      true,
    ],
    [
      "縣市文化資源",
      d.resource_history,
      "resources",
      "各縣市每年一列。預算及人均預算為元，人口為人、場所為處、活動為個、出席為千人次。缺值留空。",
    ],
    [
      "縣市與全國指標",
      d.regional_indicators,
      "compare",
      "按年度、指標與單位分列。全國暫時資料與縣市年度表分開使用。",
    ],
    [
      "文化參與頻率",
      d.participation_frequency,
      "frequency",
      "以調查期起年標記，全體受訪者平均次數或時間，缺期不補值。",
    ],
    [
      "文化參與率",
      d.participation_metrics,
      "reports-4",
      "依調查期、活動及群體分列，定義與補充資料見各列說明。",
    ],
    [
      "文化幣",
      d.research_metrics.filter((r) => r.series === "文化幣"),
      "reports-1",
      "依使用報告的季度及年度分列，僅比較相同期間。",
    ],
    [
      "文化內容消費",
      d.research_metrics.filter((r) => r.series === "消費趨勢調查"),
      "reports-2",
      "採文策院歷年調查，依指標、年度、類別與單位分列。",
    ],
    ["研究報告目錄", d.reports, "library", "依出版系列、資料期間及文件分列，含官方原始連結。", true],
    [
      "學術研究書目",
      d.cpme_articles,
      "journal",
      "依期刊年份、期別、篇名與作者列出，附原文頁及已知 DOI。",
      true,
    ],
  ];
  for (const [title, rows, key, note, index] of sets) {
    const source = rows[0].source_url || rows[0].url;
    host.insertAdjacentHTML(
      "beforeend",
      `<div class="entry"><div><h3>${title}</h3><p>${note}</p><small>${num(rows.length)} 筆　${ext(source, "首筆來源")}</small></div><div class="choices"><a href="#${key}">${index ? "查閱資料" : "查看圖表"} →</a><button aria-label="下載${title} CSV">下載 CSV</button></div></div>`,
    );
    host.lastElementChild.querySelector("button").onclick = () => download(rows, title);
  }
}
