// Hash parameters keep public Pages links portable between beta and production.
const q = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const unique = (a) => [...new Set(a)];
const num = (x) => x.toLocaleString("zh-TW", { maximumFractionDigits: 2 });
const ext = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`;
export const params = () => new URLSearchParams(location.hash.split("?")[1] || "");
export function remember(values) {
  const query = params();
  for (const [key, value] of Object.entries(values)) {
    if (value == null || value === "") query.delete(key);
    else query.set(key, value);
  }
  history.replaceState(null, "", location.hash.split("?")[0] + (query.size ? "?" + query : ""));
}
function select(key, label, items, defaultValue) {
  const el = document.createElement("select");
  el.setAttribute("aria-label", label);
  for (const item of items) el.add(new Option(item, item));
  const current = params().get(key);
  el.value = items.includes(current) ? current : defaultValue || items[0];
  return el;
}
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function encodeCSV(rows) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((cell) => {
            let text = String(cell ?? "");
            if (/^\s*[=+@-]/.test(text)) text = "'" + text;
            return '"' + text.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n")
  );
}
async function share(button) {
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    button.textContent = "已複製";
    setTimeout(() => (button.textContent = "分享連結"), 1800);
  } catch {
    window.prompt("複製此圖表連結", url);
  }
}
function png(title, rows, note) {
  const c = document.createElement("canvas");
  c.width = 1560;
  c.height = 340 + rows.length * 68;
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
  ctx.fillRect(0, 0, c.width, c.height);
  function text(str, x, y, size, color = "#132f37", width = 715) {
    ctx.font = `600 ${size}px "Microsoft JhengHei",sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, width);
  }
  text("文化治理觀察站   /   TAIWAN CULTURAL POLICY WATCH", 32, 35, 13, "#006861");
  text(title, 32, 73, 22);
  const maxima = rows[0]
    .slice(1)
    .map((_, i) =>
      Math.max(1, ...rows.slice(1).map((r) => parseFloat(String(r[i + 1]).replaceAll(",", "")) || 0)),
    );
  const step = 530 / maxima.length;
  rows.forEach((r, j) => {
    const y = 112 + j * 34;
    text(r[0], 32, y, 14, "#132f37", 155);
    r.slice(1).forEach((v, i) => {
      const x = 204 + i * step,
        val = parseFloat(String(v).replaceAll(",", ""));
      if (j && isFinite(val)) {
        ctx.fillStyle = i % 2 ? "#f5e2d7" : "#d7eae5";
        ctx.fillRect(x, y - 17, ((step - 10) * val) / maxima[i], 24);
      }
      text(v, x + 4, y, 14, "#132f37", step - 16);
    });
  });
  text(note || "公開統計資料", 32, 130 + rows.length * 34, 12, "#476169");
  c.toBlob((b) => {
    if (b) save(b, title + ".png");
  }, "image/png");
}
export function actions(host, getData) {
  host.classList.add("actions");
  host.innerHTML =
    '<button type="button">下載 CSV</button><button type="button">下載 PNG</button><button type="button">分享連結</button>';
  const [csv, image, copy] = host.children;
  csv.onclick = () => {
    const { title, rows, source, raw } = getData();
    const data = raw || rows.map((r, i) => [...r, i ? source : "資料來源"]);
    save(new Blob([encodeCSV(data)], { type: "text/csv;charset=utf-8" }), title + ".csv");
  };
  image.onclick = () => {
    const { title, rows, note } = getData();
    png(title, rows, note);
  };
  copy.onclick = () => share(copy);
}
function graph(host, title, rows, unit, note, sourceLabel) {
  const max = unit === "%" ? 100 : Math.max(1, ...rows.map((r) => r.value));
  const table = [
    ["項目", title + "（" + unit + "）"],
    ...rows.map((r) => [r.label, r.approx ? "約 " + r.value : r.value]),
  ];
  const sources = unique(rows.map((r) => r.source_url));
  host.innerHTML = `<h3>${esc(title)}</h3><div class="bars">${rows.map((r) => `<div class="bar"><span>${esc(r.label)}</span><i aria-hidden="true" style="--share:${(r.value / max) * 100}%"></i><b>${r.approx ? "約 " : ""}${num(r.value)}${esc(unit)}</b></div>`).join("")}</div>
 <small>${esc(note)}</small><small>${ext(sources.at(-1), sourceLabel)}${sources.length > 1 ? "　各期來源見數值表" : ""}</small>
 <div class="actions"></div><details><summary>查看數值表與出處</summary><div class="table-scroll"><table><thead><tr><th>項目</th><th>數值（${esc(unit)}）</th><th>來源</th></tr></thead><tbody>
 ${rows.map((r) => `<tr><td>${esc(r.label)}</td><td>${r.approx ? "約 " : ""}${num(r.value)}</td><td>${ext(r.source_url, "原表")}</td></tr>`).join("")}</tbody></table></div></details>`;
  actions(host.querySelector(".actions"), () => ({
    title,
    rows: table,
    note: sourceLabel + " · " + note,
    raw: [
      ["圖表", "項目", "數值", "單位", "說明", "來源"],
      ...rows.map((r) => [title, r.label, r.value, unit, r.note || note, r.source_url]),
    ],
  }));
}
export function study(host, code, db) {
  const coins = code === 1,
    part = code === 4;
  const all = part
    ? db.participation_metrics
    : db.research_metrics.filter((r) => r.series === (coins ? "文化幣" : "消費趨勢調查"));
  const about = part
    ? [
        "文化部調查民眾過去一年參與展演、參觀博物館及閱讀等情形，可按活動或年齡比較。",
        "2014/15 至 2024/25 共 10 期，未列 2022/23",
        "15 歲以上民眾，最新一期有效樣本 7,042 人",
        "電話訪問，依人口結構加權。年度為跨年調查期間，各類活動可複選。",
      ]
    : coins
      ? [
          "文化部彙整文化幣的領取與消費紀錄，按藝文消費類別呈現使用金額及占比。",
          "2023 年至 2026 年第 3 季",
          "各年符合資格的青年，2026 年為 13 至 22 歲",
          "季報為當年累計值，不能把各季相加。適用年齡與補助額度隨年度變動。",
        ]
      : [
          "文策院追蹤臺灣民眾接觸影視、音樂、展演、出版、遊戲及原創角色等文化內容的習慣。",
          "2020–2025 年，每年一次",
          "臺灣 15 至 69 歲民眾",
          "網路問卷。2025 年另以 13 個領域的付費行為進行潛在類別分析，歸納四種族群。",
        ];
  host.insertAdjacentHTML(
    "beforeend",
    `<div class="study"><div><p>${about[0]}</p>
 <dl><dt>資料期間</dt><dd>${about[1]}</dd><dt>調查對象</dt><dd>${about[2]}</dd><dt>資料方法</dt><dd>${about[3]}</dd></dl>
 <div class="highlight"></div><small class="metric-caption"></small><div class="guide"></div></div>
 <figure><div class="choices"></div><div class="viz" aria-live="polite"></div></figure></div>`,
  );
  const controls = host.querySelector(".choices"),
    viz = host.querySelector(".viz");
  const metrics = part
    ? ["歷年參與率", "年齡層比較", "各類參與率"]
    : coins
      ? ["消費類別占比", "領取率", "已領取", "符合資格", "使用金額", "年齡別使用金額"]
      : ["付費閱聽族群", "接觸與參與率", "閱聽者付費率", "各領域歷年接觸率", "各領域歷年付費率"];
  const metric = select("type", "統計指標", metrics);
  function update() {
    controls.replaceChildren(metric);
    let rows,
      unit = "%",
      title,
      caption,
      highlight,
      note,
      credit;
    function dimension(k, label, options) {
      const el = select(k, label, options);
      controls.append(el);
      el.onchange = () => {
        remember({ [k]: el.value });
        update();
      };
      return el.value;
    }
    const m = metric.value;
    if (coins) {
      const periods = unique(all.map((r) => r.period)),
        byAge = m === "年齡別使用金額";
      let period = periods[0];
      if (m === "消費類別占比") period = dimension("period", "報告期間", periods);
      const totals = all.filter((r) => r.period === period);
      const amount = totals.find((r) => r.label === "使用金額").value;
      highlight = num(amount / 100000) + " 億元";
      caption = period + " 累計使用金額（約）";
      credit = "文化部｜文化禮金重點使用報告";
      if (["領取率", "已領取", "符合資格", "使用金額"].includes(m)) {
        const scope = dimension("scope", "比較期間", ["年度", "第3季", "第2季", "第1季"]);
        rows = all
          .filter((r) => r.label === m && r.period.endsWith(scope))
          .reverse()
          .map((r) => ({ ...r, label: r.period }));
        unit = rows[0].unit;
        title = m + " · " + scope;
        note =
          m === "領取率"
            ? "領取人數除以符合資格人數，四捨五入至小數點後兩位。2025 年第 2 季概況表截止日標示與期別不一致，請對照原件。"
            : m === "使用金額"
              ? "以各期報告公布的累計金額比較，單位為新臺幣千元。"
              : "各年適用年齡和資格不同，季報列當年累計人數。";
        highlight = num(rows.at(-1).value) + unit;
        caption = rows.at(-1).period + " " + m;
      } else {
        rows = totals.filter((r) => r.metric === m);
        unit = rows[0].unit;
        title = period + " · " + m;
        if (!byAge) rows.sort((a, b) => b.value - a.value);
        note = byAge
          ? "各年齡層消費總額，未除以該年齡人口。"
          : "按各期原表列示，因四捨五入加總可能略有差異。2025 年第 2、3 季與次年比較表部分數字不同，以當期原表為準。";
      }
      host.querySelector(".guide").innerHTML =
        "政策說明　" + db.coin_guides.map((r) => ext(r.url, r.year)).join("　");
    } else if (part) {
      const periods = unique(all.map((r) => r.year))
        .sort()
        .reverse();
      const year =
        m === "歷年參與率"
          ? periods[0]
          : dimension("period", "調查起年", m === "年齡層比較" ? periods.slice(0, 2) : periods);
      const field =
        m === "各類參與率" ? "" : dimension("field", "活動類型", unique(all.map((r) => r.metric)));
      const span = (y) => y + "/" + (+y + 1);
      rows = all
        .filter(
          (r) =>
            (!field || r.metric === field) &&
            (m === "歷年參與率" || r.year === year) &&
            (m === "年齡層比較" ? r.group !== "全體" : r.group === "全體"),
        )
        .map((r) => ({ ...r, label: m === "歷年參與率" ? span(r.year) : field ? r.group : r.metric }));
      if (!field) rows.sort((a, b) => b.value - a.value);
      title = (m === "歷年參與率" ? "" : span(year) + " · ") + (field || m);
      const main = field
        ? all.find((r) => r.year === year && r.group === "全體" && r.metric === field)
        : rows[0];
      highlight = num(main.value) + "%";
      caption = span(main.year) + " · " + main.metric + "（全體）";
      note =
        "年齡組以各組為分母。最新一期視覺藝術、節慶及博物館提要與明細有差異，採明細。" +
        (field === "閱讀書籍"
          ? "各期紙本、電子及有聲書範圍有變。"
          : field === "文化藝術機構與設施"
            ? "以 100% 減去「都沒有」，2015/16 涵蓋範圍較小。"
            : field === "參觀博物館"
              ? "2017/18 起增加產業博物館。"
              : "");
      credit = "文化部｜文化統計調查表";
    } else {
      if (m === "付費閱聽族群") {
        rows = all.filter((r) => r.metric === m).map((r) => ({ ...r, approx: r.label === "輕度付費閱聽" }));
        title = "2025 · " + m;
        highlight = all.find((r) => r.metric === "接觸廣度").value + " 種";
        caption = "2025 年平均每人接觸的作品形式";
        note = "輕度族群在官方摘要中僅列約四成，四項數值不宜直接加總。";
        credit = "文策院｜2025 年調查摘要";
      } else {
        const history = m.includes("歷年"),
          paid = m.includes("付費"),
          base = all.filter((r) => r.metric === (paid ? "閱聽者付費率" : "接觸與參與率"));
        const dim = history
          ? dimension("field", "文化領域", unique(base.map((r) => r.label)))
          : dimension(
              "period",
              "調查年度",
              unique(base.map((r) => r.period))
                .sort()
                .reverse(),
            );
        rows = base
          .filter((r) => (history ? r.label : r.period) === dim)
          .map((r) => ({ ...r, label: history ? r.period : r.label }));
        if (!history) rows.sort((a, b) => b.value - a.value);
        title = dim + " · " + (paid ? "付費率" : "接觸與參與率");
        const key = history ? rows.at(-1) : rows[0];
        highlight = key.value + "%";
        caption = key.label + " · " + title;
        note =
          (paid
            ? "以該領域使用者為分母，Podcast 付費自 2023 年列計。"
            : "以全體受訪者為分母，原創角色指熟悉比例。") + "表演藝術自 2021 年調查，未列數據不補零。";
        credit = "文策院｜2024 年報告第 7 頁";
      }
    }
    host.querySelector(".highlight").textContent = highlight;
    host.querySelector(".metric-caption").textContent = caption;
    graph(viz, title, rows, unit, note, credit);
  }
  metric.onchange = () => {
    remember({ type: metric.value, period: null, field: null, scope: null });
    update();
  };
  update();
}

