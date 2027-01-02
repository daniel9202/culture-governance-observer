import {
  histories,
  actions,
  compare,
  find,
  journal,
  params,
  remember,
  study,
} from "./explore.js?v=20270102-2";
import { observatoryData, observe, sections } from "./observatory.js?v=20270102-9";
import { isPolicyPage, policyHub, policyPage, spark } from "./policy.js?v=20270102-6";
function countyMap(g) {
  let lines = "",
    shapes = "",
    left = [
      "臺北市",
      "桃園市",
      "新竹縣",
      "新竹市",
      "苗栗縣",
      "臺中市",
      "彰化縣",
      "雲林縣",
      "嘉義市",
      "嘉義縣",
      "臺南市",
      "高雄市",
      "屏東縣",
    ];
  for (let {
    name: c,
    d,
    anchor: [x, y],
  } of g.counties) {
    let island = x < 100,
      j = left.indexOf(c),
      a = j >= 0 ? 142 : 552,
      b =
        j >= 0
          ? [34, 86, 185, 136, 230, 276, 322, 368, 414, 460, 506, 552, 623][j]
          : { 基隆市: 39, 新北市: 100, 宜蘭縣: 178, 南投縣: 280, 花蓮縣: 360, 臺東縣: 526 }[c];
    if (island) {
      x -= 144;
      a = -57;
      b = y + 65;
    }
    shapes +=
      '<path data-c="' +
      c +
      '" transform="translate(' +
      (island ? -144 : 0) +
      ' 0)" d="' +
      d +
      '"><title>' +
      c +
      "</title></path>";
    if (!island)
      lines +=
        '<polyline points="' +
        x +
        "," +
        y +
        " " +
        (x + (a - x) * 0.73) +
        "," +
        b +
        " " +
        a +
        "," +
        b +
        '"/><circle r="3.3" cx="' +
        x +
        '" cy="' +
        y +
        '"/>';
    lines +=
      '<text data-c="' +
      c +
      '" text-anchor="' +
      (island ? "middle" : j >= 0 ? "end" : "start") +
      '" x="' +
      (island ? a : j >= 0 ? a - 7 : a + 7) +
      '" y="' +
      (b + 7) +
      '">' +
      c +
      "</text>";
  }
  let map =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-137 0 785 760" aria-label="選擇台灣縣市">' +
    shapes +
    lines +
    "</svg>";
  return map;
}
async function loadJson(file) {
  // 斷線、下載不完整或伺服器暫時出錯（5xx、429）時，隔 0.5 秒、1.5 秒再試；檔案不存在等錯誤不重試
  for (const wait of [500, 1500, 0]) {
    let status = 0;
    try {
      const response = await fetch(file);
      status = response.status;
      if (response.ok) return await response.json();
    } catch (error) {
      console.warn(file, error);
    }
    if (!wait || (status >= 400 && status < 500 && status !== 429)) throw Error(file + " " + status);
    await new Promise((done) => setTimeout(done, wait));
  }
}
function escapeHTML(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

// 選單與載入失敗畫面不依賴資料，放在 start() 外面，資料沒下載完也能用。
const menuButton = document.getElementById("hamb"),
  menu = document.getElementById("topnav");
const setMenu = (open) => {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", open);
};
menuButton.onclick = () => setMenu(!menu.classList.contains("open"));
menu.onclick = () => setMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !menu.classList.contains("open")) return;
  setMenu(false);
  menuButton.focus();
});
const loadError = document.getElementById("load-error");
loadError.querySelector("button").onclick = () => location.reload();
function showLoadError() {
  for (const section of document.getElementById("main").children) section.hidden = section !== loadError;
}
// 首頁用網址的 # 切換畫面，跳到主要內容時不能改動 #，直接移動焦點。
document.querySelector(".skip").onclick = (e) => {
  e.preventDefault();
  document.getElementById("main").focus();
};
document.getElementById("sites").innerHTML = [
  ["mayors", "縣市長候選人", "各縣市長候選人的文化政見", "候選人政見"],
  ["councilors", "議員候選人", "各縣市議員候選人的文化政見", "候選人政見"],
  ["map", "政見地圖", "從地圖查看各縣市的文化政見", "地圖"],
  ["fulfillment", "現任追蹤", "首長過去政見的實現進度與民意代表任內問政", "現任者"],
  ["civic", "民間訴求", "民間團體提出的文化政策訴求", "民間"],
]
  .map(
    ([p, t, d, s]) =>
      '<a href="' + p + '.html"><i>→</i><small>' + s + "</small><b>" + t + "</b><span>" + d + "</span></a>",
  )
  .join("");
function showElection(presidential) {
  document.getElementById("sites").hidden = document.getElementById("election-description").hidden = presidential;
  document.getElementById("presidential-note").hidden = !presidential;
  for (const link of document.querySelectorAll("#election-tabs a")) {
    const current = link.hash === (presidential ? "#presidential" : "#election");
    if (current) {
      link.setAttribute("aria-current", "page");
      document.title = link.textContent + "｜大選政見追蹤｜文化治理觀察站";
    } else link.removeAttribute("aria-current");
  }
}
// 首頁與大選政見追蹤的入口不需要資料，載入失敗也照常顯示；其他分頁顯示說明，不要讓讀者停在首頁。
const atHome = () => ["", "#home"].includes(location.hash);
const homeTitle = document.title;
function routeWithoutData() {
  document.title = homeTitle;
  const election = ["#election", "#presidential"].includes(location.hash);
  if (!atHome() && !election) return showLoadError();
  for (const section of document.getElementById("main").children)
    section.hidden = section.id !== (election ? "election" : "topics");
  if (election) showElection(location.hash === "#presidential");
}
document.getElementById("topics").hidden = !atHome();

