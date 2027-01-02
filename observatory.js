import {
  actions,
  histories,
  params,
  remember,
  encodeCSV,
  save,
  select,
  ext,
  esc,
  num,
} from "./explore.js?v=20270102-2";

export const sections = {
  institutions: ["文化部與所屬機構預算", "central", "文化統計"],
  subsidy: ["歷年中央補助", "central", "文化統計"],
  grants: ["文化部捐補助款對象分析", "central", "文化統計"],
  household: ["家庭文化支出", "central", "文化統計"],
  employment: ["文化就業", "central", "文化統計"],
  creative: ["文創產業統計", "central", "文化統計"],
  plans: ["施政計畫的變化", "policy", "文化政策"],
  fund: ["文化發展基金", "policy", "文化政策"],
  forums: ["三屆會議的議題比較", "meetings", "會議與白皮書"],
  tracking: ["會議與白皮書追蹤", "meetings", "會議與白皮書"],
  whitepaper: ["會議與白皮書追蹤", "meetings", "會議與白皮書"],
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
// 完整資料檔只抓一次，入口頁與各主題頁共用
export const observatoryData = (load) => (pending ??= load("data/observatory.json?v=20270102-1").catch((error) => {
    pending = null;
    throw error;
  }));
export async function observe(host, key, load, existing) {
  const [title, back, label] = sections[key];
  host.innerHTML = `<a class="back" href="#${back}">← ${label}</a><h1>${title}</h1><div class="observatory"><p role="status">載入資料中…</p></div>`;
  const panel = host.lastElementChild;
  try {
    const { records, checked_on } = await observatoryData(load);
    if (!panel.isConnected) return;
    panel.replaceChildren();
    const render = { institutions, plans, forums, subsidy, household, employment, creative, grants, fund, tracking, whitepaper, resources, frequency, downloads };
    const plan = "data/central_plan.json?v=20261224-4",
      issues = "data/conference_issues.json?v=20261224-3";
    const own = { plans: [plan], grants: [plan, "data/subsidy.json?v=20261225-1"], fund: [plan], forums: [issues], whitepaper: [issues], downloads: [plan, issues] }[key] || [];
    const extra = Object.assign({}, ...(await Promise.all(own.map((file) => load(file)))).map((d) => d.records));
    if (!panel.isConnected) return;
    render[key](panel, { ...existing, ...records, ...extra });
    panel.insertAdjacentHTML(
      "beforeend",
      `<p class="guide">資料核對日　${esc(checked_on)}　${key === "downloads" ? "" : '<a href="#downloads">下載完整資料 →</a>'}</p>`,
    );
  } catch (error) {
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
    const { rows, unit, name, value, url, note, credit, links, preferred, span, split } = options[metric.value];
    const groups = Object.create(null);
    for (const r of rows)
      (groups[r[name]] ??= []).push({
        year: +r.year,
        value: +r[value],
        source_url: r[url],
        parts: r.parts,
        span,
        split: +r.year === split,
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

function directory(host, records, filters, placeholder, content, render, filename, flat = (rows) => rows) {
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
    csv.onclick = () => download(flat(matches), filename);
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

// 版型元件：資料說明列、重點數字、比較表。之後的資料頁沿用同一組，標記都以 tp- 開頭。
// 金額一律由千元換算，1 億元以上用億元，以下用萬元。CSV 保留原單位。
const yi = (k) => (k / 1e5).toLocaleString("zh-TW", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (k) => (Math.abs(k) >= 1e5 ? yi(k) + " 億元" : num(k / 10) + " 萬元");
const signed = (n, text) => (n > 0 ? "+" : n < 0 ? "−" : "") + text;
const change = (now, before) => ({
  amount: signed(now - before, yi(Math.abs(now - before))),
  rate: signed(now - before, Math.abs((now / before - 1) * 100).toFixed(1) + "%"),
});
function facts(host, items) {
  host.insertAdjacentHTML(
    "beforeend",
    `<dl class="tp-facts">${items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`,
  );
}
// 把 items 依面積排進矩形，盡量接近正方形（squarified treemap）
function tile(items, x, y, w, h) {
  const boxes = new Map(),
    rest = [...items];
  let sum = rest.reduce((n, i) => n + i.value, 0);
  while (rest.length) {
    const scale = (w * h) / sum,
      side = Math.min(w, h);
    let row = [],
      size = 0,
      best = Infinity;
    while (rest.length) {
      const next = [...row, rest[0]],
        total = size + rest[0].value,
        depth = (total * scale) / side;
      const worst = Math.max(
        ...next.map((i) => {
          const length = (i.value * scale) / depth;
          return Math.max(length / depth, depth / length);
        }),
      );
      if (worst > best) break;
      best = worst;
      row = next;
      size = total;
      rest.shift();
    }
    const depth = (size * scale) / side;
    let at = 0;
    for (const i of row) {
      const length = (i.value * scale) / depth;
      boxes.set(i, w >= h ? [x, y + at, depth, length] : [x + at, y, length, depth]);
      at += length;
    }
    if (w >= h) {
      x += depth;
      w -= depth;
    } else {
      y += depth;
      h -= depth;
    }
    sum -= size;
  }
  return boxes;
}
// 增減的分級與顏色，圖例共用
const shifts = [
  { label: "減少超過 10%", test: (r) => r < -0.1, fill: "#b44824", dark: true },
  { label: "減少 1–10%", test: (r) => r < -0.01, fill: "#f0cdbd" },
  { label: "持平 ±1%", test: (r) => r <= 0.01, fill: "#e3e5e2" },
  { label: "增加 1–10%", test: (r) => r <= 0.1, fill: "#d6bfda" },
  { label: "增加超過 10%", test: () => true, fill: "#7a4a80", dark: true },
];
// 鳥瞰圖：面積代表數值。items: { name, label, short, value, before, lead }，lead 為主體，其餘可展開
function treemap(host, { items, total, group, before, detail }) {
  const rest = items.filter((i) => !i.lead),
    lead = items.find((i) => i.lead);
  host.innerHTML = `<div class="tp-map-head"><p class="tp-sum" aria-live="polite"></p><div class="tp-map-tools"><button type="button" data-act="open"></button><button type="button" data-act="tone"></button></div></div><div class="tp-map" role="group" aria-label="各機關金額，面積代表金額"></div><p class="tp-legend"></p><div class="tp-detail" aria-live="polite"></div>`;
  const map = host.querySelector(".tp-map"),
    [toggle, tone] = host.querySelectorAll(".tp-map-tools button"),
    info = host.querySelector(".tp-detail");
  const blocks = items.map((i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.title = i.label;
    b.setAttribute("aria-label", `${i.label} ${yi(i.value)} 億元`);
    b.onclick = () => {
      picked = picked === i ? null : i;
      update();
    };
    map.append(b);
    return b;
  });
  // 窄版放不下小區塊，先合成一塊，點選後展開
  const bundle = document.createElement("button");
  bundle.type = "button";
  bundle.innerHTML = `<b>${esc(group.label)}</b><span>${yi(group.value)} 億元</span><span>點選展開 →</span>`;
  bundle.onclick = () => {
    toggle.click();
    toggle.focus();
  };
  map.append(bundle);
  const narrow = () => map.clientWidth <= 900;
  let picked = items.find((i) => i.name === params().get("focus")) || null;
  let open = params().get("view") === "sub" && !picked?.lead;
  let shaded = params().get("color") === "change";
  const place = () => {
    const w = map.clientWidth,
      h = map.clientHeight;
    if (!w) return;
    // 寬版主體在左、窄版主體在上；展開後主體收合
    const wide = w > 600,
      merged = narrow() && !open,
      part = open ? 0 : lead.value / total.value;
    const boxes = wide
      ? tile(rest, w * part, 0, w * (1 - part), h)
      : tile(rest, 0, h * part, w, h * (1 - part));
    boxes.set(lead, wide ? [0, 0, w * part, h] : [0, 0, w, h * part]);
    bundle.hidden = !merged;
    const [bx, by] = wide ? [w * part, 0] : [0, h * part];
    bundle.style.cssText = `left:${bx}px;top:${by}px;width:${w - bx - 2}px;height:${h - by - 2}px`;
    items.forEach((i, n) => {
      const [x, y, bw, bh] = boxes.get(i),
        b = blocks[n],
        gone = i.lead ? open : merged;
      // 字級取放得下的最大值：先試全名，再試簡稱，最後才讓簡稱換行
      const fit = (text, sizes, digits, lines = 1) => {
        for (const size of sizes)
          for (const [px, py] of [[11, 9], [6, 5]]) {
            const width = bw - 4 - px * 2,
              height = bh - 4 - py * 2;
            if (
              width >= Math.max(Math.ceil(text.length / lines), digits) * size &&
              height >= size * 1.4 * (lines + 1)
            )
              return { size, small: px === 6 };
          }
      };
      const whole = fit(i.label, i.lead ? [26, 22, 20] : [22, 20, 18, 17], 5);
      const { size, small } = whole ||
        fit(i.short, [20, 18, 17, 16, 15, 14], 2.8) ||
        fit(i.short, [18, 17, 16, 15, 14], 2.8, 2) || { size: 14, small: true };
      const full = Boolean(whole);
      b.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, bw - 2)}px;height:${Math.max(0, bh - 2)}px;font-size:${size}px`;
      b.classList.toggle("is-gone", gone);
      b.classList.toggle("is-small", small);
      b.tabIndex = gone ? -1 : 0;
      b.innerHTML = `<b>${esc(full ? i.label : i.short)}</b><span>${yi(i.value)}${full ? " 億元" : ""}</span>`;
    });
  };
  const paint = () => {
    const s = shifts.find((x) => x.test(group.value / group.before - 1));
    bundle.style.background = shaded ? s.fill : "#7a4a80";
    bundle.style.color = !shaded || s.dark ? "#fff" : "#132f37";
    items.forEach((i, n) => {
      const s = shifts.find((x) => x.test(i.value / i.before - 1));
      blocks[n].style.background = shaded ? s.fill : i.lead ? "#e6d8e8" : "#7a4a80";
      blocks[n].style.color = (shaded ? s.dark : !i.lead) ? "#fff" : "#132f37";
      blocks[n].setAttribute("aria-pressed", i === picked);
    });
  };
  const update = () => {
    if (open && picked?.lead) picked = null;
    if (picked && !picked.lead && narrow()) open = true;
    const shown = open ? group : total;
    host.querySelector(".tp-sum").innerHTML =
      `<span>${esc(shown.label)}</span><b>${yi(shown.value)}<small>億元</small></b><span>${shown.note}</span>`;
    toggle.textContent = open ? "← 回到整體" : `展開 ${group.label}`;
    tone.textContent = "依增減上色";
    tone.setAttribute("aria-pressed", shaded);
    host.querySelector(".tp-legend").innerHTML = shaded
      ? `<span>較 ${before} 年</span>` + shifts.map((s) => `<span><i style="background:${s.fill}"></i>${s.label}</span>`).join("")
      : "<span>面積代表金額。點選區塊，查看該機關的增減與預算書。</span>";
    info.hidden = !picked;
    info.innerHTML = picked ? detail(picked) : "";
    remember({ view: open ? "sub" : null, focus: picked?.name || null, color: shaded ? "change" : null });
    place();
    paint();
  };
  toggle.onclick = () => {
    open = !open;
    if (!open && narrow()) picked = null;
    update();
  };
  tone.onclick = () => {
    shaded = !shaded;
    update();
  };
  update();
  // 第一次排版不播動畫，之後展開與縮放才有過場
  requestAnimationFrame(() => map.classList.add("is-ready"));
  let width = map.clientWidth;
  new ResizeObserver(() => {
    if (map.clientWidth && map.clientWidth !== width) {
      width = map.clientWidth;
      place();
      paint();
    }
  }).observe(map);
}
// rows: { name, cells: [{ html, label }], bar: 0–1 或 null, extra: html }
function comparison(caption, heads, rows) {
  return `<table class="tp-table" role="table"><caption>${caption}</caption><thead role="rowgroup"><tr role="row">${heads
    .map((h) => `<th role="columnheader" scope="col">${h}</th>`)
    .join("")}</tr></thead><tbody role="rowgroup">${rows
    .map(
      (r) =>
        `<tr role="row"${r.lead ? ' class="is-lead"' : ""}><th role="rowheader" scope="row">${esc(r.name)}</th><td role="cell" class="tp-bar">${
          r.bar === null ? "" : `<i aria-hidden="true" style="--share:${(r.bar * 100).toFixed(2)}%"></i>`
        }</td>${r.cells
          .map((c, i) => `<td role="cell" class="${i === r.cells.length - 1 ? "is-now" : ""}" data-label="${c.label}">${c.html}</td>`)
          .join("")}${r.extra === undefined ? "" : `<td role="cell" class="tp-change">${r.extra}</td>`}</tr>`,
    )
    .join("")}</tbody></table>`;
}
function institutions(host, { budget_books: books, institution_amounts: raw }) {
  // 2026 年起部分地方補助改列一般性補助款，加回各機關才能和前幾年比較；原始列照樣保留供下載
  const moved = raw.filter((r) => r.scope.startsWith("一般性補助款")),
    movedYi = (list) => (list.reduce((sum, r) => sum + +r.thousand, 0) / 1e5).toFixed(2),
    movedOf = (agency, year) => moved.filter((r) => r.agency === agency && r.year === year),
    amounts = raw
      .filter((r) => !moved.includes(r))
      .map((r) =>
        r.scope === "主管歲出預算"
          ? {
              ...r,
              printed: r.thousand,
              thousand: String(movedOf(r.agency, r.year).reduce((sum, m) => sum + +m.thousand, +r.thousand)),
            }
          : r,
      ),
    // 加回後的金額在原表查不到，出處要分開列：預算書上的歲出，和改列的補助
    partsOf = (printed, list) => [
      { label: `主管歲出 ${yi(printed.thousand)}`, url: printed.source_url },
      ...list.map((r) => ({ label: `${list.length > 1 ? r.agency : ""}改列補助 ${yi(r.thousand)}`, url: r.source_url })),
    ],
    partLinks = (parts) => parts.map((p) => ext(p.url, p.label)).join(""),
    movedNote = `2026 年起，部分給地方政府的補助改列在「直轄市及縣市政府一般性補助款」，不算在文化部主管歲出內，共 ${movedYi(moved)} 億元。為了和前幾年比較，這裡加回原機關：${moved.map((r) => `${r.agency} ${yi(r.thousand)} 億元`).join("、")}。`;
  const book = new Map(books.map((b) => [b.book_id, b]));
  const scopes = { 主管歲出預算: "預算", 主管歲出決算: "決算" };
  const years = books.map((b) => +b.year);
  host.innerHTML = `<p class="tp-lead">文化部及 10 個所屬機關的歲出，以及行政法人、基金會的支出預算與歷年預算書。</p>`;
  facts(host, [
    ["機關歲出", "預算 2016–2026 年、決算 2021–2024 年"],
    ["預算書", `${Math.min(...years)}–${Math.max(...years)} 年，共 ${num(books.length)} 份`],
    ["相關頁面", '<a href="#central-0">全國文化財政 →</a>'],
  ]);
  host.insertAdjacentHTML(
    "beforeend",
    `<section class="tp-section"><div class="tp-head"><h2>各機關歲出</h2><div class="tp-switch" role="group" aria-label="預算或決算">${Object.entries(
      scopes,
    )
      .map(([k, v]) => `<button type="button" value="${k}">${v}</button>`)
      .join("")}</div></div><div class="tp-body" aria-live="polite"></div><div class="tp-tools"></div></section>`,
  );
  const section = host.lastElementChild,
    body = section.querySelector(".tp-body"),
    buttons = [...section.querySelectorAll(".tp-switch button")];
  // 區塊放不下全名時用的簡稱
  const shortNames = {
    影視及流行音樂產業局: "影視局",
    文化資產局: "文資局",
    國立傳統藝術中心: "傳藝中心",
    國家人權博物館: "人權館",
    國立臺灣美術館及所屬: "國美館",
    國立臺灣工藝研究發展中心: "工藝中心",
    國立臺灣歷史博物館: "臺史博",
    國立臺灣博物館: "臺博館",
    國立臺灣史前文化博物館: "史前館",
    國立臺灣文學館: "臺文館",
  };
  // 預算書清冊的影視局用全名
  const bookName = (agency) => books.find((b) => b.agency === agency || b.agency === "文化部" + agency)?.agency;
  const drawAgencies = (scope) => {
    for (const b of buttons) b.setAttribute("aria-pressed", b.value === scope);
    const rows = amounts.filter((r) => r.scope === scope);
    // 表格只列近年，更早的年度看下方歷年圖
    const span = unique(rows.map((r) => r.year)).sort().slice(scope === "主管歲出預算" ? -3 : -2);
    const [before, now] = span.slice(-2);
    const at = (agency, year) => rows.find((r) => r.agency === agency && r.year === year);
    const total = (year, test = () => true) =>
      rows.filter((r) => r.year === year && test(r)).reduce((sum, r) => sum + +r.thousand, 0);
    const own = (r) => r.agency === "文化部",
      sub = (r) => !own(r);
    const against = (test) => {
      const c = change(total(now, test), total(before, test));
      return `較 ${before} 年 ${c.amount} 億元（${c.rate}）`;
    };
    const agencies = unique(rows.map((r) => r.agency)).sort(
      (a, b) => (b === "文化部") - (a === "文化部") || at(b, now).thousand - at(a, now).thousand,
    );
    const widest = Math.max(...agencies.filter((a) => a !== "文化部").map((a) => +at(a, now).thousand));
    const word = scopes[scope];
    const sources = unique(
      rows.filter((r) => span.includes(r.year)).map((r) => ext(r.source_url, `${book.get(r.book_id).year} 年主管預算書 p.${r.page}`)),
    ).join("　");
    const note =
      scope === "主管歲出預算"
        ? "經常門與資本門合計。合計為本站加總各機關金額，2026 年含改列的地方補助。不含前瞻基礎建設等特別預算。"
        : "採主管預算書的前年度決算欄。合計為本站加總各機關金額，2023 年比原表合計 20,718,134 千元多 1 千元。";
    body.innerHTML =
      (scope === "主管歲出預算"
        ? `<p class="tp-moved">${movedNote}預算書上的主管歲出原為 ${yi(total(now) - moved.reduce((sum, r) => sum + +r.thousand, 0))} 億元。　${moved.map((r) => ext(r.source_url, `${r.agency} p.${r.page}`)).join("　")}</p>`
        : "") +
      `<div class="tp-map-host"></div>` +
      comparison(
        `單位：億元。長條比較 ${now} 年所屬機關的${word}，不含文化部本部。點選金額可查原表${scope === "主管歲出預算" ? "，加回地方補助的機關另列兩筆出處" : ""}。`,
        ["機關", `<span class="tp-hide">${now} 年長條</span>`, ...span.map((y) => y + " 年"), `較 ${before} 年`],
        agencies.map((a) => {
          const c = change(+at(a, now).thousand, +at(a, before).thousand);
          return {
            name: a === "文化部" ? "文化部本部" : a,
            lead: a === "文化部",
            bar: a === "文化部" ? null : at(a, now).thousand / widest,
            cells: span.map((y) => ({
              label: y,
              html:
                scope === "主管歲出預算" && movedOf(a, y).length
                  ? `${yi(at(a, y).thousand)}<small class="tp-parts">${partLinks(partsOf({ ...at(a, y), thousand: at(a, y).printed }, movedOf(a, y)))}</small>`
                  : `<a href="${esc(at(a, y).source_url)}" target="_blank" rel="noopener">${yi(at(a, y).thousand)}</a>`,
            })),
            extra: `${c.amount}<small>${c.rate}</small>`,
          };
        }),
      ) +
      `<p class="tp-note">${note}<br>原表：${sources}</p>`;
    treemap(body.querySelector(".tp-map-host"), {
      before,
      items: agencies.map((a) => ({
        name: a,
        label: a === "文化部" ? "文化部本部" : a,
        short: a === "文化部" ? "文化部本部" : shortNames[a] || a,
        value: +at(a, now).thousand,
        before: +at(a, before).thousand,
        lead: a === "文化部",
      })),
      total: { label: `${now} 年${word}合計`, value: total(now), note: against() },
      group: {
        label: `${agencies.length - 1} 個所屬機關`,
        value: total(now, sub),
        before: total(before, sub),
        note: `占合計 ${((total(now, sub) / total(now)) * 100).toFixed(1)}%，${against(sub)}`,
      },
      detail: (i) => {
        const c = change(i.value, +at(i.name, before).thousand);
        const count = books.filter((b) => b.agency === bookName(i.name)).length;
        return `<h3>${esc(i.label)}</h3><p>${now} 年${word} ${yi(i.value)} 億元，較 ${before} 年 ${c.amount} 億元（${c.rate}）。</p><p class="tp-links">${ext(at(i.name, now).source_url, "預算書原表")}${scope === "主管歲出預算" ? movedOf(i.name, now).map((r) => ext(r.source_url, `改列的地方補助 ${yi(r.thousand)} 億元`)).join("") : ""}${count ? `<button type="button" data-books="${esc(bookName(i.name))}">查看 ${count} 份預算書 ↓</button>` : "<span>預算書尚未收錄</span>"}</p>`;
      },
    });
    const tools = section.querySelector(".tp-tools");
    actions(tools, () => ({
      title: `文化部主管各機關歲出${word}`,
      note: `${now} 年，單位為億元。${note}`,
      rows: [["機關", `${now} 年（億元）`], ...agencies.map((a) => [a, yi(at(a, now).thousand)])],
      raw: [
        ["項目", "機關", "年度", "金額", "單位", "來源"],
        // 照原表分列，改列的補助另成一列，每個金額都能對回出處
        ...[...rows, ...(scope === "主管歲出預算" ? moved : [])]
          .filter((r) => span.includes(r.year))
          .map((r) => [r.scope, r.agency, r.year, r.printed ?? r.thousand, "千元", r.source_url]),
      ],
    }));
  };
  const wanted = params().get("metric");
  drawAgencies(Object.hasOwn(scopes, wanted) ? wanted : "主管歲出預算");
  for (const b of buttons)
    b.onclick = () => {
      remember({ metric: b.value, field: null, against: null });
      drawAgencies(b.value);
    };

  host.insertAdjacentHTML("beforeend", `<section class="tp-section"><div class="tp-head"><h2>歷年變化</h2></div></section>`);
  const past = {};
  for (const [label, scope] of [["歷年歲出預算", "主管歲出預算"], ["歷年歲出決算", "主管歲出決算"]]) {
    const list = amounts.filter((r) => r.scope.startsWith(scope)),
      sum = {};
    for (const r of list) if (r.scope === scope) sum[r.year] = (sum[r.year] || 0) + +r.thousand;
    past[label] = {
      rows: [
        ...Object.entries(sum).map(([year, thousand]) => {
          const own = scope === "主管歲出預算" ? moved.filter((r) => r.year === year) : [],
            { source_url } = list.find((r) => r.year === year && r.agency === "文化部"),
            printed = thousand - own.reduce((total, r) => total + +r.thousand, 0);
          return { agency: "合計", year, thousand, source_url, parts: own.length ? partsOf({ thousand: printed, source_url }, own) : null };
        }),
        ...list.map((r) => {
          const own = r.scope === "主管歲出預算" ? movedOf(r.agency, r.year) : [];
          return { ...r, parts: own.length ? partsOf({ ...r, thousand: r.printed }, own) : null };
        }),
      ].map((r) => ({ ...r, agency: r.agency === "文化部" ? "文化部本部" : r.agency, yi: +(r.thousand / 1e5).toFixed(2) })),
      unit: "億元",
      name: "agency",
      value: "yi",
      url: "source_url",
      preferred: "合計",
      note:
        "合計為本站加總，未調整物價。" +
        (scope === "主管歲出預算"
          ? "採各年度預算書當年編列的數字。2018 年與官方統計表的主管預算相同，2016–2024 年的其他年度有 0.2% 到 2.8% 的差異，原因待查。文學館、臺史博 2021 年以前和人權館 2018 年以前的經費含在文化部本部，合計不重複計算。2026 年含改列一般性補助款的 " + movedYi(moved) + " 億元。不含前瞻基礎建設等特別預算。"
          : "採預算書的前年度決算欄。"),
      credit: "文化部及所屬機關預算書",
      links: "每一年的原表連結在圖表下方的「查看數值表與出處」。",
    };
  }
  trends(host.lastElementChild, past);

  const others = amounts
    .filter((r) => r.year === "2025" && !r.scope.startsWith("主管"))
    .sort((a, b) => b.thousand - a.thousand);
  host.insertAdjacentHTML(
    "beforeend",
    `<section class="tp-section"><div class="tp-head"><h2>行政法人與基金會支出</h2></div>${comparison(
      "2025 年各機構自編支出預算。點選金額可查原表。",
      ["機構", '<span class="tp-hide">2025 年長條</span>', "2025 年"],
      others.map((r) => ({
        name: r.agency.replace(/^財團法人/, ""),
        bar: r.thousand / others[0].thousand,
        cells: [
          {
            label: "2025",
            html: `<a href="${esc(r.source_url)}" target="_blank" rel="noopener">${money(+r.thousand)}</a>`,
          },
        ],
      })),
    )}<p class="tp-note">金額為各機構自編支出，不代表文化部補助，也不能與上方機關歲出相加。國家表演藝術中心的支出含自有財源，2025 年採修訂版，${amounts
      .filter((r) => r.scope === "行政法人支出預算" && r.year === "2026")
      .map((r) => `2026 年為 ${ext(r.source_url, money(+r.thousand))}`)}。</p></section>
<section class="tp-section tp-list"><div class="tp-head"><h2>歷年預算書</h2></div><p class="tp-note">依機關原有文件名稱區分預算案、預算和修訂版。2027 年資料仍可能調整，各機構涵蓋年度不同。</p></section>`,
  );
  directory(
    host.lastElementChild,
    [...books].sort((a, b) => b.year - a.year),
    { category: "所有機構類型", year: "所有年度", agency: "所有機構" },
    "搜尋機構或文件名稱",
    (r) => [r.agency, r.document, r.year].join(" "),
    (r) =>
      `<div class="tp-item"><b class="tp-year">${r.year}</b><div><b>${esc(r.agency)}</b><small>${esc(r.document)}・${esc(r.category)}・${r.pages} 頁</small></div><div class="tp-links">${ext(r.file_url, "預算書")}${ext(r.source_url, "來源頁")}</div></div>`,
    "預算書目錄",
  );
  const shelf = host.lastElementChild;
  body.onclick = (e) => {
    const name = e.target.closest("[data-books]")?.dataset.books;
    if (!name) return;
    for (const el of shelf.querySelectorAll("select")) {
      if ([...el.options].some((o) => o.value === name)) el.value = name;
      else el.selectedIndex = 0;
    }
    const search = shelf.querySelector("input");
    search.value = "";
    search.oninput();
    shelf.scrollIntoView();
  };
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

// 補助對象：只用預算書寫明的對象。縣市政府依業務分列，行政法人與財團法人列到各單位。
function grantsBudget(host, { grants: rows, special }) {
  const years = unique(rows.map((r) => +r.year)).sort((a, b) => a - b),
    kinds = ["縣市政府", "行政法人", "財團法人"],
    kindOf = (r) => (r.category.endsWith("政府") ? "縣市政府" : r.category),
    short = (s) => s.replaceAll(/行政法人|財團法人/g, ""),
    notes = {
      國家電影資料館: "2014 年改制為國家電影中心。",
      國家電影中心: "2020 年改制為行政法人國家電影及視聽文化中心，2021 年起列在行政法人。",
      國家電影及視聽文化中心: "前身為財團法人國家電影中心。",
      公共電視文化事業基金會: "2023 年起預算書併入兒少節目平臺等計畫，2024 年起再加入國際影音平臺，增加的金額有一部分是編列方式改變。",
      中華電視股份有限公司: "公司組織，公視基金會持股逾八成，所以列在這裡。2023 年起不再單獨編列，經費經由公視取得。",
      文化內容策進院: "只計預算書指名給文策院的金額，執行時另外核定的不在內。",
    },
    topicNotes = {
      博物館與地方文化館: "2025 年含地方藝文場館，2026 年起分開編列，兩年不宜直接比較。",
      文化場館建設: "2025 年的地方藝文場館列在「博物館與地方文化館」，兩年不宜直接比較。",
    };
  host.innerHTML = `<p class="tp-lead">文化部及所屬機關2013–2026 年編列補助縣市政府、行政法人與公設財團法人的預算。</p>
    <div class="choices plan-tools"></div><div class="grant-groups"></div>
    <section class="tp-section"><div class="tp-head"><h2>特別預算</h2></div><p class="tp-note">前瞻、紓困和災後重建另外編特別預算，一期常跨好幾年，不能和上面的年度金額相加。給縣市政府的是預估數，實際以審查結果為準。</p><div class="plan-rows special-rows"></div></section>
    <div class="plan-notes"><h2>怎麼看這些數字</h2>
    <p>每一列的長條只和自己比，最高的那一年畫滿，所以不同列的高度不能互相比較，請看右邊的金額。「沒有列出」是指預算書沒有指名這個對象，不一定完全沒有補助。</p>
    <p>金額是預算書編列的數字，不是實際撥付，也未調整物價。2026 年的縣市政府補助有一大部分改列在行政院的一般性補助款，這裡已經加回來。</p>
    <p>縣市政府的業務分類由本站依計畫內容歸類。預算書沒有寫明是哪個縣市，所以無法拆到各縣市；要看各縣市實際拿到多少，請看<a href="#subsidy?metric=${encodeURIComponent("全部業務的公款補助")}">歷年補助</a>。</p>
    <p>給民間團體和個人的補助名單，目前只有少數年度完整，整理完再放。</p></div>`;
  const pick = select("year", "年度", years.map(String).reverse()),
    wrap = document.createElement("label");
  wrap.append("年度", pick);
  host.querySelector(".plan-tools").append(wrap);
  const sum = (list) => list.reduce((s, r) => s + +r.thousand, 0),
    list = (items, label) =>
      `<ul class="plan-budget">${items
        .sort((a, b) => b.thousand - a.thousand)
        .map((r) => `<li><span>${esc(r.item)}<small>${esc([r.agency, label(r), r.note.replace("捐助表只寫團體，金額依計畫說明拆出", "")].filter(Boolean).join("　"))}</small></span><b>${money(+r.thousand)}</b>${ext(r.source_url, `第 ${r.page} 頁`)}</li>`)
        .join("")}</ul>`;
  const strip = (amounts, year) => {
    const top = Math.max(...amounts);
    return `<span class="plan-strip grant-strip" role="img" aria-label="${years.map((y, i) => `${y} 年${amounts[i] ? money(amounts[i]) : "沒有列出"}`).join("，")}">${years
      .map((y, i) => `<i${y === year ? ' class="on"' : ""} title="${y}　${amounts[i] ? money(amounts[i]) : "沒有列出"}">${amounts[i] ? `<u style="height:${Math.max(4, (amounts[i] / top) * 100)}%"></u>` : ""}</i>`)
      .join("")}</span>`;
  };
  const versus = (now, before, year) =>
    year === years[0] ? "" : !now ? "" : !before ? `${year - 1} 年沒有列出` : now === before ? `和 ${year - 1} 年相同` : `較 ${year - 1} 年 ${change(now, before).rate}`;
  const groups = kinds.map((kind) => {
    const own = rows.filter((r) => kindOf(r) === kind),
      name = (r) => (kind === "縣市政府" ? r.topic : short(r.recipient)),
      by = (items) => years.map((y) => sum(items.filter((r) => +r.year === y)));
    return {
      kind,
      total: by(own),
      parts: unique(own.map(name)).map((n) => {
        const items = own.filter((r) => name(r) === n);
        return { name: n, items, amounts: by(items) };
      }),
    };
  });
  const body = host.querySelector(".grant-groups");
  let open = params().get("unit");
  function draw() {
    const year = +pick.value,
      at = years.indexOf(year);
    body.innerHTML = groups
      .map(
        ({ kind, total, parts }) =>
          `<section class="tp-section"><div class="tp-head grant-head"><h2>${kind}</h2><p class="tp-sum"><span>${year} 年</span><b>${total[at] ? yi(total[at]) : "沒有列出"}${total[at] ? "<small>億元</small>" : ""}</b><span>${versus(total[at], total[at - 1], year)}</span></p></div>
          <div class="plan-rows"><div class="plan-head" aria-hidden="true"><span>${kind === "縣市政府" ? "業務" : "單位"}</span><span class="plan-strip">${years.map((y) => `<i${y === year ? ' class="on"' : ""}>${String(y).slice(2)}</i>`).join("")}</span><span>${year} 年</span><span>和前一年比</span></div>${[...parts]
            .sort((a, b) => b.amounts[at] - a.amounts[at] || sum(b.items) - sum(a.items))
            .map(
              (p) =>
                `<details data-unit="${esc(p.name)}"${p.name === open ? " open" : ""}><summary><b>${esc(p.name)}</b>${strip(p.amounts, year)}<span class="grant-now">${p.amounts[at] ? money(p.amounts[at]) : "沒有列出"}</span><span class="plan-move same">${versus(p.amounts[at], p.amounts[at - 1], year)}</span></summary><div class="plan-detail"></div></details>`,
            )
            .join("")}</div></section>`,
      )
      .join("");
    const fill = (el) => {
      const kind = groups.find((g) => g.parts.some((p) => p.name === el.dataset.unit)),
        p = kind.parts.find((x) => x.name === el.dataset.unit),
        now = p.items.filter((r) => +r.year === year),
        note = (kind.kind === "縣市政府" ? topicNotes : notes)[p.name];
      el.querySelector(".plan-detail").innerHTML =
        (note ? `<p class="tp-note">${note}</p>` : "") +
        (now.length ? list(now, (r) => (kind.kind === "縣市政府" ? (r.category === "直轄市政府" ? "直轄市" : "其他縣市") : "")) : `<p>${year} 年的預算書沒有列出。有列出的年度：${years.filter((y, i) => p.amounts[i]).join("、")}。</p>`);
    };
    for (const el of body.querySelectorAll("details")) {
      if (el.open) fill(el);
      el.ontoggle = () => {
        if (el.open && !el.querySelector(".plan-detail").innerHTML) fill(el);
        const now = el.open ? el.dataset.unit : open === el.dataset.unit ? null : open;
        if (now !== open) remember({ unit: (open = now) });
      };
    }
  }
  pick.onchange = () => {
    remember({ year: pick.value });
    draw();
  };
  draw();
  host.querySelector(".special-rows").innerHTML =
    `<div class="plan-head" aria-hidden="true"><span></span>${kinds.map((k) => `<span>${k}</span>`).join("")}</div>` +
    unique(special.map((r) => r.special_budget))
      .map((name) => {
        const own = special.filter((r) => r.special_budget === name && kinds.includes(kindOf(r)));
        if (!own.length) return "";
        return `<details><summary><b>${esc(name.replace("特別預算", ""))}<small>${esc(own[0].period)} 年</small></b>${kinds
          .map((k) => {
            const n = sum(own.filter((r) => kindOf(r) === k));
            return `<span><small>${k}</small>${n ? money(n) : "未指名"}</span>`;
          })
          .join("")}</summary><div class="plan-detail">${list(own, (r) => [r.category === "縣市政府" && !r.recipient ? "其他縣市" : "", r.category === "直轄市政府" && !r.recipient ? "直轄市" : "", short(r.recipient)].filter(Boolean).join(""))}</div></details>`;
      })
      .join("");
}

function fund(host, { fund: rows }) {
  const law = "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=H0170540",
    closed = unique(rows.filter((r) => r.basis === "決算").map((r) => r.year)),
    get = (year, item) => +(rows.find((r) => r.year === year && r.basis === "決算" && r.item === item)?.thousand || 0),
    page = (year) => rows.find((r) => r.year === year && r.basis === "決算" && r.item === "基金來源").source_url,
    names = {
      設置公共藝術提撥收入: "公共工程繳入的公共藝術經費",
      利息收入: "利息",
      受贈收入: "受贈",
      "傳統工藝、美術等購藏計畫": "購藏傳統工藝與美術作品",
      辦理公共藝術相關計畫: "公共藝術",
      一般行政管理計畫: "行政管理",
      多元文化友善平權推動計畫: "多元文化友善平權",
      一般建築及設備計畫: "建築及設備",
    };
  const share = (root) => {
    const items = unique(rows.filter((r) => r.basis === "決算" && r.item.startsWith(root + "／")).map((r) => r.item))
        .map((item) => [names[item.split("／").at(-1)], closed.reduce((s, y) => s + get(y, item), 0)])
        .filter(([, n]) => n)
        .sort((a, b) => b[1] - a[1]),
      all = closed.reduce((s, y) => s + get(y, root), 0);
    return `<p class="tp-sum"><span>${closed[0]}–${closed.at(-1)} 年合計</span><b>${yi(all)}<small>億元</small></b></p><table class="tp-table"><thead><tr><th scope="col">項目</th><th scope="col" class="tp-bar"><span class="tp-hide">占比圖</span></th><th scope="col">金額</th><th scope="col">占比</th></tr></thead><tbody>${items
      .map(([name, n]) => `<tr><th scope="row">${name}</th><td class="tp-bar"><i style="--share:${(n / all) * 100}%"></i></td><td>${money(Math.round(n))}</td><td>${n / all < 0.01 ? "不到 1" : Math.round((n / all) * 100)}%</td></tr>`)
      .join("")}</tbody></table>`;
  };
  host.innerHTML = `<p class="tp-lead">2023 年開始運作的政府基金。錢主要來自公共工程繳入的公共藝術經費，目前多半用來購藏藝術與工藝作品。</p>
  <section class="tp-section"><div class="tp-head"><h2>沿革</h2></div><div class="plan-notes fund-text"><p>依據《文化基本法》第 24 條第 2 項，文化部在 2022 年 12 月 28 日發布《文化發展基金收支保管及運用辦法》，2023 年 1 月 1 日施行。</p><p>基金由管理會審議收支、預算和決算。委員 7 到 11 人，文化部次長擔任召集人，學者專家不得少於三分之一。</p><p>${ext(law, "全國法規資料庫：辦法全文")}</p></div></section>
  <section class="tp-section"><div class="tp-head"><h2>財源</h2></div>${share("基金來源")}<p class="tp-note">辦法列了五種財源：公有建築物及重大公共工程興辦機關繳納的公共藝術經費、受贈、孳息、政府撥款和其他。這三年沒有政府撥款。</p></section>
  <section class="tp-section"><div class="tp-head"><h2>用途</h2></div>${share("基金用途")}<p class="tp-note">辦法列了五種用途：文化發展及公共媒體、公共藝術、傳統工藝與美術的購藏及傳承、管理及總務、其他。</p>
  <div class="plan-notes fund-text"><h3>決算書所列執行內容</h3><p>2023 年：國立臺灣美術館購藏林朝英〈雙鵝入群展啼鳴〉、陳敬輝〈穿制服的少女〉。　${ext(page("2023").replace(/page=\d+/, "page=4"), "決算第 4 頁")}</p><p>2024 年：國立臺灣美術館購藏郭雪湖〈松壑飛泉〉、楊三郎〈龍洞〉；委託臺灣美術基金會辦理「文化部社宅藝享計畫」。　${ext(page("2024").replace(/page=\d+/, "page=4"), "決算第 4 頁")}</p><p>2025 年：國立臺灣史前文化博物館購藏陳利友妹十字繡作品等 13 件傳統工藝作品；社宅藝享計畫持續辦理。　${ext(page("2025").replace(/page=\d+/, "page=4"), "決算第 4 頁")}</p></div></section>
  <section class="tp-section"><div class="tp-head"><h2>歷年收支</h2></div><table class="tp-table"><caption>決算，單位：億元</caption><thead><tr><th scope="col">年度</th><th scope="col">收入</th><th scope="col">支出</th><th scope="col">年底餘額</th><th scope="col">原表</th></tr></thead><tbody>${closed
    .map((y) => `<tr><th scope="row">${y}</th><td>${yi(get(y, "基金來源"))}</td><td>${yi(get(y, "基金用途"))}</td><td>${yi(get(y, "期末基金餘額"))}</td><td>${ext(page(y), "決算書")}</td></tr>`)
    .join("")}</tbody></table>
  <div class="plan-notes fund-text"><h3>本站觀察</h3><p>三年支出約占收入的 ${Math.round((closed.reduce((s, y) => s + get(y, "基金用途"), 0) / closed.reduce((s, y) => s + get(y, "基金來源"), 0)) * 100)}%，錢大多還留在基金裡。收入跟著公共工程的繳款起伏，每年差很多。</p><p>辦法把「文化發展及公共媒體」列為第一項用途，但這三年的決算沒有以公共媒體為名的業務計畫。</p></div></section>`;
}

const trackTabs = (key) =>
  `<nav class="hub-tabs" aria-label="追蹤對象">${[
    ["tracking", "全國文化會議"],
    ["whitepaper", "2018 文化政策白皮書"],
  ]
    .map(([id, name]) => `<a href="#${id}"${id === key ? ' aria-current="page"' : ""}>${name}</a>`)
    .join("")}</nav>`;
function whitepaper(host, { whitepaper: records }) {
  const plain = (s) => s.replace(/^〈.〉/, "").replace(/^（.+?）/, "");
  host.innerHTML = `${trackTabs("whitepaper")}<p>2017 年全國文化會議之後，文化部在 2018 年 10 月出版《文化政策白皮書》，提出 ${records.length} 項策略。2022 年 10 月，文化部逐項公布落實情形。點開策略，左邊是當年的承諾，右邊是文化部的回報。</p><p class="guide">落實情形是文化部自己的說明，本站沒有另外查證是否完成。文中的年度多為民國年。</p>`;
  directory(
    host,
    records.map((r) => ({ ...r, theme: plain(r.chapter) })),
    { theme: "所有面向" },
    "搜尋策略、措施或回報內容",
    (r) => [r.chapter, r.section, ...r.items.map((i) => i.title + i.text), ...r.progress.map((p) => p.measure + p.status_2022)].join(" "),
    (r) => `<details><summary><small>${esc(r.theme)}　回報 ${r.progress.length} 項</small><b>${esc(plain(r.section))}</b></summary>
 <div class="pair"><div><h3>2018 年白皮書</h3>${r.items.map((i) => `<article class="wp-item">${i.title && i.level === "方案" ? `<b>${esc(i.title)}</b>` : ""}<p>${esc(i.text)}</p><small>原書第 ${esc(i.page)} 頁</small></article>`).join("")}</div>
 <div><h3>2022 年回報的落實情形</h3>${r.progress.map((p) => `<article class="wp-item"><b>${esc(p.measure)}</b><p>${esc(p.status_2022)}</p><small>${ext(p.source_url, `第 ${p.page} 頁`)}</small></article>`).join("")}</div></div></details>`,
    "白皮書落實情形",
    (rows) => rows.flatMap((r) => r.progress.map((p) => ({ chapter: r.chapter, section: r.section, whitepaper_2018: r.items.map((i) => i.text).join("\n"), ...p }))),
  );
}
function tracking(host, { conference_tracking: records }) {
  host.innerHTML = `${trackTabs("tracking")}<p>依會議原表對照提問、政策建議與政府答覆。2021–2022 年收錄分區、專家論壇，2026 年收錄分區論壇及全國大會。辦理情形以文件發布時為準，回覆不代表已完成。</p><p class="guide">展開條目可查閱原文與頁碼。共用回應會標示原案與出處。　<a href="#conference">歷屆會議文件 →</a></p>`;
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
// 施政計畫的變化：層級由資料的 level／topics／mentions 推得，歸類是本站判讀
const planLevels = ["沒有提到", "只在內容提到", "目標下的工作項目", "年度主要目標"];
function plans(host, { goals, budget, topics }) {
  const years = unique(goals.map((g) => +g.year)).sort((a, b) => a - b),
    draft = new Set(goals.filter((g) => g.is_draft).map((g) => +g.year)),
    has = (list, topic) => list.split("|").includes(topic),
    said = (g, topic) => g.mentions.split("\n").filter((s) => s.startsWith(topic + "：")).map((s) => s.slice(topic.length + 1));
  const cell = {};
  for (const topic of topics)
    for (const year of years) {
      const rows = goals.filter((g) => +g.year === year),
        named = rows.filter((g) => has(g.topics, topic)),
        mentioned = named.length ? [] : rows.filter((g) => said(g, topic).length);
      cell[topic + year] = {
        level: named.some((g) => g.level === "主要目標") ? 3 : named.length ? 2 : mentioned.length ? 1 : 0,
        works: named.filter((g) => g.level === "工作項目").length,
        rows: named.length ? named : mentioned,
      };
    }
  const money = Object.fromEntries(
      topics.map((t) => [t, budget.filter((b) => b.topics === t).reduce((s, b) => s + +b.thousand, 0) / 1e5]),
    ),
    top = Math.max(...Object.values(money)),
    yi = (x) => (x ? x.toFixed(x < 1 ? 2 : 1) : "0"),
    // 不到 0.1 億元改用萬元，才不會顯示成 0.00 億
    amount = (k) => (k < 1e4 ? num(k / 10) + " 萬" : yi(k / 1e5) + " 億"),
    cross = budget.filter((b) => b.topics.includes("|")),
    admin = budget.filter((b) => b.topics === "行政管理"),
    total = (list) => list.reduce((s, b) => s + +b.thousand, 0) / 1e5,
    venues = budget.filter((b) => b.topics === "文化場館建設" && /國家表演藝術中心|國父紀念館|中正紀念堂/.test(b.item)),
    final = years.filter((y) => !draft.has(y)).at(-1);
  host.innerHTML = `<p>文化部每年公布的施政目標把哪些議題放在前面？選兩個年度比較，再點議題看原文。議題由本站逐條閱讀後歸類，不是文化部的分類。</p>
    <div class="choices plan-tools"></div>
    <p class="plan-key">${[3, 2, 1, 0].map((n) => `<span><i data-l="${n}"></i>${planLevels[n]}</span>`).join("")}</p>
    <div class="plan-rows"></div>
    <div class="plan-notes"><h2>怎麼看這張表</h2>
    <p>深淺代表議題放在計畫的哪一層，不代表做得多或做得好。各年寫法差很多：2015 年有 10 項主要目標，2021 到 2023 年只有 3 項，所以項目少的年度，議題較容易落在下一層。</p>
    <p>2025 年四項目標中，「生活的文化」和「思想的文化」沒有點名議題，不少議題因此降了一層。${[...draft].map((y) => `${y} 年是草案，內容可能再改。`).join("")}</p>
    <p>只讀「年度施政目標」這一段，不含後面的重要計畫清單。預算、人力等行政目標不列入。</p>
    <h2>預算怎麼對上議題</h2>
    <p>${final} 年文化部主管歲出，加上改列在一般性補助款的地方補助，共 ${total(budget).toFixed(1)} 億元，依預算書的分支計畫對到議題。所屬機關自己的歲出整個歸一個議題，例如文化資產局歸文化資產保存。文化場館建設除了興建計畫和地方場館補助，還包括國家表演藝術中心、國父紀念館和中正紀念堂的經費，這三處共 ${yi(total(venues))} 億元。博物館的日常營運歸博物館。金額大不代表比較重要，場館和機關的固定開支本來就高。</p>
    <p>不含文化發展基金，也不含前瞻基礎建設等特別預算。</p>
    <details><summary>沒有歸到單一議題的經費：跨議題 ${yi(total(cross))} 億元、行政管理 ${yi(total(admin))} 億元</summary>${items([...cross, ...admin])}</details></div>`;
  function items(list) {
    return `<ul class="plan-budget">${list
      .sort((a, b) => b.thousand - a.thousand)
      .map((b) => `<li><span>${esc(b.item)}<small>${esc(b.agency)}${b.topics.includes("|") ? "　" + esc(b.topics.replaceAll("|", "、")) : ""}${b.note ? "　" + esc(b.note) : ""}</small></span><b>${amount(+b.thousand)}</b>${ext(b.source_url, `第 ${b.page} 頁`)}</li>`)
      .join("")}</ul>`;
  }
  const label = (y) => y + (draft.has(y) ? "（草案）" : ""),
    pick = (key, text, fallback) => {
      const s = select(key, text, years.map(String)),
        wanted = params().get(key);
      for (const o of s.options) o.textContent = label(+o.value);
      s.value = years.includes(+wanted) ? wanted : String(fallback);
      return s;
    },
    from = pick("from", "較早的年度", 2024),
    to = pick("to", "較晚的年度", final),
    order = select("sort", "排序", ["上升最多", "下降最多", "排在最前面", `${final} 年預算最多`]),
    tools = host.querySelector(".plan-tools"),
    list = host.querySelector(".plan-rows");
  const wrap = (text, el) => {
    const l = document.createElement("label");
    l.append(text, el);
    tools.append(l);
  };
  wrap("從", from);
  wrap("到", to);
  wrap("排序", order);
  let open = params().get("topic");
  const quote = (topic, year) => {
    const c = cell[topic + year];
    return `<div><h3>${label(year)}　${planLevels[c.level]}</h3>${
      c.rows
        .map((g) => {
          const body = c.level === 1 ? said(g, topic).map((s) => `<p>${esc(s)}</p>`).join("") : `<p>${esc(g.text)}</p>`;
          return `<article><small>${esc(g.level === "主要目標" ? "主要目標" : c.level === 1 ? "內容" : "工作項目")} ${esc(g.item_no)}　${ext(g.source_url, `第 ${g.page} 頁`)}</small>${body}${
            c.level > 1 && g.detail ? `<details><summary>展開內容</summary><p>${esc(g.detail)}</p></details>` : ""
          }</article>`;
        })
        .join("") || "<p>這一年的施政目標沒有提到。</p>"
    }</div>`;
  };
  function draw() {
    let a = +from.value,
      b = +to.value;
    const move = (t) => cell[t + b].level - cell[t + a].level,
      works = (t) => cell[t + b].works - cell[t + a].works,
      rank = [
        (x, y) => move(y) - move(x) || works(y) - works(x),
        (x, y) => move(x) - move(y) || works(x) - works(y),
        (x, y) => cell[y + b].level - cell[x + b].level || cell[y + b].works - cell[x + b].works,
        (x, y) => money[y] - money[x],
      ][order.selectedIndex];
    list.innerHTML =
      `<div class="plan-head" aria-hidden="true"><span></span><span class="plan-strip">${years.map((y) => `<i${y === a || y === b ? ' class="on"' : ""}>${String(y).slice(2)}</i>`).join("")}</span><span>${a} → ${b}</span><span>${final} 年預算</span></div>` +
      [...topics]
        .sort(rank)
        .map((t) => {
          const d = move(t),
            now = cell[t + b].level,
            text = a === b ? planLevels[now] : d ? `${d > 0 ? "↑" : "↓"} ${planLevels[now]}` : `維持${planLevels[now]}`;
          return `<details${t === open ? " open" : ""} data-topic="${t}"><summary><b>${t}</b><span class="plan-strip" role="img" aria-label="${years.map((y) => y + " 年" + planLevels[cell[t + y].level]).join("，")}">${years.map((y) => `<i data-l="${cell[t + y].level}"${y === a || y === b ? ' class="on"' : ""} title="${label(y)}　${planLevels[cell[t + y].level]}"></i>`).join("")}</span><span class="plan-move${d ? "" : " same"}">${text}${d ? `<small>原為${planLevels[cell[t + a].level]}</small>` : ""}</span><span class="plan-money"><i style="width:${(money[t] / top) * 100}%"></i>${money[t] ? yi(money[t]) + " 億" : "未單獨編列"}</span></summary><div class="plan-detail"></div></details>`;
        })
        .join("");
    const fill = (el) => {
      const t = el.dataset.topic,
        own = budget.filter((r) => r.topics === t);
      el.querySelector(".plan-detail").innerHTML =
        `<div class="pair">${a === b ? quote(t, b) : quote(t, a) + quote(t, b)}</div>` +
        (own.length ? `<h3>${final} 年預算項目，共 ${yi(money[t])} 億元</h3>${items(own)}` : `<p>${final} 年預算書沒有單獨為這個議題編列的項目。</p>`);
    };
    for (const el of list.querySelectorAll("details[data-topic]")) {
      if (el.open) fill(el);
      el.ontoggle = () => {
        if (el.open && !el.querySelector(".pair")) fill(el);
        const now = el.open ? el.dataset.topic : open === el.dataset.topic ? null : open;
        if (now !== open) remember({ topic: (open = now) });
      };
    }
  }
  for (const s of [from, to, order])
    s.onchange = () => {
      remember({ from: from.value, to: to.value, sort: order.value });
      draw();
    };
  draw();
}
function forums(host, { topics, opinions }) {
  const editions = unique(opinions.map((o) => o.edition)).sort(),
    size = Object.fromEntries(editions.map((e) => [e, opinions.filter((o) => o.edition === e).length])),
    said = (t, e) => opinions.filter((o) => o.edition === e && o.issue_categories.split("|").includes(t)),
    count = {};
  for (const t of topics) for (const e of editions) count[t + e] = said(t, e).length;
  const share = (t, e) => (count[t + e] / size[e]) * 100,
    top = Math.max(...topics.flatMap((t) => editions.map((e) => share(t, e)))),
    [first, , last] = editions;
  host.innerHTML = `<p>三屆全國文化會議收到哪些意見和建議？下圖是每 100 筆意見裡，有幾筆談到這個議題。點議題看原文。</p>
    <div class="choices plan-tools"></div>
    <div class="plan-rows forum-rows"></div>
    <div class="plan-notes"><h2>怎麼看這張表</h2>
    <p>共 ${opinions.length} 筆：${editions.map((e) => `${e} 年 ${size[e]} 筆`).join("、")}。一筆意見可以屬於兩三個議題，所以各議題相加會超過 100。</p>
    <p>比例會受議程影響，不等於民間關心程度的排名。2026 年分區論壇的議題二專門談文化資產，各區合計就有 62 筆意見。2021–2022 年有六成以上是論壇整理後的政策建議，另外兩屆都是與會者的提問和意見。</p>
    <p>議題由本站逐筆歸類，不是文化部的分類。文字照原文，只略去發言者姓名。</p></div>`;
  const order = select("sort", "排序", [`${last} 年最多`, "增加最多", "減少最多", `${first} 年最多`]),
    wrap = document.createElement("label"),
    list = host.querySelector(".plan-rows");
  wrap.append("排序", order);
  host.querySelector(".plan-tools").append(wrap);
  let open = params().get("topic");
  const quote = (o) =>
      `<article><small>${esc(o.stage)}${o.venue ? "　" + esc(o.venue) : ""}　${ext(o.source_url, `第 ${o.page} 頁`)}</small><p>${esc(o.text)}</p></article>`,
    fill = (el) => {
      el.querySelector(".plan-detail").innerHTML = `<div class="forum-quotes">${editions
        .map((e) => {
          const rows = said(el.dataset.topic, e);
          return `<div><h3>${e} 年　${rows.length} 筆</h3>${rows.slice(0, 5).map(quote).join("") || "<p>這一屆沒有相關意見。</p>"}${
            rows.length > 5 ? `<details><summary>再看其他 ${rows.length - 5} 筆</summary>${rows.slice(5).map(quote).join("")}</details>` : ""
          }</div>`;
        })
        .join("")}</div>`;
    };
  function draw() {
    const move = (t) => share(t, last) - share(t, first),
      rank = [
        (x, y) => share(y, last) - share(x, last),
        (x, y) => move(y) - move(x),
        (x, y) => move(x) - move(y),
        (x, y) => share(y, first) - share(x, first),
      ][order.selectedIndex];
    list.innerHTML =
      `<div class="plan-head" aria-hidden="true"><span></span>${editions.map((e) => `<span>${e}</span>`).join("")}</div>` +
      [...topics]
        .sort(rank)
        .map(
          (t) =>
            `<details${t === open ? " open" : ""} data-topic="${t}"><summary><b>${t}</b>${editions
              .map((e) => `<span class="plan-money"><small>${e}</small><i style="width:${(share(t, e) / top) * 100}%"></i>${count[t + e] && share(t, e) < 0.5 ? "不到 1" : share(t, e).toFixed(0)}<small>${count[t + e]} 筆</small></span>`)
              .join("")}</summary><div class="plan-detail"></div></details>`,
        )
        .join("");
    for (const el of list.querySelectorAll("details[data-topic]")) {
      if (el.open) fill(el);
      el.ontoggle = () => {
        if (el.open && !el.querySelector(".forum-quotes")) fill(el);
        const now = el.open ? el.dataset.topic : open === el.dataset.topic ? null : open;
        if (now !== open) remember({ topic: (open = now) });
      };
    }
  }
  order.onchange = () => {
    remember({ sort: order.value });
    draw();
  };
  draw();
}
const byPeriod = (rows, series, metric) =>
  rows.filter((r) => r.series === series && r.metric === metric).map((r) => ({ ...r, year: r.period }));
function subsidy(host, { regional_indicators: rows, research_metrics: metrics }) {
  host.innerHTML =
    '<p>文化部每年核定給各縣市的社區營造與地方文化館補助。可以選全國或單一縣市，再加入第二個比較。　<a href="#central-2">查看 2024 年各縣市比較 →</a></p>';
  const sets = {};
  for (const [label, metric, extra] of [
    ["兩類計畫合計", "核定補助", "2019 年增加的幾乎都在地方文化館，該計畫自 2018 年起由前瞻基礎建設編列。"],
    ["社區營造", "社區營造核定補助", ""],
    ["地方文化館", "博物館及地方文化館核定補助", "2019 年的增加發生在這一類，自 2018 年起由前瞻基礎建設編列。"],
    ["地方配合款", "地方配合款", "地方政府配合兩類計畫編列的經費，官方表自 2016 年起列出。"],
  ])
    sets[label] = {
      rows: rows
        .filter((r) => r.metric === metric)
        .map((r) => ({ ...r, wan: r.value / 10 }))
        .sort((a, b) => (b.city === "全國") - (a.city === "全國")),
      unit: "萬元",
      name: "city",
      value: "wan",
      url: "source_url",
      preferred: "全國",
      split: 2016,
      note:
        "核定金額，不是實際撥款，也未調整物價。" +
        (metric === "地方配合款" ? "" : "2016 年起換了補助計畫，前後不連線。") +
        extra,
      credit: "文化部《文化統計》",
      links: ext(rows.find((r) => r.metric === metric).source_url, "2025 文化統計"),
    };
  const grants = rows.filter((r) => r.metric === "文化部公款補助");
  sets["全部業務的公款補助"] = {
    rows: grants.map((r) => ({ ...r, wan: Math.round(r.value * 100) })).sort((a, b) => (b.city === "全國") - (a.city === "全國")),
    unit: "萬元",
    name: "city",
    value: "wan",
    url: "source_url",
    preferred: "全國",
    note: "文化部及所屬機關給縣市政府的所有補助，含前瞻基礎建設與紓困經費。範圍比前面的社區營造和地方文化館大，兩者不能相加。未調整物價。",
    credit: "文化部文化統計網",
    links: ext(grants[0].source_url, "文化部統計原表"),
  };
  const paid = metrics.filter((r) => r.series === "公款補助經費來源").map((r) => ({ ...r, year: r.period })),
    whom = unique(paid.map((r) => r.metric)),
    sums = whom.flatMap((metric) =>
      unique(paid.map((r) => r.year)).map((year) => {
        const own = paid.filter((r) => r.metric === metric && r.year === year);
        return { ...own[0], who: metric, yi: +(own.reduce((s, r) => s + +r.value, 0) / 100).toFixed(2) };
      }),
    );
  sets["給縣市政府與民間的補助"] = {
    rows: [...sums, ...paid.map((r) => ({ ...r, who: `${r.metric}（${r.label}）`, yi: +(r.value / 100).toFixed(2) }))],
    unit: "億元",
    name: "who",
    value: "yi",
    url: "source_url",
    preferred: "團體及個人",
    split: 2021,
    note: "文化部及所屬機關的公款補助，合計含公務預算、前瞻基礎建設和紓困振興。2020 年以前是撥付數，2021 年起是核定數，前後不連線。2023 年文化資產局的跨年工程一次計入，2024 年文化資產局只含第 4 季。未調整物價。",
    credit: "文化部文化統計網",
    links: ext(paid[0].source_url, "文化部統計原表"),
  };
  const budget = byPeriod(metrics, "社區營造預算", "預算金額").map((r) => ({ ...r, wan: r.value / 10 }));
  sets["文化部編列的預算"] = {
    rows: budget,
    unit: "萬元",
    name: "label",
    value: "wan",
    url: "source_url",
    preferred: "合計",
    note: "文化部為這兩類計畫編列的年度預算，和核定給縣市的補助是不同的統計，不能直接相減。2018 年採文化統計年報修正後的數字。",
    credit: "文化部文化統計網",
    links: ext(budget[0].source_url, "文化部統計原表"),
  };
  trends(host, sets);
}
function household(host, { research_metrics: rows }) {
  host.innerHTML =
    "<p>平均每戶家庭一年花在休閒、文化及教育的金額。這是官方的合計分類，包含教育和通訊，不能當成純文化花費。</p>";
  const spend = byPeriod(rows, "家庭文化支出", "每戶支出").filter((r) => r.label !== "家庭消費支出"),
    share = byPeriod(rows, "家庭文化支出", "占家庭消費支出"),
    common = {
      name: "label",
      value: "value",
      url: "source_url",
      credit: "文化部文化統計網",
      links: ext(spend[0].source_url, "文化部統計原表"),
    };
  trends(host, {
    合計占家庭消費支出: { ...common, rows: share, unit: "%", note: "休閒、文化及教育合計，占家庭全年消費支出的比例。" },
    合計金額: {
      ...common,
      rows: spend.filter((r) => r.label.endsWith("合計")),
      unit: "元",
      note: "每戶全年平均，當年價格，未調整物價。",
    },
    各分項金額: {
      ...common,
      rows: spend.filter((r) => !r.label.endsWith("合計")),
      unit: "元",
      preferred: "娛樂消遣及文化服務",
      split: 2024,
      note: "每戶全年平均，當年價格，未調整物價。2024 年官方調整分項分類，和前一年不能直接比，線條斷開。",
    },
  });
}
function employment(host, { research_metrics: rows }) {
  host.innerHTML =
    "<p>文化相關產業的就業人數。官方統計包含運動、娛樂及休閒服務業，不包含創意生活產業。</p>";
  const people = byPeriod(rows, "文化就業", "就業人數"),
    common = {
      name: "label",
      value: "value",
      url: "source_url",
      preferred: "合計",
      credit: "文化部文化統計網",
      links: ext(people[0].source_url, "文化部統計原表"),
    };
  trends(host, {
    就業人數: { ...common, rows: people, unit: "人", note: "2022 年合計採文化統計年報修正後的數字，與七個行業加總相符。" },
    占全國總就業: { ...common, rows: byPeriod(rows, "文化就業", "占全國總就業"), unit: "%", note: "文化相關產業就業人數占全國就業人數的比例。" },
  });
}
function creative(host, { research_metrics: rows }) {
  host.innerHTML =
    '<p>文化創意產業的營業額、家數與內外銷，可以選行業，再加入第二個比較。　<a href="#reports-3">查看歷年年報 →</a></p><p class="guide">想依縣市、資本額或成立年數分組，可以用文化內容策進院的<a href="https://vis.taicca.tw/annual-report/interface.html" target="_blank" rel="noopener">文創產業數據視覺化 ↗</a>，資料同樣到 2024 年。</p>';
  const sets = {};
  for (const [label, metric, unit, note] of [
    ["營業額", "營業額", "億元", ""],
    ["家數", "家數", "家", ""],
    ["內銷額", "內銷額", "億元", ""],
    ["外銷額", "外銷額", "億元", ""],
    ["營業額占 GDP", "占GDP", "%", "文創產業營業額相當於國內生產毛額的比例。"],
  ]) {
    const list = byPeriod(rows, "文創產業", metric);
    sets[label] = {
      rows: list.map((r) => ({ ...r, shown: unit === "億元" ? +(r.value / 1e5).toFixed(2) : r.value })),
      unit,
      name: "label",
      value: "shown",
      url: "source_url",
      preferred: "合計",
      note: note + (unit === "億元" ? "當年價格，未調整物價。" : ""),
      credit: "文化部文化統計網",
      links: ext(list[0].source_url, "文化部統計原表"),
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
    [
      "社區營造與地方館預算",
      d.research_metrics.filter((r) => r.series === "社區營造預算"),
      "subsidy",
      "文化部編列的年度預算，單位千元，另附占文化部總預算比例。",
    ],
    [
      "家庭文化支出",
      d.research_metrics.filter((r) => r.series === "家庭文化支出"),
      "household",
      "每戶全年平均支出，單位為元。官方合計包含教育與通訊。",
    ],
    [
      "文化就業",
      d.research_metrics.filter((r) => r.series === "文化就業"),
      "employment",
      "依行業分列的就業人數，與占全國就業的比例。",
    ],
    [
      "文創產業統計",
      d.research_metrics.filter((r) => r.series === "文創產業"),
      "creative",
      "依行業分列的營業額、家數、內銷額與外銷額，金額單位為千元。",
    ],
    [
      "文化部決算",
      d.research_metrics.filter((r) => r.series === "文化部決算"),
      "institutions",
      "文化部本部歷年歲出決算，依業務科目分列，單位為千元。科目名稱隨組織調整而改變。",
      true,
    ],
    [
      "文化部對縣市政府公款補助",
      d.research_metrics.filter((r) => r.series === "公款補助縣市政府"),
      "subsidy",
      "全國合計依業務分列，單位為百萬元。各縣市金額收在「縣市與全國指標」。",
    ],
    ["預算書編列的補助對象", d.grants, "grants", "給縣市政府、行政法人與財團法人的年度預算，2013–2026 年，單位為千元。縣市政府的業務分類為本站歸類。"],
    ["特別預算的補助對象", d.special, "grants", "前瞻、紓困、疫後與災後重建特別預算，單位為千元。縣市政府為預估數。"],
    ["文化發展基金收支", d.fund, "fund", "2023 年起的預算案、法定預算與決算，單位為千元。"],
    [
      "白皮書落實情形",
      d.whitepaper.flatMap((r) => r.progress.map((p) => ({ chapter: r.chapter, section: r.section, ...p }))),
      "whitepaper",
      "2018 年白皮書各項策略，以及文化部 2022 年公布的落實情形原文。",
      true,
    ],
    ["施政計畫逐條", d.goals, "plans", "文化部歷年施政計畫原文與頁碼。議題（topics）為本站歸類。", true],
    ["2026 年預算對照議題", d.budget, "plans", "預算書的分支計畫與金額，單位為千元。議題為本站歸類。", true],
    [
      "三屆全國文化會議意見",
      d.opinions,
      "forums",
      "2017、2021–2022、2026 年會議意見原文與頁碼。議題（issue_categories）為本站歸類。",
      true,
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
    const first = rows[0],
      source = first.source_url || first.url,
      // 縣市文化資源的各項數字來自不同原表，沒有單一來源網址
      links = source
        ? ext(source, "首筆來源")
        : [["budget_url", "預算來源"], ["venues_url", "場所來源"], ["events_url", "活動來源"]]
            .filter(([k]) => first[k])
            .map(([k, name]) => ext(first[k], name))
            .join("　");
    host.insertAdjacentHTML(
      "beforeend",
      `<div class="entry"><div><h3>${title}</h3><p>${note}</p><small>${num(rows.length)} 筆　${links}</small></div><div class="choices"><a href="#${key}">${index ? "查閱資料" : "查看圖表"} →</a><button aria-label="下載${title} CSV">下載 CSV</button></div></div>`,
    );
    host.lastElementChild.querySelector("button").onclick = () => download(rows, title);
  }
}

function grants(host, all) {
  const data = all.subsidyData,
    years = unique(data.rows.map((r) => r[0])),
    views = [["who", "補助誰"], ["what", "各業務怎麼分"], ["forward", "前瞻"], ["relief", "疫情紓困"], ["budget", "預算怎麼編"]],
    kinds = ["縣市政府", "公設財團法人", "行政法人", "公司與工作室", "民間團體", "民間基金會", "個人", "學校", "未能歸類"],
    people = kinds.slice(3),
    groupOf = (k) => (k === "縣市政府" ? 0 : people.includes(k) ? 2 : 1),
    groupNames = ["縣市政府", "公設財團法人與行政法人", "民間、學校與其他"],
    rows = data.rows.map(([y, k, unit, biz, v]) => ({ y, k, unit: unit === "未列明" ? "未列明縣市" : unit, biz, v })),
    sum = (list) => list.reduce((n, r) => n + r.v, 0),
    by = (list, ys = years) => ys.map((y) => sum(list.filter((r) => r.y === y))),
    bars = (items, scale) => {
      const top = scale || Math.max(...items.map((x) => x[1]), 1);
      return `<ul class="sub-bars">${items
        .filter((x) => Math.round(x[1]) !== 0)
        .sort((a, b) => b[1] - a[1])
        .map(([n, v]) => `<li><span>${esc(n)}</span>${v > 0 ? `<i style="--share:${(v / top) * 100}%"></i>` : "<i class=\"is-zero\"></i>"}<b>${v < 0 ? "−" : ""}${money(Math.abs(Math.round(v)))}</b></li>`)
        .join("")}</ul>`;
    },
    group = (list, key) => unique(list.map((r) => r[key])).map((n) => [n, sum(list.filter((r) => r[key] === n))]);
  let view = views.some(([k]) => k === params().get("view")) ? params().get("view") : "who";
  host.innerHTML = `<p class="tp-lead">文化部的錢補助了誰、用在哪些業務，${years[0]}–${years.at(-1)} 年。</p><div class="tp-switch sub-switch" role="group" aria-label="查看方式">${views.map(([k, n]) => `<button type="button" data-view="${k}">${n}</button>`).join("")}</div><div class="sub-body"></div>`;
  const body = host.querySelector(".sub-body"),
    keepOpen = (el, html) => {
      const open = [...el.querySelectorAll("details[open]")].map((d) => d.dataset.name);
      el.innerHTML = html;
      for (const d of el.querySelectorAll("details")) d.open = open.includes(d.dataset.name);
    },
    short = (v) => (v / 1e5).toLocaleString("zh-TW", { maximumFractionDigits: v >= 1e6 ? 0 : v >= 1e4 ? 1 : 2 }),
    // 歷年直條圖：stacks 每年一組數字，點年份切換下方內容
    columns = (ys, stacks, colors, names, year, { blank = [], small = false, pick = true } = {}) => {
      const totals = stacks.map((g) => g.reduce((a, b) => a + Math.max(b, 0), 0)),
        top = Math.max(...totals.filter((_, i) => !blank.includes(ys[i])), 1);
      return `<div class="sub-cols${small ? " is-small" : ""}" role="group" aria-label="歷年金額，單位億元">${ys
        .map((y, i) => {
          const off = blank.includes(y),
            tag = pick && !off ? "button" : "div",
            label = off ? `${y} 年原表未分項` : `${y} 年 ${money(Math.round(totals[i]))}${names.length > 1 ? "，" + names.map((n, k) => `${n} ${money(Math.round(stacks[i][k]))}`).join("，") : ""}`;
          return `<${tag}${tag === "button" ? ` type="button" data-year="${y}" aria-pressed="${y === year}"` : ""} class="sub-col${off ? " is-off" : ""}" title="${label}" aria-label="${label}"><span class="sub-plot">${off ? "" : `<b>${short(totals[i])}</b>`}${off ? '<i class="none" style="height:100%"></i>' : `<span style="height:${(totals[i] / top) * 100}%">${stacks[i].map((v, k) => (v > 0 ? `<i class="${colors[k]}" style="flex:${v}"></i>` : "")).join("")}</span>`}</span><em>${String(y).slice(0, 2)}<wbr>${String(y).slice(2)}</em></${tag}>`;
        })
        .join("")}</div>`;
    },
    legend = `<p class="tp-legend sub-legend">${groupNames.map((n, i) => `<span><i class="g${i}"></i>${n}</span>`).join("")}</p>`,
    split = (list) => [0, 1, 2].map((g) => sum(list.filter((r) => groupOf(r.k) === g))),
    // 圖和下方明細共用同一個年份
    timeline = (main, ys, render) => {
      let year = ys.includes(+params().get("year")) ? +params().get("year") : ys.at(-1);
      const go = () => keepOpen(main, render(year));
      main.onclick = (e) => {
        const b = e.target.closest("[data-year]");
        if (!b || +b.dataset.year === year) return;
        const name = b.closest("details")?.dataset.name;
        year = +b.dataset.year;
        remember({ year: String(year) });
        go();
        [...main.querySelectorAll(`[data-year="${year}"]`)].find((x) => x.closest("details")?.dataset.name === name)?.focus({ preventScroll: true });
      };
      go();
    },
    // 金額性質由資料表決定；換了性質或來源的年度不算增減率
    basisOf = (g, y) => data.basis.find((b) => b.group === groupNames[g] && +b.from <= y && (!b.to || y <= +b.to)),
    changed = (g, y) => {
      const now = basisOf(g, y),
        before = basisOf(g, y - 1);
      return !before || now === before ? "" : now.source === before.source ? "記錄方式改變" : "資料來源改變";
    },
    unnamed = years.filter((y) => [0, 1, 2].some((g) => basisOf(g, y).field_known === "N")),
    versus = (a, at, year, g) => (at === 0 ? "" : changed(g, year) ? changed(g, year) : a[at - 1] > 0 && a[at] > 0 ? `較 ${year - 1} 年 ${change(Math.round(a[at]), Math.round(a[at - 1])).rate}` : "");
  const draw = {
    who() {
      body.innerHTML = `<div class="sub-main"></div><div class="plan-notes"><h2>金額怎麼算</h2><p>三類對象用的資料不同，換到下一列的年度不能和前面直接比較。</p><table class="tp-table sub-basis"><thead><tr><th scope="col">對象</th><th scope="col">年度</th><th scope="col">金額代表什麼</th><th scope="col">資料</th></tr></thead><tbody>${data.basis.map((b) => `<tr><th scope="row">${esc(b.group)}</th><td data-label="年度">${b.to === b.from ? b.from : b.to ? `${b.from}–${b.to}` : `${b.from} 年起`}</td><td data-label="金額代表什麼">${esc(b.basis)}${b.note ? `<small>${esc(b.note)}</small>` : ""}</td><td data-label="資料">${esc(b.source)}</td></tr>`).join("")}</tbody></table><p>總額是這些金額相加，用來看大概的規模與分配，不等於當年實際支出。疫後特別預算和其他機關委託代辦的經費也沒有算進來。</p><p>藝文消費優惠包含兩種。青年席位讓持文化幣的青年半價購票，另一半由文化部補給演出團體。書展優惠和文化幣無關，2024 年是買門票後可用票價折抵場內買書的錢；2025 年台北國際書展和國際兒少書展的消費獎勵，可能是類似做法，待確認。這些錢雖然有些撥給團體或出版社，沒有算進民間補助。</p></div>`;
      const stacks = years.map((y) => split(rows.filter((r) => r.y === y)));
      timeline(body.querySelector(".sub-main"), years, (year) => {
        const now = rows.filter((r) => r.y === year),
          total = sum(now),
          at = years.indexOf(year),
          parts = stacks[at],
          list = kinds.map((k) => [k, by(rows.filter((r) => r.k === k))]).sort((a, b) => b[1][at] - a[1][at]),
          top = list[0][1][at];
        return `<section class="tp-section"><div class="tp-head"><h2>歷年補助</h2>${legend}</div><p class="tp-note sub-hint">單位：億元，不含文化禮金（文化幣）與藝文消費優惠、前瞻和疫情紓困。點年份看那一年的補助對象。</p>${columns(years, stacks, ["g0", "g1", "g2"], groupNames, year)}</section>
          <section class="tp-section"><div class="tp-head"><h2>${year} 年補助對象</h2><p class="tp-sum"><span></span><b>${yi(total)}<small>億元</small></b><span></span></p></div>
          <dl class="sub-key">${groupNames.map((n, i) => `<div><dt><i class="g${i}"></i>${n}</dt><dd><b>${yi(parts[i])}</b> 億元　${Math.round((parts[i] / total) * 100)}%</dd></div>`).join("")}</dl>
          <div class="plan-rows sub-biz sub-who">${list
            .map(([k, a]) => {
              const own = rows.filter((r) => r.k === k),
                mine = own.filter((r) => r.y === year),
                civil = people.includes(k),
                g = `g${groupOf(k)}`,
                history = `<h3>歷年金額（億元）</h3>${columns(years, a.map((v) => [v]), [g], [k], year, { small: true })}`,
                detail =
                  k === "縣市政府"
                    ? `<div class="sub-two"><div><h3>${year} 年各縣市</h3>${bars(group(mine, "unit"))}</div><div><h3>${year} 年用在哪些業務</h3>${bars(group(mine, "biz"))}</div></div>`
                    : civil
                      ? basisOf(2, year).field_known === "N"
                        ? `<p>${year} 年的原始名單沒有寫明業務。</p>`
                        : `<h3>${year} 年用在哪些業務</h3>${bars(group(mine, "biz"))}`
                      : `<h3>${year} 年各單位</h3>${bars(group(mine, "unit"))}`;
              return `<details data-name="${k}"><summary><b>${k}</b><span class="sub-stack"><span style="width:${a[at] > 0 ? (a[at] / top) * 100 : 0}%"><i class="${g}" style="flex:1"></i></span></span><span class="grant-now">${a[at] > 0 ? money(Math.round(a[at])) : "無"}</span><span class="plan-move same">${versus(a, at, year, groupOf(k))}</span></summary><div class="plan-detail">${history}${detail}</div></details>`;
            })
            .join("")}</div></section>`;
      });
    },
    what() {
      const usable = years.filter((y) => !unnamed.includes(y));
      body.innerHTML = `<div class="sub-main"></div><p class="tp-note">公設財團法人與行政法人依預算科目歸類。${unnamed.length ? `${unnamed.join("、")} 年的原始名單沒有寫明業務，所以沒有列入。` : ""}</p>`;
      const stacks = years.map((y) => split(rows.filter((r) => r.y === y)));
      timeline(body.querySelector(".sub-main"), usable, (year) => {
        const now = rows.filter((r) => r.y === year),
          list = group(now, "biz").sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 0),
          top = list[0][1];
        return `<section class="tp-section"><div class="tp-head"><h2>歷年補助</h2>${legend}</div><p class="tp-note sub-hint">單位：億元，不含文化禮金（文化幣）與藝文消費優惠、前瞻和疫情紓困。點年份看那一年各業務怎麼分。</p>${columns(years, stacks, ["g0", "g1", "g2"], groupNames, year, { blank: unnamed })}</section>
          <section class="tp-section"><div class="tp-head"><h2>${year} 年各業務怎麼分</h2></div><div class="plan-rows sub-biz">${list
            .map(([n, v]) => {
              const own = now.filter((r) => r.biz === n),
                g = split(own),
                past = years.map((y) => split(rows.filter((r) => r.y === y && r.biz === n)));
              return `<details data-name="${n}"><summary><b>${n}</b><span class="sub-stack" role="img" aria-label="${groupNames.map((x, i) => `${x} ${money(Math.round(g[i]))}`).join("，")}"><span style="width:${(v / top) * 100}%">${g.map((x, i) => (x > 0 ? `<i class="g${i}" style="flex:${x}" title="${groupNames[i]}　${money(Math.round(x))}"></i>` : "")).join("")}</span></span><span class="grant-now">${money(Math.round(v))}</span></summary><div class="plan-detail"><h3>歷年金額（億元）</h3>${columns(years, past, ["g0", "g1", "g2"], groupNames, year, { small: true, blank: unnamed })}<h3>${year} 年補助對象</h3>${bars(group(own, "k"))}</div></details>`;
            })
            .join("")}</div></section>`;
      });
    },
    forward() {
      const who = ["縣市政府", "機構、團體與個人"],
        f = data.forward.map(([y, k, biz, v]) => ({ y, k, biz, v })),
        stat = (y, m, k) => data.official.filter((r) => +r.year === y && r.measure === m && (!k || (r.recipient === "縣市政府") === (k === who[0]))).reduce((n, r) => n + +r.thousand, 0),
        fy = unique([...data.official.filter((r) => r.measure === "前瞻基礎建設").map((r) => +r.year), ...f.map((r) => r.y)]).sort(),
        amount = (y, k) => (stat(y, "公務預算") ? stat(y, "前瞻基礎建設", k) : sum(f.filter((r) => r.y === y && r.k === k))),
        all = fy.map((y) => amount(y, who[0]) + amount(y, who[1])),
        moc = Object.fromEntries(fy.map((y) => [y, stat(y, "文化部決算")])),
        own = fy.filter((y) => !stat(y, "公務預算")),
        noField = fy.filter((y) => !f.some((r) => r.y === y)),
        // 占比只用文化部同一份統計，不和本站彙總混算
        pub = fy.map((y) => (stat(y, "公務預算") ? { reg: stat(y, "公務預算"), relief: stat(y, "紓困振興") } : null)),
        done = fy.filter((_, i) => pub[i]),
        cum = all.reduce((a, b) => a + b, 0),
        lists = who.map((k) => group(f.filter((r) => r.k === k), "biz")),
        top = Math.max(...lists.flat().map((x) => x[1]));
      body.innerHTML = `<section class="tp-section"><div class="tp-head"><h2>前瞻占文化部補助多少</h2><p class="tp-legend sub-legend"><span><i class="g0"></i>前瞻</span><span><i class="g1"></i>紓困振興</span><span><i class="soft"></i>公務預算</span></p></div><p class="tp-note sub-hint">單位：億元。金額是文化部公布的補助統計，包含文化禮金（文化幣）。直條上方是三者合計。</p>
        ${columns(done, done.map((_, i) => [pub[i].reg, pub[i].relief, all[i]]), ["soft", "g1", "g0"], ["公務預算", "紓困振興", "前瞻"], 0, { pick: false })}
        <table class="tp-table sub-forward"><thead><tr><th scope="col">年度</th><th scope="col">前瞻</th><th scope="col">公務預算補助</th><th scope="col">前瞻占全部補助</th><th scope="col">公務預算補助占文化部決算</th></tr></thead><tbody>${fy
          .map((y, i) => `<tr><th scope="row">${y}</th><td class="is-now">${yi(all[i])}${pub[i] ? "" : "＊"}</td><td data-label="公務預算補助">${pub[i] ? yi(pub[i].reg) : "尚未公布"}</td><td data-label="前瞻占全部補助">${pub[i] ? ((all[i] / (all[i] + pub[i].reg + pub[i].relief)) * 100).toFixed(1) + "%" : "尚未公布"}</td><td data-label="占文化部決算">${pub[i] && moc[y] ? ((pub[i].reg / moc[y]) * 100).toFixed(1) + "%" : "尚未公布"}</td></tr>`)
          .join("")}</tbody></table><p class="tp-note">${own.length ? `＊${own.join("、")} 年文化部還沒公布，由本站依補助名單加總。` : ""}前瞻是特別預算，不在文化部年度決算裡，所以只算公務預算補助占決算的比例。2021 年起，文化部這份統計漏列部分行政法人與公設財團法人的營運費，比例不能和前幾年直接比較。</p></section>
        <section class="tp-section"><div class="tp-head"><h2>前瞻補助對象與業務</h2><p class="tp-sum"><span>${fy[0]}–${fy.at(-1)} 年合計</span><b>${yi(cum)}<small>億元</small></b><span></span></p></div><div class="sub-two">${who
          .map((k, i) => `<div><h3>${k}　${yi(fy.reduce((n, y) => n + amount(y, k), 0))} 億元</h3>${bars(lists[i], top)}</div>`)
          .join("")}</div><p class="tp-note">總額採文化部統計${own.length ? `，${own.join("、")} 年是本站加總` : ""}。業務分項由本站依補助名單整理${noField.length ? `，不含 ${noField.join("、")} 年，因為原始名單沒有寫明業務，所以分項加起來會比總額少` : ""}。</p></section>`;
    },
    relief() {
      const t = data.relief.map((r) => [r.phase, r.period, r.target, `${num(r.count)} ${r.count_unit}`, `${r.amount_note} ${r.thousand ? yi(+r.thousand) : ""}`.trim()].map(esc));
      body.innerHTML = `<section class="tp-section"><div class="tp-head"><h2>疫情紓困</h2></div><table class="tp-table sub-relief"><thead><tr><th scope="col">期別</th><th scope="col">受理時間</th><th scope="col">對象或措施</th><th scope="col">核定數</th><th scope="col">金額（億元）</th></tr></thead><tbody>${t
        .map((r) => `<tr><th scope="row">${r[0]}</th><td data-label="受理時間">${r[1]}</td><td data-label="對象">${r[2]}</td><td data-label="核定數">${r[3]}</td><td class="is-now">${r[4]}</td></tr>`)
        .join("")}</tbody></table><p class="tp-note">紓困 1.0、2.0 只公布自然人和事業的合計金額。同一人或同一團體可能領過不只一次，件數不是人數，各項也不直接加總。資料來源：${ext(data.relief[0].source_url, "文化部紓困成果")}。</p></section>`;
    },
    budget() {
      grantsBudget(body, all);
    },
  };
  const show = () => {
    for (const b of host.querySelectorAll("[data-view]")) b.setAttribute("aria-pressed", b.dataset.view === view);
    body.replaceChildren();
    draw[view]();
  };
  host.querySelector(".sub-switch").onclick = (e) => {
    const k = e.target.closest("[data-view]")?.dataset.view;
    if (!k || k === view) return;
    remember({ view: (view = k), unit: null });
    show();
  };
  show();
}