export function compare(host, db, regions, local, initial) {
  const people = db.regional_indicators.filter((r) => r.year === "2024" && r.metric === "年底人口");
  const fields = [
    "每人文化預算",
    "每十萬人展演場所",
    "文化支出預算",
    "文化支出決算",
    "展演場所",
    "藝文活動",
    "出席人次",
    "年底人口",
  ];
  const units = ["元／人", "處／十萬人", "億元", "億元", "處", "個", "千人次", "人"];
  const data = regions.map((r) => {
    const { city } = r,
      pop = people.find((v) => v.city === city).value;
    const f = local.find((v) => v.city === city && v.year === 2024);
    return {
      city,
      values: [
        f.cultural_expenditure_budget / pop,
        (r.cultural_venues_total * 1e5) / pop,
        f.cultural_expenditure_budget / 1e8,
        f.cultural_expenditure_final / 1e8,
        r.cultural_venues_total,
        r.arts_events_total,
        r.arts_attendance_thousands,
        pop,
      ].map((x) => +x.toFixed(2)),
    };
  });
  host.innerHTML = `<a class="back" href="#local">← 地方文化政策</a><h1>縣市文化資源比較</h1>
 <p>2024 年共同資料年度 · 人均指標以同年 12 月底戶籍人口計算。展演場所包括學校、戶外場地等。</p>
 <div class="choices"></div><div class="study compare-layout"><div><h3>選擇 2 至 4 個縣市</h3>
 <div class="city-options"></div><p role="status"></p>
 <button class="reset">查看全部縣市</button><div class="compare-map"></div></div><figure class="viz"></figure></div>
 <h2>資料來源與口徑</h2><p>預決算採政事別文化支出。展演場所採年度統計表，全國共 3,608 處。出席人次可重複計入同一人。</p>
 <p>${ext(people[0].source_url, "內政部戶政司｜年底人口")}　${[10, 49, 96].map((id, i) => ext("https://stat.moc.gov.tw/StatisticsData.aspx?id=" + id, ["地方預決算", "展演場所", "藝文活動"][i])).join("　")}</p>`;
  const metric = select("indicator", "比較指標", fields, initial || fields[0]);
  host.querySelector(".choices").append(metric);
  const options = host.querySelector(".city-options"),
    map = host.querySelector(".compare-map");
  const chosen = new Set(
    (params().get("cities") || "")
      .split(",")
      .filter((c) => data.some((r) => r.city === c))
      .slice(0, 4),
  );
  const geo = q("#taiwan svg").cloneNode(true);
  geo.removeAttribute("id");
  geo.setAttribute("aria-hidden", "true");
  geo.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  map.append(geo);
  function toggle(city) {
    if (chosen.has(city)) chosen.delete(city);
    else if (chosen.size < 4) chosen.add(city);
    else {
      host.querySelector("[role=status]").textContent = "已選四個縣市，請先取消一個。";
      return;
    }
    render();
  }
  for (const { city } of data) {
    const b = document.createElement("button");
    b.textContent = city;
    b.onclick = () => toggle(city);
    options.append(b);
  }
  map.onclick = (e) => {
    const c = e.target.dataset.c;
    if (data.some((r) => r.city === c)) toggle(c);
  };
  function render() {
    const i = metric.selectedIndex;
    remember({ indicator: metric.value, cities: [...chosen].join(",") });
    for (const b of options.children) b.setAttribute("aria-pressed", String(chosen.has(b.textContent)));
    map.querySelectorAll("[data-c]").forEach((p) => {
      p.classList.remove("hot");
      p.classList.toggle("chosen", chosen.has(p.dataset.c));
    });
    host.querySelector("[role=status]").textContent =
      chosen.size === 1
        ? "再選一個縣市即可比較。"
        : chosen.size
          ? `已選 ${chosen.size} 個縣市`
          : "目前顯示全部 22 縣市。";
    const source =
      i === 7
        ? people[0].source_url
        : "https://stat.moc.gov.tw/StatisticsData.aspx?id=" + [10, 49, 10, 10, 49, 96, 96][i];
    const rows = data
      .filter((d) => !chosen.size || chosen.has(d.city))
      .map((d) => ({
        label: d.city,
        value: d.values[i],
        source_url: source,
        note:
          i < 2
            ? "除以 2024 年底戶籍人口" + (i ? "，乘以十萬" : "") + " " + people[0].source_url
            : "2024 年度表",
      }))
      .sort((a, b) => b.value - a.value);
    graph(
      host.querySelector(".viz"),
      "2024 · " + metric.value,
      rows,
      units[i],
      i < 2 ? "採 2024 年底戶籍人口。點選地圖或縣市名稱調整比較範圍。" : "按數值由大至小排列。",
      i === 7 ? "內政部｜人口統計季刊" : "文化部｜年度統計表",
    );
  }
  metric.onchange = render;
  host.querySelector(".reset").onclick = () => {
    chosen.clear();
    render();
  };
  render();
}