async function start() {
  const [national, library, local, metrics, geometry, research] = await Promise.all(
    [
      "data/central_finance.json?v=20261230-7",
      "data/policy_reports.json?v=20261222-1",
      "data/governments.json",
      "data/region_metrics.json",
      "map-geometry.json",
      "data/research.json?v=20261230-6",
    ].map(loadJson),
  );
  const db = research.records;
  const stamp = "研究資料核對日期 " + research.checked_on;
  const latest = (metric) => db.regional_indicators.find((r) => r.year === "2025" && r.metric === metric);
  const localData = local;
  const regions = metrics.records.filter((r) => r.year === 2024);
  const yr = Array.from({ length: 14 }, (_, i) => 2011 + i);
  function financeSeries(rows, years = yr) {
    const byYear = new Map(rows.map((r) => [r.year, r]));
    return years.map((y) => {
      const r = byYear.get(y);
      return [r.cultural_expenditure_budget, r.cultural_expenditure_final, r.total_budget];
    });
  }
  const central = financeSeries(national.records);
  const reports = library.records.map((r) => [
    r.series,
    r.edition,
    r.period,
    r.title,
    r.published_date,
    r.source_url,
    r.report_url,
    r.attachment_note,
  ]);
  for (const r of db.participation_reports) {
    reports.push(["文化參與調查", r.year, "年度", r.title, "", r.source_url, r.report_url, "加權統計表"]);
  }
  const data = regions.map((r) => [
    r.city,
    [
      r.community_grants_thousand,
      r.community_matching_thousand,
      r.museum_hall_grants_thousand,
      r.museum_hall_matching_thousand,
    ],
    financeSeries(local.records.filter((x) => x.city === r.city)),
  ]);
  document.querySelector("#taiwan").innerHTML = countyMap(geometry);
  const q = (s) => document.querySelector(s),
    v = q("#view"),
    tools = q(".tools"),
    meta = q("#meta"),
    n = (x) => x.toLocaleString("zh-TW", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    link = (url, t) =>
      '<a target="_blank" rel="noopener" href="' + escapeHTML(url) + '">' + escapeHTML(t) + " ↗</a>",
    moc = "https://stat.moc.gov.tw/",
    names = ["文化預算", "文化決算", "預算占比"],
    tabs = ["中央與地方", "縣市財政", "中央補助", "文化場館", "藝文活動", "文化資產"],
    titles = ["台灣文化財政", "22 縣市文化支出", "中央補助與地方配合款", "文化幣與文策院報告"],
    total = yr.map((_, j) => [0, 1, 2].map((k) => data.reduce((s, x) => s + x[2][j][k], 0))),
    // 縣市合併前的地方只有合計；year 是相對 2011 年的位置，這幾年為負數
    earlyYears = db.local_finance_totals.map((r) => r.year),
    early = financeSeries(db.local_finance_totals, earlyYears),
    earlyCentral = financeSeries(national.records, earlyYears),
    shownYear = () => yr[0] + year;
  let mode = 0,
    year = 13,
    metric = 0,
    city = 0,
    plan = 0,
    series = 0,
    search = "";
  function sel(arr, i, title, fn) {
    let s = document.createElement("select");
    s.setAttribute("aria-label", title);
    arr.forEach((x) => s.add(new Option(x)));
    s.selectedIndex = i;
    s.onchange = () => {
      fn(s.selectedIndex);
      draw();
    };
    tools.append(s);
  }
  function table(h, r) {
    remember({
      y: shownYear(),
      measure: metric,
      plan,
      city: mode === 0 ? data[city - 1]?.[0] : mode === 1 ? null : focusCity,
      topic: mode >= 3 ? picks[mode - 3] : null,
    });
    const title =
      q("#finance h1").textContent +
      " · " +
      (mode >= 3
        ? topics[mode - 3][picks[mode - 3]][0]
        : mode === 2
          ? tools.firstElementChild.value
          : names[metric]) +
      (mode === 1 ? " " + shownYear() : "");
    actions(q("#finance-actions"), () => ({
      title,
      rows: [h, ...r],
      source: [...meta.querySelectorAll("a")].map((a) => a.href).join(" "),
      note: q("#sub").textContent + " · 文化部文化統計網",
    }));
    q("#finance .notes table").innerHTML =
      "<thead><tr>" +
      h.map((x) => "<th>" + x + "</th>").join("") +
      "</tr></thead><tbody>" +
      r.map((row) => "<tr>" + row.map((x) => "<td>" + x + "</td>").join("") + "</tr>").join("") +
      "</tbody>";
  }
  const small = (u) => "<small>" + u.trim() + "</small>";
  const unit = () => (metric === 2 ? "%" : " 億元"),
    get = (row) => (metric === 2 ? (row[0] / row[2]) * 100 : row[metric] / 1e8),
    area = () => (city ? data[city - 1][0] : "各縣市合計");
  function trend() {
    const before = city ? [] : early;
    year = Math.max(year, -before.length);
    const years = [...(city ? [] : earlyYears), ...yr],
      last = years.length - 1,
      at = year + before.length;
    let lines = [
        [...(city ? [] : earlyCentral), ...central].map(get),
        [...before, ...(city ? data[city - 1][2] : total)].map(get),
      ],
      labels = ["中央政府", area()],
      h = q("#chart"),
      W = h.clientWidth,
      L = 44,
      B = W < 530 ? 205 : 260,
      R = W - 24,
      T = 18,
      x = (i) => L + ((R - L) * i) / last,
      max = Math.max(...lines.flat()),
      p = 10 ** Math.floor(Math.log10(max / 5)) / 5,
      top = Math.ceil(max / (5 * p)) * 5 * p,
      y = (t) => B - (t * (B - T)) / top;
    q("#stats").innerHTML = lines
      .map(
        (r, i) => "<section>" + labels[i] + " · " + shownYear() + "<b>" + n(r[at]) + small(unit()) + "</b></section>",
      )
      .join("");
    let z =
      '<svg role="img" aria-label="' +
      labels.join("與") +
      names[metric] +
      '趨勢" width="' +
      W +
      '" height="' +
      (B + 34) +
      '">';
    for (let j = 0; j <= 5; j++) {
      let a = (top * j) / 5;
      z +=
        '<path stroke="#d6dfdc" d="M' +
        L +
        " " +
        y(a) +
        "H" +
        R +
        '"/><text text-anchor="end" x="' +
        (L - 7) +
        '" y="' +
        (y(a) + 4) +
        '">' +
        Number(a.toPrecision(3)) +
        "</text>";
    }
    years.forEach((t, j) => {
      if (W > 660 || [2008, 2011, 2015, 2019, 2024].includes(t))
        z += '<text x="' + x(j) + '" y="' + (B + 24) + '" text-anchor="middle">' + t + "</text>";
    });
    z += '<path d="M' + x(at) + " " + T + "V" + B + '" stroke="#667d7a" stroke-dasharray="3 3"/>';
    lines.forEach((r, i) => {
      let c = i ? "#b44824" : "#7a4a80";
      z +=
        '<polyline fill="none" stroke="' +
        c +
        '" stroke-width="3" stroke-dasharray="' +
        (i ? "8 4" : "none") +
        '" points="' +
        r.map((a, j) => x(j) + "," + y(a)).join(" ") +
        '"/>' +
        r
          .map(
            (a, j) =>
              '<circle fill="' +
              c +
              '" cx="' +
              x(j) +
              '" cy="' +
              y(a) +
              '" r="' +
              (j === at ? 6 : 3) +
              '"/>',
          )
          .join("");
    });
    h.innerHTML = z + "</svg>";
    h.onclick = (e) => {
      year = Math.max(
        0,
        Math.min(last, Math.round(((e.clientX - h.getBoundingClientRect().left - L) * last) / (R - L))),
      ) - before.length;
      q("#rail").value = year;
      trend();
    };
    q("#rail").setAttribute("aria-valuetext", shownYear() + " 年");
    table(
      ["年度", ...labels.map((t) => t + "（" + unit().trim() + "）")],
      years.map((t, j) => [t, ...lines.map((r) => n(r[j]))]).reverse(),
    );
  }
  function draw() {
    if (mode >= 3) return regional();
    if (mode === 0) {
      v.innerHTML =
        '<div id="chart"></div><input type="range" aria-label="查看年度" id="rail" min="' +
        (city ? 0 : -early.length) +
        '" max="13" value="' +
        Math.max(year, city ? 0 : -early.length) +
        '">';
      q("#rail").oninput = (e) => {
        year = +e.target.value;
        trend();
      };
      trend();
    } else {
      if (mode === 1) {
        while (tools.children.length > 1) tools.lastElementChild.remove();
        const groups = Object.fromEntries(
          data.map(([name, , series]) => [
            name,
            series.map((r, j) => ({
              year: yr[j],
              value: +get(r).toFixed(4),
              source_url: moc + "StatisticsData.aspx?id=10",
            })),
          ]),
        );
        histories(
          q("#local-history"),
          tools,
          names[metric],
          unit().trim(),
          groups,
          "金額採當年價格，占比以各縣市總預算為分母。",
          "文化部｜地方文化預決算",
          focusCity,
          (name, r) => {
            focusCity = name;
            q("#stats").innerHTML =
              "<section>" +
              name +
              " · " +
              r.year +
              " · " +
              names[metric] +
              "<b>" +
              n(r.value) +
              small(unit()) +
              "</b></section>";
            v.querySelectorAll(".line").forEach((el) =>
              el.classList.toggle("selected", el.querySelector("span").textContent === name),
            );
          },
        );
      }
      let grant = mode === 2,
        rows = data
          .map(([name, g, series]) => {
            let sum = (i) => (plan ? g[2 * (plan - 1) + i] : g[i] + g[i + 2]) / 10;
            return grant ? [name, sum(0), sum(1)] : [name, get(series[year]), 0];
          })
          .sort((a, b) => b[1] + b[2] - a[1] - a[2]),
        max = rows[0][1] + rows[0][2];
      let chosen = location.hash.startsWith("#local-") && rows.find((r) => r[0] === focusCity);
      q("#stats").innerHTML = chosen
        ? "<section>" +
          focusCity +
          " · " +
          (grant ? "補助與配合款合計" : names[metric]) +
          "<b>" +
          n(chosen[1] + chosen[2]) +
          small(grant ? " 萬元" : unit()) +
          "</b></section>"
        : "";
      v.innerHTML =
        (grant
          ? '<div class="keys">2024 年　<b>中央核定補助</b><b>地方配合款</b>右列為合計（萬元）</div>'
          : '<div class="keys">' + yr[year] + " 年排名 · " + names[metric] + "（" + unit() + "）</div>") +
        rows
          .map(
            ([name, a, b]) =>
              '<div class="line' +
              (location.hash.startsWith("#local-") && name === focusCity ? " selected" : "") +
              '"><span>' +
              name +
              '</span><div class="track" title="' +
              (grant ? "中央 " + n(a) + " 萬元、地方 " + n(b) + " 萬元" : n(a) + unit()) +
              '"><div style="background:var(--viz);width:' +
              (a / max) * 100 +
              '%"></div><div style="background:var(--o);width:' +
              (b / max) * 100 +
              '%"></div></div><b>' +
              n(a + b) +
              (metric === 2 && !grant ? "%" : "") +
              "</b></div>",
          )
          .join("");
      table(
        grant ? ["縣市", "中央（萬）", "地方（萬）", "合計（萬）"] : ["縣市", names[metric] + unit()],
        rows.map(([t, a, b]) => (grant ? [t, n(a), n(b), n(a + b)] : [t, n(a)])),
      );
    }
  }
  const topics = [
    [
      ["文化展演場地", "處", "cultural_venues_total"],
      ["專職藝文場地", "處", "dedicated_arts_venues"],
      ["地方文化館", "家", "local_cultural_halls"],
    ],
    [
      ["藝文活動", "個", "arts_events_total"],
      ["出席人次", "千人次", "arts_attendance_thousands"],
      ["藝術節慶", "個", "festivals"],
    ],
    [
      ["古蹟", "處", "monuments"],
      ["歷史建築", "處", "historical_buildings"],
      ["傳統藝術", "項", "traditional_arts"],
    ],
  ];
  const picks = [0, 0, 0];
  let focusCity = "";
  function regional() {
    let [name, u, k] = topics[mode - 3][picks[mode - 3]],
      r = regions.map((a) => [a.city, a[k]]).sort((a, b) => b[1] - a[1]),
      max = r[0][1],
      sum = r.reduce((s, a) => s + a[1], 0),
      num = (x) => x.toLocaleString("zh-TW");
    q("#sub").textContent = "2024 年　／　" + name + "（" + u + "）";
    let active = r.find((a) => a[0] === focusCity);
    q("#stats").innerHTML =
      "<section>22 縣市合計<b>" +
      num(sum) +
      small(u) +
      "</b></section>" +
      (active ? "<section>" + active[0] + "<b>" + num(active[1]) + small(u) + "</b></section>" : "");
    v.innerHTML =
      '<div class="regions">' +
      r
        .map(
          ([c, a]) =>
            '<button class="district" aria-pressed="' +
            (c === focusCity) +
            '"><span>' +
            c +
            '</span><span class="track"><i style="width:' +
            (100 * a) / max +
            '%"></i></span><b>' +
            num(a) +
            "</b></button>",
        )
        .join("") +
      "</div>";
    v.querySelectorAll("button").forEach(
      (el, i) =>
        (el.onclick = () => {
          focusCity = focusCity === r[i][0] ? "" : r[i][0];
          tools.lastChild.value = focusCity || "全部縣市";
          regional();
          v.querySelectorAll("button")[i].focus({ preventScroll: true });
        }),
    );
    table(
      ["縣市", name + "（" + u + "）"],
      r.map(([c, a]) => [c, num(a)]),
    );
    meta.innerHTML =
      "2024 年縣市統計，依數量排序。" +
      (k === "arts_attendance_thousands" ? "出席人次可重複計入同一位觀眾。" : "") +
      "　" +
      link(moc + "eBook_List_DoL.aspx?id=114_01&year=2025", "文化部文化統計網");
  }
  function theme(i) {
    mode = i;
    tools.replaceChildren();
    q("#workspace").classList.remove("trend");
    q("#finance .notes details").hidden = false;
    q("#finance .notes details").open = false;
    q("#finance h1").textContent = tabs[i];
    document
      .querySelectorAll("#finance nav button")
      .forEach((x, j) => x.setAttribute("aria-pressed", i === +x.dataset.index));
    sel(
      topics[i - 3].map((t) => t[0]),
      picks[i - 3],
      "指標",
      (j) => (picks[i - 3] = j),
    );
    const cities = ["全部縣市", ...regions.map((a) => a.city)];
    sel(cities, Math.max(0, cities.indexOf(focusCity)), "標示縣市", (j) => (focusCity = j ? cities[j] : ""));
    regional();
  }
  function change(i) {
    q("#local-history").hidden = i !== 1;
    q("#local-history").replaceChildren();
    if (i >= 3) return theme(i);
    q("#stats").innerHTML = "";
    q("#workspace").classList.toggle("trend", i === 0);
    q("#sub").textContent = [
      "2008–2024　年度趨勢（個別縣市自 2011 年起）",
      "2011–2024　歷年趨勢與最新年度排名",
      "2024　兩類計畫核定經費",
    ][i];
    mode = i;
    q("#finance h1").textContent = titles[i];
    tools.replaceChildren();
    q("#finance .notes details").open = false;
    q("#finance .notes details").hidden = i === 3;
    document
      .querySelectorAll("#finance nav button")
      .forEach((x, j) => x.setAttribute("aria-pressed", i === +x.dataset.index));
    if (!i) sel(["各縣市合計", ...data.map((r) => r[0])], city, "地方範圍", (j) => (city = j));
    if (i === 1) {
      year = yr.length - 1;
      if (focusCity && !params().has("field")) remember({ field: focusCity });
    }
    if (i < 2) sel(["文化支出預算", "文化支出決算", "文化預算占總預算"], metric, "指標", (j) => (metric = j));
    if (i === 2) sel(["兩類計畫合計", "社區營造", "博物館及地方文化館"], plan, "計畫", (j) => (plan = j));
    meta.innerHTML =
      i < 2
        ? (i ? "2011" : "2008") + "–2024 年，政事別文化支出，採當年價格。占比以各級政府總預算為分母，地方合計按總額計算。中央與地方不相加。" +
          (i ? "" : "地方合計在 2008–2010 年為合併前的 25 縣市，2011 年起為 22 縣市；選個別縣市時從 2011 年開始。") +
          "<br>文化部文化統計網　" +
          link(moc + "StatisticsData.aspx?id=4", "中央原表") +
          "　" +
          link(moc + "StatisticsData.aspx?id=10", "地方原表")
        : i === 2
          ? "僅涵蓋社區營造、博物館及地方文化館兩類計畫，核定補助並非實際撥款。 " +
            link(moc + "eBook_List_DoL.aspx?id=114_01&year=2025", "文化部文化統計網")
          : "本頁提供書目檢索，官方報告與附件需連網閱讀。季報和年報分列。";
    draw();
  }
  const conferenceDocs = library.records.filter((r) => r.series === "全國文化會議");
  const papers = library.records.filter((r) => r.series === "文化政策白皮書");
  const editions = [...new Set(conferenceDocs.map((r) => r.edition))].sort().reverse();
  const conferenceRoutes = new Map(editions.map((edition, i) => [
    i === 0 ? "conference" : "conference-" + edition.slice(0, 4), edition,
  ]));
  function documentLinks(rows) {
    return rows.map((r) =>
      `<a class="series-link" href="${escapeHTML(r.source_url)}" target="_blank" rel="noopener noreferrer">
        <div><b>${escapeHTML(r.title)}</b><small>${escapeHTML(r.attachment_note)}</small></div>
        <span>${escapeHTML(r.period)} ↗</span></a>`
    ).join("");
  }
  q("#conference-policy").innerHTML = documentLinks(papers);
  q("#conference-years").innerHTML = [...conferenceRoutes].map(([route, year]) =>
    `<a href="#${route}">${escapeHTML(year)}</a>`
  ).join("");
  function showConference(key) {
    const year = conferenceRoutes.get(key);
    for (const a of q("#conference-years").querySelectorAll("a")) {
      if (a.hash === "#" + key) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    q("#conference-title").textContent = year + " 年會議文件";
    q("#conference-docs").innerHTML = documentLinks(conferenceDocs.filter((r) => r.edition === year));
    document.title = year + " 全國文化會議｜文化治理觀察站";
  }
  const seriesNames = ["全部報告", "文化幣", "消費趨勢調查", "文創產業年報", "文化參與調查"];
  const countSeries = (i) => reports.filter((r) => !i || r[0] === seriesNames[i]).length;
  const seriesTitles = [
    "全部官方報告",
    "文化幣使用報告",
    "臺灣文化內容消費趨勢調查",
    "臺灣文化創意產業發展年報",
    "民眾文化參與及消費調查",
  ];
  const siteTitle = document.title;
  function seriesLink(i) {
    const editions = reports
      .filter((r) => r[0] === seriesNames[i])
      .map((r) => r[1])
      .sort();
    const agency = i === 1 || i === 4 ? "文化部" : "文化內容策進院";
    const range =
      i === 4
        ? "2014/15–2024/25 年調查"
        : escapeHTML(editions[0]) + "–" + escapeHTML(editions.at(-1)) + (i === 3 ? " 年版" : " 年");
    return `<a class="series-link" href="#reports-${i}"><div><b>${seriesTitles[i]}</b>
      <small>${agency}　${range}</small></div>
      <span aria-hidden="true">→</span></a>`;
  }
  function showFeature(i) {
    const article = q("#feature");
    article.hidden = !i;
    article.replaceChildren();
    q("#library").classList.toggle("in-series", !!i);
    document.title = i ? seriesTitles[i] + "｜文化治理觀察站" : siteTitle;
    if (!i) return;
    article.innerHTML = `<h1>${seriesTitles[i]}</h1>`;
    if (i !== 3) article.insertAdjacentHTML("beforeend", `<small>${stamp}</small>`);
    if (i === 3) {
      article.innerHTML += "<p>文化內容策進院出版。按年報版本排列，可直接開啟官方 PDF。檔案較大，使用手機時請留意流量。</p>";
      return;
    }
    if (i === 4) article.insertAdjacentHTML("beforeend", '<p><a href="#frequency">查看各類活動參與頻率與閱讀時數 →</a></p>');
    study(article, i, db);
  }
  let page = 0;
  q("#series").innerHTML = seriesNames.map((name, i) => `<a href="#reports-${i}">${name}</a>`).join("");
  let kind = "all";
  const filters = document.querySelectorAll(".library-filters button");
  const normalize = (value) => value.trim().replaceAll("台", "臺").toLowerCase();
  const journalText = normalize(
    q("#journals article").textContent +
      db.cpme_articles.map((r) => [r.title, r.authors, r.year].join(" ")).join(" "),
  );
  for (const button of filters) {
    button.onclick = () => {
      kind = button.dataset.kind;
      page = 0;
      books();
    };
  }
  function books() {
    const term = normalize(search);
    for (const button of filters) button.setAttribute("aria-pressed", String(kind === button.dataset.kind));
    const overview = q("#bookback").hidden && !term;
    q("#browse-all").hidden = !overview;
    q("#report-label").textContent = series ? seriesNames[series] : "官方報告";
    q("#official h3").hidden = !!series;
    const pageSize = series === 3 ? 6 : 4;
    q("#search").placeholder =
      kind === "journals"
        ? "搜尋期刊或研究主題"
        : kind === "reports"
          ? "搜尋年份、標題或附件"
          : "搜尋報告或期刊";
    let a = reports.filter(
      (r) =>
        (!series || r[0] === seriesNames[series]) &&
        normalize(r.slice(0, 5).concat(r[7]).join(" ")).includes(term),
    );
    q("#official").hidden = kind === "journals" || !a.length;
    q("#journal-link").href =
      term && db.cpme_articles.some((r) => normalize([r.title, r.authors, r.year].join(" ")).includes(term))
        ? "#journal?q=" + encodeURIComponent(search.trim())
        : "#journal";
    q("#journals").hidden = kind === "reports" || !journalText.includes(term);
    q("#no-research").hidden = !q("#official").hidden || !q("#journals").hidden;
    q("#report-count").textContent = a.length + " 份文件";
    q("#results").innerHTML = overview
      ? [1, 2, 4, 3].filter(countSeries).map(seriesLink).join("") +
        '<a class="series-link" href="#conference"><div><b>全國文化會議與文化政策白皮書</b><small>歷屆實錄、提問與回應、政策建議</small></div><span aria-hidden="true">→</span></a>'
      : a
          .slice(page * pageSize, (page + 1) * pageSize)
          .map(
            ([s, y, t, name, date, u, f, note]) =>
              s === "全國文化會議" || s === "文化政策白皮書"
                ? documentLinks([{ title: name, source_url: u, attachment_note: note, period: t }])
                : '<div class="report"><div><b>' +
              escapeHTML(name) +
              "</b><small>" +
              s +
              "　" +
              escapeHTML(
                date
                  ? "發布 " + date
                  : s === "文化參與調查"
                    ? y + "/" + (+y + 1) + " 年調查"
                    : y + " 年 " + t,
              ) +
              (note ? " · " + escapeHTML(note) : "") +
              "</small></div><div>" +
              (f && ["消費趨勢調查", "文創產業年報"].includes(s)
                ? link(f, "原報告 PDF") + link(u, "官方介紹與附件")
                : link(u, s === "文化幣" ? "官方目錄" : s === "文化參與調查" ? "統計表" : "官方報告與下載") +
                  (f ? link(f, "原報告") : "")) +
              "</div></div>",
          )
          .join("");
    const pages = Math.ceil(a.length / pageSize);
    q("#pages").hidden = overview || pages <= 1;
    q("#page-status").textContent = `第 ${page + 1} / ${pages} 頁`;
    q("#previous").disabled = page === 0;
    q("#next").disabled = page + 1 >= pages;
  }
  for (const [id, step] of [
    ["#previous", -1],
    ["#next", 1],
  ]) {
    q(id).onclick = () => {
      page += step;
      books();
      q("#library .archive").scrollIntoView();
    };
  }
  q("#search").oninput = (e) => {
    search = e.target.value;
    page = 0;
    books();
  };
  const signed = (x, digits) => (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(digits);
  // points：[年度標示, 數值]。relative：以百分比表示增減；否則是百分點或原單位的差
  const reading = (label, points, unit, digits, gap, relative) => {
    const [[before, old], [now, value]] = points.filter((p) => p[1] != null).slice(-2),
      diff = relative ? (value / old - 1) * 100 : value - old;
    return `${spark(points.filter((p) => p[1] != null))}<p><small>${label}，${now}</small><strong>${value.toFixed(digits)}<u>${unit}</u></strong><small>較${String(before).length > 4 ? "前一期" : ` ${before} 年`} ${signed(diff, relative ? 1 : digits)}${relative ? "%" : " " + gap}</small></p>`;
  };
  const metric1 = (rows, keep, label) => rows.filter(keep).map((r) => [label(r), +r.value]);
  const museum = metric1(
    db.participation_metrics,
    (r) => r.metric === "參觀博物館" && r.group === "全體",
    (r) => `${r.year}–${+r.year + 1}`,
  ).sort();
  const coin = metric1(
      db.research_metrics,
      (r) => r.series === "文化幣" && r.label === "領取率" && r.period.endsWith("年度"),
      (r) => r.period.slice(0, 4),
    ).sort(),
    granted = metric1(
      db.regional_indicators,
      (r) => r.city === "全國" && r.metric === "核定補助" && +r.year > 2015,
      (r) => r.year,
    )
      .sort()
      .map(([year, thousand]) => [year, thousand / 1e5]),
    jobs = metric1(
      db.research_metrics,
      (r) => r.series === "文化就業" && r.metric === "就業人數" && r.label === "合計",
      (r) => r.period,
    )
      .sort()
      .map(([year, people]) => [year, people / 1e4]);
  // 每類統計：[類別, [[名稱, 數字, [[子頁, 連結], …], 相關政策], …]]；第一個子頁也是名稱的連結
  const budgetLink = [["各項業務的預算", "policy"]],
    moneyLink = [["各項業務的經費分配與補助對象", "policy"]],
    topicLink = [["出版與閱讀", "publishing"], ["表演與視覺藝術", "arts"]];
  const openData = [
    ["財政", [
      ["中央文化財政", reading("占總預算", yr.map((y, i) => [y, (central[i][0] / central[i][2]) * 100]), "%", 2, "百分點"), [["", "central-0"]]],
      ["文化部與所屬機構預算", "", [["", "institutions"]], budgetLink],
    ]],
    ["補助", [["中央補助", reading("社造與地方館補助", granted, "億元", 2, "", true), [["補助對象", "grants"], ["歷年補助", "subsidy"], ["各縣市比較", "central-2"]], moneyLink]]],
    ["參與", [["文化參與", reading("參觀博物館", museum, "%", 1, "百分點"), [["參與率調查", "reports-4"], ["參與頻率", "frequency"]], [...topicLink, ["社區與博物館", "community"], ["影視音與公共媒體", "media"]]]]],
    ["消費", [["文化消費", reading("文化幣領取率", coin, "%", 1, "百分點"), [["文化幣", "reports-1"], ["文化內容消費", "reports-2"], ["家庭文化支出", "household"]], [...topicLink, ["文化創意產業", "creative-industry"]]]]],
    ["產業與就業", [["文化產業與就業", reading("文化就業", jobs, "萬人", 1, "", true), [["文化就業", "employment"], ["文創產業統計", "creative"], ["文創產業年報", "reports-3"]], [...topicLink, ["影視音與公共媒體", "media"], ["文化創意產業", "creative-industry"]]]]],
  ];
  // 文化統計、文化政策兩個入口，以及政策之下的會議頁：[分頁與標題, 說明]
  const hubPages = {
    central: ["文化統計", "政府花多少錢在文化上、補助了誰，民眾多常參加文化活動、花多少錢，又有多少人靠文化工作維生。這裡用政府公布的歷年統計和調查，呈現台灣的文化環境。數字下方是和前一期相比的變化。"],
    policy: ["文化政策", "政府怎麼支持創作、保存文化，讓每個人都能參與。"],
    meetings: ["會議與白皮書", "《文化基本法》規定文化部每四年召開全國文化會議，聽取各界意見。這裡收錄 2017 年以來三屆會議的意見、政府回應與文件，以及 2018 年《文化政策白皮書》的落實情形。"],
  };
  const policyTexts = [
    [["施政計畫的變化", "plans"], "文化部每年寫下隔年要做的事。把歷年放在一起，看重點怎麼移動。"],
    [["文化法律與辦法", "laws"], "文化部主管的法律、施行細則和辦法，依業務整理。"],
    [["文化發展基金", "fund"], "依《文化基本法》設置，在一般預算之外支持文化發展和公共媒體。"],
    [["全國文化會議與白皮書", "meetings"], "民間提出的意見、政府的回應，以及 2018 年白皮書後來做到多少。"],
  ];
  const meetingTexts = [
    ["會議與白皮書追蹤", "", "2018–2026 年", [["會議的建議與回應", "tracking"], ["白皮書落實情形", "whitepaper"]]],
    ["三屆議題比較", "看每屆各議題占多少意見，點開可讀原文", "2017、2021–2022、2026 年", [["", "forums"]]],
    ["會議實錄與文件", "按屆次查閱實錄、手冊與意見回復", `${conferenceDocs.length} 份文件`, [["", "conference"]]],
  ];
  const linkTo = ([name, id]) => `<a href="#${id}">${name}</a>`;
  const statRow = ([name, figure, links, related]) =>
    `<div class="stat"><div><h3>${linkTo([name, links[0][1]])}</h3>${links.length > 1 ? `<p>${links.map(linkTo).join("")}</p>` : ""}${related ? `<p class="rp">相關政策：${related.map(linkTo).join("、")}</p>` : ""}</div>${figure}</div>`;
  q("#central-hub").innerHTML =
    `<section id="hub-central">${openData.map(([name, rows]) => `<section class="stat-cat"><h2>${name}</h2><div>${rows.map(statRow).join("")}</div></section>`).join("")}</section>
    <section id="hub-policy" class="pol"></section>
    <section id="hub-meetings"><div class="hub-texts">${meetingTexts
      .map(([name, text, period, links]) => `<article class="hub-entry"><small>${period}</small><h2>${linkTo([name, links[0][1]])}</h2><p>${links.length > 1 ? links.map(linkTo).join("") : text}</p></article>`)
      .join("")}</div></section>`;
  // 機構金額在較大的資料檔裡，進入這頁才載入；載入失敗時連結仍可點
  let hubReady;
  const fillHub = () =>
    (hubReady ??= observatoryData(loadJson)
      .then(({ records }) => {
        const sums = {};
        for (const r of records.institution_amounts)
          if (r.scope === "主管歲出預算" || r.scope.startsWith("一般性補助款")) sums[r.year] = (sums[r.year] || 0) + +r.thousand / 1e5;
        q('#hub-central [href="#institutions"]')
          .closest(".stat")
          .insertAdjacentHTML("beforeend", reading("歲出預算", Object.entries(sums).sort(), "億元", 2, "", true));
      })
      .catch((error) => {
        console.error(error);
        hubReady = null;
      }));
  const county = q("#county"),
    map = q("#taiwan"),
    num4 = (x) => x.toLocaleString("zh-TW");
  county.add(new Option("22 縣市", ""));
  for (let c of data) county.add(new Option(c[0], c[0]));
  function pick(c) {
    focusCity = c;
    county.value = c;
    city = data.findIndex((r) => r[0] === c) + 1;
    map.querySelectorAll("[data-c]").forEach((e) => e.classList.toggle("chosen", e.dataset.c === c));
    let r = regions.find((x) => x.city === c),
      a = data.find((x) => x[0] === c),
      val = (k) => num4(r ? r[k] : regions.reduce((s, x) => s + x[k], 0));
    let topics4 = [
      ["地方文化財政", "2024 年文化支出預算 " + n((a ? a[2] : total)[13][0] / 1e8) + " 億元", 1],
      ["補助與配合款", "社區營造、博物館及地方文化館", 2],
      ["文化場館", "文化展演場地 " + val("cultural_venues_total") + " 處", 3],
      ["藝文活動", "藝文活動 " + val("arts_events_total") + " 個", 4],
      ["文化資產", "古蹟 " + val("monuments") + " 處、歷史建築 " + val("historical_buildings") + " 處", 5],
    ];
    q("#localList").innerHTML =
      "<p><b>" +
      (c || "22 縣市合計") +
      "</b>　<small>2024 年主題概覽</small></p>" +
      '<a href="#compare' +
      (c ? "?cities=" + encodeURIComponent(c) : "") +
      '"><i>→</i><b>縣市比較</b><small>人均文化預算、每十萬人場地數等 8 項指標</small></a>' +
      topics4
        .map(([t, d, j]) => '<a href="#local-' + j + '"><i>→</i><b>' + t + "</b><small>" + d + "</small></a>")
        .join("") +
      '<a href="' +
      (c ? "region.html?city=" + encodeURIComponent(c) : "regions.html") +
      '" target="_blank" rel="noopener"><i>↗</i>' +
      (c || "各縣市") +
      "政策與議題專頁</a>";
  }
  county.onchange = () => pick(county.value);
  map.onclick = (e) => {
    let c = e.target.dataset.c;
    if (c) pick(c);
  };
  map.onpointerover = (e) => {
    let c = e.target.dataset.c;
    map.querySelectorAll("path").forEach((el) => el.classList.toggle("hot", el.dataset.c === c));
  };
  map.onpointerleave = () => map.querySelectorAll(".hot").forEach((el) => el.classList.remove("hot"));
  function route() {
    loadError.hidden = true;
    let key = location.hash.slice(1).split("?")[0] || "home",
      m = key.match(/^(central|local)-([0-5])$/),
      book = key.match(/^reports-([01234])$/),
      local = key === "local" || m?.[1] === "local",
      hub = Object.hasOwn(hubPages, key),
      cent = hub || m?.[1] === "central",
      presidential = key === "presidential",
      election = key === "election" || presidential,
      extra = Object.hasOwn(sections, key) || isPolicyPage(key) || ["compare", "journal", "find"].includes(key),
      conference = conferenceRoutes.has(key),
      shelf = key === "library",
      home = !(cent || local || election || conference || book || extra || shelf);
    q("#topics").hidden = !home;
    q("#library").hidden = !shelf;
    q("#election").hidden = !election;
    q("#conference").hidden = !conference;
    q("#national").hidden = !hub;
    if (hub) {
      for (const id of Object.keys(hubPages)) q("#hub-" + id).hidden = id !== key;
      [q("#national h1").textContent, q("#national .lead p").textContent] = hubPages[key];
      const back = q("#national .back"),
        meetings = key === "meetings";
      back.href = meetings ? "#policy" : "#home";
      back.textContent = meetings ? "← 文化政策" : "← 首頁";
    }
    if (key === "central") fillHub();
    if (key === "policy") policyHub(q("#hub-policy"), policyTexts);
    q("#local").hidden = key !== "local";
    q("#finance").hidden = !m;
    q("#bookback").hidden = !book;
    q("#topnav")
      .querySelectorAll("a")
      .forEach((a) => {
        if (
          a.hash ===
          (book || ["journal", "downloads", "frequency"].includes(key)
            ? "#library"
            : local || ["compare", "resources"].includes(key)
              ? "#local"
              : conference || isPolicyPage(key) || ["policy", "meetings", "tracking", "plans", "forums", "whitepaper", "fund"].includes(key)
                ? "#policy"
              : cent || ["institutions", "grants", "subsidy", "household", "employment", "creative"].includes(key)
                ? "#central"
                : election ? "#election" : "#" + key)
        )
          a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
    series = book ? +book[1] : 0;
    showFeature(series);
    if (conference) showConference(key);
    if (hub) document.title = hubPages[key][0] + "｜文化治理觀察站";
    if (election) showElection(presidential);
    const extraPage = q("#extra");
    extraPage.hidden = !extra;
    extraPage.replaceChildren();
    if (extra) {
      if (Object.hasOwn(sections, key))
        observe(extraPage, key, loadJson, { ...db, central: national.records, reports: library.records });
      if (isPolicyPage(key)) policyPage(extraPage, key, loadJson, db);
      if (key === "compare") compare(extraPage, db, regions, localData.records);
      if (key === "journal") journal(extraPage, db);
      if (key === "find")
        find(extraPage, db, library.records, regions, loadJson).catch(
          () => showLoadError(),
        );
      document.title = extraPage.querySelector("h1").textContent + "｜文化治理觀察站";
    }
    q("#last-check").textContent = stamp;

    q("#library h2").ariaLevel = shelf || (book && !series) ? "1" : null;
    q("#library").classList.toggle("as-page", shelf);
    q("#library-back").hidden = q("#library-intro").hidden = !shelf;
    if (shelf) document.title = "研究資料庫｜文化治理觀察站";
    if (key === "local") document.title = "地方文化政策｜文化治理觀察站";
    q("#library h2").innerHTML = series
      ? series === 3
        ? "年報目錄"
        : "歷年報告與原檔"
      : "研究資料庫<small>RESEARCH LIBRARY</small>";
    if (book || shelf) {
      q("#library").hidden = false;
      kind = book ? "reports" : "all";
      q("#series").hidden = !book;
      q(".library-filters").hidden = !!book;
      for (const a of q("#series").querySelectorAll("a")) {
        if (a.hash === "#" + key) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
      q("#search").value = search = "";
      page = 0;
      books();
    }
    if (key === "local") pick(focusCity);
    if (m) {
      const i = +m[2];
      q("#finance .back").href = local ? "#local" : "#central";
      q("#finance .back").textContent = local ? "← 地方文化政策" : "← 文化統計";
      q(".eyebrow").textContent = local ? "地方文化政策　/　LOCAL" : "文化統計　/　NATIONAL";
      q("#finance nav").replaceChildren();
      for (const j of local ? [1, 2, 3, 4, 5] : [0, 2]) {
        let b = document.createElement("button");
        b.textContent = j === 0 ? "中央財政" : tabs[j];
        b.dataset.index = j;
        b.onclick = () => (location.hash = (local ? "local-" : "central-") + j);
        q("#finance nav").append(b);
      }
      const state = params();
      const pickIndex = (name, max) => {
        const v = Number(state.get(name));
        return Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
      };
      year = +state.get("y") >= yr[0] - (i ? 0 : early.length) && +state.get("y") <= yr.at(-1) ? +state.get("y") - yr[0] : yr.length - 1;
      metric = pickIndex("measure", 2);
      plan = pickIndex("plan", 2);
      if (i >= 3) picks[i - 3] = pickIndex("topic", topics[i - 3].length - 1);
      if (state.has("city"))
        focusCity = data.some((a) => a[0] === state.get("city")) ? state.get("city") : "";
      else if (!local) focusCity = "";
      const info = q("#finance-latest");
      const budget = latest("文化支出預算"),
        events = latest("藝文活動數");
      info.innerHTML =
        (i === 0
          ? `2025 年中央文化支出法定預算 <b>${n(budget.value / 1e8)} 億元</b>，每人 ${num4(latest("文化支出預算每人金額").value)} 元（暫時資料，不含追加減）　${link(budget.source_url, "文化部原表")}。下圖採預決算均完整的年度。`
          : i === 4
            ? `2025 年全國藝文活動 <b>${num4(events.value)} 個</b>，出席 ${num4(latest("藝文活動出席人次").value)} 千人次（暫時資料）　${link(events.source_url, "文化部原表")}。下圖按 2024 年縣市資料比較。`
            : local
              ? '<a href="#compare' +
                (i === 3 ? "?indicator=" + encodeURIComponent("每十萬人展演場所") : "") +
                '">比較縣市人均預算與展演場所 →</a>'
              : "") +
        "　" +
        stamp;

      city = data.findIndex((r) => r[0] === focusCity) + 1;
      change(i);
      document.title = `${q("#finance h1").textContent}｜${local ? "地方" : "中央"}文化政策｜文化治理觀察站`;
    }
    else scrollTo(0, 0);
  }
  pick("");
  route();
  window.addEventListener("hashchange", route);
  // 視窗縮放或捲軸出現都會改變寬度，寬度不符就重畫，右側年份才不會被切
  new ResizeObserver(() => {
    const chart = q("#chart"),
      drawn = chart?.querySelector("svg")?.getAttribute("width");
    if (!q("#finance").hidden && !mode && drawn && +drawn !== chart.clientWidth) trend();
  }).observe(q("#finance"));
}
start().catch((error) => {
  console.error(error);
  routeWithoutData();
  window.addEventListener("hashchange", routeWithoutData);
});