export function journal(host, db) {
  const items = [...db.cpme_articles].sort((a, b) => b.issue.localeCompare(a.issue, "en", { numeric: true }));
  host.innerHTML = `<a class="back" href="#library">← 研究資料庫</a>
 <h1>文化：政策・管理・新創</h1><p>臺灣文化政策研究學會 · CPME　${ext("https://tacps.tw/cpme-zh/past-issue-zh/", "官方歷期目錄")}</p>
 <div class="choices"><input type="search" aria-label="搜尋篇名或作者" placeholder="搜尋篇名、作者或 DOI"></div>
 <p role="status"></p><div class="articles"></div>`;
  const input = host.querySelector("input"),
    list = host.querySelector(".articles");
  const issue = select("issue", "期別", ["全部卷期", ...unique(items.map((r) => r.issue))]);
  host.querySelector(".choices").prepend(issue);
  input.value = params().get("q") || "";
  function render() {
    remember({ issue: issue.value, q: input.value });
    const result = items.filter(
      (a) =>
        (!issue.selectedIndex || a.issue === issue.value) &&
        matches([a.title, a.year, a.authors, a.doi], input.value),
    );
    host.querySelector("[role=status]").textContent =
      `共 ${result.length} 筆書目，包含論文、評論及編輯室報告。${result.length ? "" : "請調整卷期或關鍵字。"}`;
    list.innerHTML = unique(result.map((a) => a.issue))
      .map((id) => {
        const group = result.filter((a) => a.issue === id);
        return `<details ${input.value || issue.selectedIndex || id === result[0].issue ? "open" : ""}><summary>${esc(group[0].year)} 年　第 ${esc(id.split("(")[0])} 卷第 ${esc(id.split("(")[1].replace(")", ""))} 期 · ${group.length} 篇</summary>
 ${group.map((a) => `<div class="report"><div><b>${ext(a.url, a.title)}</b><small>${esc(a.authors)}${a.doi ? " · " + esc(a.doi) : ""}</small></div></div>`).join("")}</details>`;
      })
      .join("");
  }
  input.oninput = issue.onchange = render;
  render();
}
const clean = (s) => s.toLowerCase().replaceAll("台", "臺");
const matches = (data, term) =>
  clean(term)
    .trim()
    .split(/\s+/)
    .every((k) => clean(data.join(" ")).includes(k));
let lookup;
export async function find(host, db, reports, regions, load) {
  host.innerHTML = `<a class="back" href="#home">← 首頁</a><h1>全站搜尋</h1><div class="choices"><input type="search" placeholder="縣市、議題、作者、報告或人名" aria-label="全站搜尋"></div><p role="status">載入搜尋索引中…</p><div class="hits"></div><div class="choices"><button>上一頁</button><button>下一頁</button></div>`;
  const input = host.querySelector("input"),
    status = host.querySelector("[role=status]"),
    list = host.querySelector(".hits"),
    [prev, next] = host.querySelectorAll("button");
  input.value = params().get("q") || "";
  input.focus();
  if (!lookup)
    lookup = (async () => {
      const items = [];
      const add = (cat, title, url, ...extra) =>
        items.push({ cat, title, url, data: [cat, title, ...extra] });
      for (const [id, title] of Object.entries({
        central: "中央文化政策",
        local: "地方文化政策與縣市地圖",
        "central-0": "中央文化預決算 年度趨勢",
        "central-2": "中央補助與地方配合款",
        "local-1": "地方文化財政 預算決算",
        "local-3": "文化場館",
        "local-4": "藝文活動",
        "local-5": "文化資產",
        compare: "縣市比較 人均文化預算 每十萬人展演場所",
        "reports-1": "文化幣使用報告",
        "reports-2": "文化內容消費趨勢調查",
        "reports-3": "文創產業年報",
        "reports-4": "民眾文化參與及消費調查",
        journal: "CPME 學術研究",
        election: "選舉追蹤",
      }))
        add("主題", title, "#" + id);
      for (const [u, title] of Object.entries({
        about: "關於本站",
        methodology: "資料方法",
        updates: "更新紀錄",
        mayors: "縣市長",
        councilors: "議員",
        fulfillment: "現任追蹤",
        civic: "民間訴求",
        regions: "縣市政策與議題",
        map: "選舉地圖",
      }))
        add("網站", title, u + ".html");
      for (const r of regions)
        add("縣市", r.city + "文化政策與議題", "region.html?city=" + encodeURIComponent(r.city));
      for (const r of db.participation_reports) add("報告", r.title, r.report_url, r.year, "文化參與調查");
      for (const r of reports) add("報告", r.title, r.source_url, r.series, r.edition, r.attachment_note);
      for (const a of db.cpme_articles) add("期刊", a.title, a.url, a.authors, a.year, a.issue, a.doi);
      for (const g of db.coin_guides) add("報告", g.title, g.url, g.year);
      for (const r of unique(db.participation_metrics.map((r) => r.metric)))
        add("統計", r + " · 歷年文化參與率", "#reports-4?field=" + encodeURIComponent(r));
      const files = [
        "candidates",
        "local_cultural_issues",
        "civic_policy_calls",
        "pledge_fulfillment",
        "shared_policy_groups",
      ];
      const results = await Promise.allSettled(files.map((f) => load("data/" + f + ".json")));
      results.forEach((res, i) => {
        if (res.status !== "fulfilled") return;
        for (const row of res.value.records) {
          const { city, candidate, office } = row;
          let url = [
            "candidate.html?" +
              new URLSearchParams({
                city,
                office: office?.includes("議員") ? "councilor" : "mayor",
                name: candidate,
              }),
            "region.html?city=" + encodeURIComponent(city),
            "civic.html",
            "fulfillment.html?city=" + encodeURIComponent(city),
            row.source_url,
          ][i];
          if (!/^(https?:\/\/|[a-z-]+\.html)/.test(url)) continue;
          add(
            ["候選人與現任者", "地方議題", "民間訴求", "現任追蹤", "共同政見"][i],
            [
              city,
              candidate || row.person || row.proposer,
              row.policy_title || row.pledge_title || row.title || row.requested_action,
            ]
              .filter(Boolean)
              .join(" · "),
            url,
            row.summary,
            row.topics,
            row.party,
            row.concrete_proposals,
            row.candidates,
            row.policy_argument,
            row.office,
          );
        }
      });
      return { items, partial: results.some((r) => r.status === "rejected") };
    })();
  const { items, partial } = await lookup;
  if (!host.contains(input)) return;
  const filter = select("category", "搜尋範圍", ["全部", ...unique(items.map((r) => r.cat))]);
  input.after(filter);
  let page = 0;
  function render() {
    const term = input.value.trim();
    remember({ q: term, category: filter.value });
    const rows = items.filter(
      (r) =>
        (!filter.selectedIndex || filter.value === r.cat) &&
        (term ? matches(r.data, term) : filter.selectedIndex || r.cat === "主題"),
    );
    status.textContent =
      (partial ? "部分資料未載入。" : "") +
      (term || filter.selectedIndex
        ? `找到 ${rows.length} 筆結果`
        : "可搜尋報告、期刊、縣市與公開政策內容。") +
      (rows.length ? `　${page * 10 + 1}–${Math.min(page * 10 + 10, rows.length)}` : "，請換個關鍵字。");
    list.innerHTML = rows
      .slice(page * 10, page * 10 + 10)
      .map(
        (r) =>
          `<a class="series-link" href="${esc(r.url)}"><div><small>${esc(r.cat)}</small><b>${esc(r.title)}</b></div><span>→</span></a>`,
      )
      .join("");
    prev.disabled = !page;
    next.disabled = (page + 1) * 10 >= rows.length;
    prev.parentElement.hidden = rows.length <= 10;
  }
  input.oninput = filter.onchange = () => {
    page = 0;
    render();
  };
  prev.onclick = () => {
    page--;
    render();
    input.scrollIntoView();
  };
  next.onclick = () => {
    page++;
    render();
    input.scrollIntoView();
  };
  render();
}
