export { encodeCSV, save, select, ext, esc, num };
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
        ctx.fillStyle = i % 2 ? "#f5e2d7" : "#e6d8e8";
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
    const { title, rows, note, download } = getData();
    if (download) return download();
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
// Missing years occupy their own position and split the line.
function timeline(host, title, unit, series, note, credit) {
  const years = series.flatMap((s) => s.points.map((r) => r.year));
  const start = Math.min(...years),
    end = Math.max(...years);
  const labels = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const lines = series.map((s) => ({ ...s, values: new Map(s.points.map((r) => [r.year, r])) }));
  const style = getComputedStyle(document.body);
  const ink = style.color,
    paper = style.backgroundColor;
  const colors = ["--viz", "--o"].map((k) => style.getPropertyValue(k).trim());
  const values = series.flatMap((s) => s.points.map((r) => r.value));
  const high = Math.max(...values),
    low = Math.min(...values);
  const rough = Math.max(high - low, high * 0.12, 0.04) / 4;
  const scale = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((x) => x * scale >= rough) * scale;
  const bottom = Math.max(0, Math.floor(low / step) * step - (low % step < step * 0.08 ? step : 0));
  const top = Math.ceil(high / step) * step + (high % step > step * 0.92 || high === bottom ? step : 0);
  const fmt = (x) => num(+x.toFixed(5));
  const span = series.some((s) => s.points.some((r) => r.span));
  const date = (y) => (span ? `${y}–${y + 1} 期` : String(y));
  const periodHint = "每段短橫線代表一期，統計受訪前一年的參與情形。";
  const gap = labels.filter((y) => lines.every((s) => !s.values.has(y)));
  const missing = (year) => (span && year === 2022 ? "文化部未公布該年資料" : "未收錄");
  const gapNote = gap.map((year) => date(year) + (span ? "，" : " 年，") + missing(year)).join("。");
  const legend = lines.map((s) => s.name).join("、");
  const desc = title + "（" + unit + "） · " + legend;
  function render(width, download = false) {
    const w = Math.max(228, width),
      narrow = w < 445;
    const h = download ? 318 : narrow ? 216 : 254;
    const ticks = Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + i * step);
    const left = 16 + Math.max(...ticks.map((v) => fmt(v).length)) * 7;
    const right = w - (span ? 10 : 19),
      base = h - 32;
    // 跨年資料以調查期為單位，每期占一格。位置不代表實際訪問月份。
    const pitch = (right - left) / Math.max(end - start + (span ? 1 : 0), 1);
    const x = (year) => left + pitch * (year - start + (span ? 0.5 : 0));
    const y = (v) => base - ((base - 19) * (v - bottom)) / (top - bottom);
    const stride = Math.max(1, Math.ceil((span ? 79 : 46) / pitch));
    let g = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(desc)}" font-size="12" font-family="sans-serif" fill="${ink}">`;
    if (span && !download)
      g += `<rect class="cursor" x="${-pitch / 2}" y="10" width="${pitch}" height="${base - 10}" fill="${colors[0]}" opacity=".09"/>`;
    for (const v of ticks) {
      g += `<path d="M${left} ${y(v)}H${right}" stroke="${ink}" opacity=".15"/><text x="${left - 9}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    }
    for (const yr of labels) {
      const xx = x(yr);
      if (gap.includes(yr))
        g += `<path d="M${xx} 19V${base}" stroke="${ink}" stroke-dasharray="2 4" opacity=".45"/>`;
      if (span)
        g += `<path d="M${xx - pitch / 2} ${base}v5 M${xx + pitch / 2} ${base}v5" stroke="${ink}" opacity=".35"/>`;
      if (yr === end || ((yr - start) % stride === 0 && yr <= end - stride)) {
        const labelX = span ? Math.min(w - 36, Math.max(36, xx)) : xx;
        g += `<text x="${labelX}" y="${base + 23}" text-anchor="middle">${span ? yr + "–" + (yr + 1) : date(yr)}</text>`;
      }
    }
    lines.forEach((s, i) => {
      let d = "",
        dots = "";
      for (const yr of labels) {
        const p = s.values.get(yr);
        if (!p) continue;
        const xx = x(yr),
          yy = y(p.value);
        if (span) {
          const half = pitch * 0.29;
          d += (s.values.has(yr - 1) ? "L" : "M") + (xx - half) + " " + yy + "H" + (xx + half);
          dots += `<path d="M${xx - half} ${yy}h${half * 2}" stroke="${colors[i]}" stroke-width="4" stroke-linecap="round"><title>${esc(s.name)} ${date(yr)}　${fmt(p.value)}${unit}</title></path>`;
          continue;
        }
        // split：計畫或分類在這年改變，前後不連線
        d += (s.values.has(yr - 1) && !p.split ? "L" : "M") + xx + " " + yy;
        dots += `<circle cx="${xx}" cy="${yy}" r="${i ? 3.4 : 3.8}" fill="${i ? colors[i] : paper}" stroke="${colors[i]}" stroke-width="2"><title>${esc(s.name)} ${date(yr)}　${fmt(p.value)}${unit}</title></circle>`;
      }
      g += `<path class="series-path" stroke="${colors[i]}" stroke-width="2.5" ${i ? 'stroke-dasharray="6 4"' : ""} d="${d}" fill="none"/>${dots}`;
    });
    if (!download && !span) g += `<path class="cursor" stroke="${ink}" stroke-opacity=".33" d="M0 12V${base}"/>`;
    return { svg: g + "</svg>", x, pitch, width };
  }
  host.innerHTML = `<h3>${esc(title)} <small>（${unit}）</small></h3><div class="readout" aria-live="polite"></div><div class="timeplot" role="slider" tabindex="0" aria-label="查看各年數值" aria-valuemin="${start}" aria-valuemax="${end}"></div>${gap.length ? `<small>${gapNote}。</small>` : ""}<small>${esc(note)}</small><small>${ext(series[0].points.at(-1).source_url, credit)}　各期來源見數值表</small><div class="actions"></div><details><summary>查看數值表與出處</summary><div class="table-scroll"><table><thead><tr><th>年度</th>${lines.map((s) => `<th>${esc(s.name)}（${unit}）</th>`).join("")}</tr></thead><tbody>${labels
    .map(
      (yr) =>
        `<tr><td>${date(yr)}</td>${lines
          .map((s) => {
            const r = s.values.get(yr);
            return `<td>${!r ? missing(yr) : r.parts ? `${fmt(r.value)}<small class="tp-parts">${r.parts.map((p) => ext(p.url, p.label)).join("")}</small>` : ext(r.source_url, fmt(r.value))}</td>`;
          })
          .join("")}</tr>`,
    )
    .join("")}</tbody></table></div></details>`;
  const box = host.querySelector(".timeplot"),
    read = host.querySelector(".readout");
  if (span) {
    box.setAttribute("aria-label", "查看各調查期數值，統計受訪前一年");
    host.querySelector("th").textContent = "調查期";
    read.insertAdjacentHTML("beforebegin", `<small>${periodHint}</small>`);
  }
  let active = end,
    plot;
  function show(yr) {
    active = Math.max(start, Math.min(end, yr));
    read.innerHTML =
      `<strong>${date(active)}</strong>` +
      lines
        .map((s, i) => {
          const p = s.values.get(active);
          return `<span>${esc(s.name)}　<b>${p ? fmt(p.value) + unit : missing(active)}</b></span>`;
        })
        .join("");
    box.setAttribute("aria-valuenow", active);
    box.setAttribute("aria-valuetext", read.innerText);
    box.querySelector(".cursor").setAttribute("transform", "translate(" + plot.x(active) + " 0)");
  }
  function paint() {
    plot = render(box.clientWidth);
    box.innerHTML = plot.svg;
    show(active);
  }
  paint();
  const resize = new ResizeObserver(() => {
    if (box.clientWidth && box.clientWidth !== plot.width) paint();
  });
  resize.observe(box);
  box.onpointermove = box.onpointerdown = (e) =>
    show(
      Math.round(start + (e.clientX - box.getBoundingClientRect().left - plot.x(start)) / plot.pitch),
    );
  box.onkeydown = (e) => {
    const yr = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: start, End: end }[e.key];
    if (yr !== undefined) {
      e.preventDefault();
      show(yr);
    }
  };
  function download() {
    const image = new Image(),
      graphic = render(740, true);
    image.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1600;
      c.height = 1020;
      const ctx = c.getContext("2d");
      ctx.scale(2, 2);
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, 800, 510);
      ctx.fillStyle = ink;
      ctx.font = "bold 21px sans-serif";
      ctx.fillText(title + "（" + unit + "）", 30, 40, 740);
      lines.forEach((s, i) => {
        ctx.fillStyle = colors[i];
        ctx.font = "bold 16px sans-serif";
        ctx.fillText((i ? "┄ " : "━ ") + s.name, 30 + i * 370, 76, 350);
      });
      ctx.drawImage(image, 30, 88);
      ctx.fillStyle = ink;
      ctx.font = "14px sans-serif";
      ctx.fillText("文化治理觀察站　" + credit + (gap.length ? "　" + gapNote : ""), 30, 440, 740);
      ctx.font = "13px sans-serif";
      const caption = (span ? periodHint : "") + note;
      ctx.fillText(caption.slice(0, 55), 30, 468, 740);
      ctx.fillText(caption.slice(55), 30, 489, 740);
      c.toBlob((blob) => save(blob, title + "-" + legend + ".png"));
    };
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(graphic.svg);
  }
  actions(host.querySelector(".actions"), () => ({
    title: title + "-" + legend,
    download,
    raw: [
      ["圖表", span ? "調查期" : "年度", "項目", "數值", "單位", "說明", "來源"],
      ...labels.flatMap((y) =>
        lines.map((s) => {
          const r = s.values.get(y);
          return [
            title,
            date(y),
            s.name,
            r?.value ?? "",
            unit,
            r ? r.note || note : missing(y),
            r?.parts ? r.parts.map((p) => `${p.label} 億元：${p.url}`).join("；") : r?.source_url || "",
          ];
        }),
      ),
    ],
  }));
}

export function histories(host, controls, title, unit, groups, note, credit, preferred, onSelect) {
  const keys = Object.keys(groups);
  for (const points of Object.values(groups)) points.sort((a, b) => a.year - b.year);
  const primary = select("field", "主要項目", keys, keys.includes(preferred) ? preferred : keys[0]);
  const second = select("against", "比較項目", ["加入比較", ...keys.filter((k) => k !== primary.value)]);
  const refresh = () => {
    const list = [primary.value, ...(second.selectedIndex ? [second.value] : [])];
    const caveats = {
      閱讀書籍: "各期紙本、電子及有聲書範圍有變。",
      文化藝術機構與設施: "以 100% 減去「都沒有」，2015/16 涵蓋範圍較小。",
      參觀博物館: "2017/18 起增加產業博物館。",
    };
    const extra = list.map((k) => caveats[k] || "").join("");
    const supplement = list.some((k) => groups[k].some((r) => r.source_url.includes("sqno=48#")));
    let context = note;
    if (supplement && unit === "%") context = "補充資料採文化部《2023/2024 文化參與概況》表 1（暫時性資料）。";
    if (list.includes("繪畫書法類"))
      context += "2023/24 年繪畫書法類採概況表 30.0%，年度明細表 E-1-13 為 25.9%。";
    onSelect?.(primary.value, groups[primary.value].at(-1));
    timeline(
      host,
      title,
      unit,
      list.map((name) => ({ name, points: groups[name] })),
      context + extra,
      credit,
    );
  };
  if (keys.length > 1) {
    controls.append(primary, second);
    primary.onchange = () => {
      const prev = second.value;
      second.replaceChildren(
        ...["加入比較", ...keys.filter((k) => k !== primary.value)].map((k) => new Option(k, k)),
      );
      if (prev !== primary.value) second.value = prev;
      second.onchange();
    };
    second.onchange = () => {
      remember({ field: primary.value, against: second.selectedIndex ? second.value : null });
      refresh();
    };
  }
  refresh();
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
        "2014–2015 期至 2024–2025 期，共 10 期。文化部未公布 2022–2023 期資料。",
        "15 歲以上民眾，最新一期有效樣本 7,042 人",
        "電話訪問，依人口結構加權。每位受訪者回顧訪問日前一年，起訖月份隨訪問日期而異。各類活動可複選。",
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
    ? ["歷年參與率", "年齡層比較"]
    : coins
      ? ["消費類別占比", "領取率", "已領取", "符合資格", "使用金額", "年齡別使用金額"]
      : ["接觸與參與率", "閱聽者付費率", "付費閱聽族群"];
  const metric = select("type", "統計指標", metrics);
  const alias = { 各領域歷年接觸率: "接觸與參與率", 各領域歷年付費率: "閱聽者付費率" }[params().get("type")];
  if (metrics.includes(alias)) metric.value = alias;
  function update() {
    controls.replaceChildren(metric);
    let rows,
      unit = "%",
      title,
      caption,
      highlight,
      note,
      credit;
    function dimension(k, label, options, initial) {
      const el = select(k, label, options, options.includes(initial) ? initial : options[0]);
      controls.append(el);
      el.onchange = () => {
        remember({ [k]: el.value });
        update();
      };
      return el.value;
    }
    const m = metric.value;
    const groups = {};
    const add = (name, row, yr, span = false) =>
      (groups[name] ??= []).push({ ...row, year: Number(yr), span });
    if (coins) {
      credit = "文化部｜文化禮金重點使用報告";
      host.querySelector(".guide").innerHTML =
        "政策說明　" + db.coin_guides.map((r) => ext(r.url, r.year)).join("　");
      if (m === "年齡別使用金額") {
        rows = all.filter((r) => r.metric === m);
        title = rows[0].period + " · " + m;
        unit = rows[0].unit;
        note = "各年齡層消費總額，未除以該年齡人口。";
      } else {
        const wanted = params().get("period")?.split(" ")[1];
        const scopes = ["年度", "第3季", "第2季", "第1季"];
        const scope = dimension(
          "scope",
          "比較期間",
          scopes,
          scopes.includes(wanted) ? wanted : m === "消費類別占比" ? "第3季" : "年度",
        );
        title = m + " · " + (scope === "年度" ? "全年" : "截至" + scope + "累計");
        const category = m === "消費類別占比";
        for (const r of all
          .filter((r) => r.period.endsWith(scope) && (category ? r.metric === m : r.label === m))
          .reverse()) {
          unit = r.unit;
          add(r.label, r, r.period.slice(0, 4));
        }
        note = category
          ? "各類占比依原報告列示，四捨五入後合計可能略有差異。"
          : m === "領取率"
            ? "領取人數除以符合資格人數。"
            : "各年適用年齡與補助額度不同。";
        if (scope === "第2季") note += "2025 年第 2 季概況表截止日與期別不一致。";
        if (category && ["第2季", "第3季"].includes(scope))
          note += "2025 年與次年比較表部分數字不同，採當期原表。";
      }
      const last = rows?.[0].period ?? Object.values(groups)[0].at(-1).period;
      const total = all.find((r) => r.label === "使用金額" && r.period === last);
      highlight = num(total.value / 100000) + " 億元";
      caption = last + " 累計使用金額（約）";
    } else if (part) {
      host.querySelector(".guide").innerHTML = ext(
        "https://stat.moc.gov.tw/ImportantPointer_LatestDownload.aspx?sqno=48#page=2",
        "2023/2024 文化參與概況 · 表 1",
      );
      const age = m === "年齡層比較";
      const activity = age
        ? dimension(
            "activity",
            "活動類型",
            unique(all.filter((r) => r.group !== "全體").map((r) => r.metric)),
            params().get("field"),
          )
        : null;
      for (const r of all) {
        if (age ? r.metric === activity && r.group !== "全體" : r.group === "全體")
          add(age ? r.group : r.metric, r, r.year, true);
      }
      title = age ? activity + " · 年齡別參與率" : "歷年文化參與率";
      note = "百分比以各組受訪者為分母。最新一期視覺藝術、節慶和博物館採明細表。";
      credit = "文化部｜文化統計調查表";
    } else if (m === "付費閱聽族群") {
      rows = all.filter((r) => r.metric === m);
      title = "2025 · " + m;
      highlight = all.find((r) => r.metric === "接觸廣度").value + " 種";
      caption = "2025 年平均每人接觸的作品形式";
      note = "依 13 個領域的付費閱聽行為分群，四組合計為 100%。";
      credit = "文策院｜2025 年報告第 13 頁";
    } else {
      const paid = m.includes("付費");
      for (const r of all.filter((r) => r.metric === m)) add(r.label, r, r.period);
      title = m;
      note =
        (paid
          ? "以該領域使用者為分母，Podcast 付費自 2023 年列計。"
          : "以全體受訪者為分母，原創角色指熟悉比例。") + "表演藝術自 2021 年調查，未列數據不補零。";
      credit = "文策院｜2024 年報告第 7 頁";
    }
    function headline(value, label) {
      host.querySelector(".highlight").textContent = value;
      host.querySelector(".metric-caption").textContent = label;
    }
    if (highlight) headline(highlight, caption);
    if (rows) graph(viz, title, rows, unit, note, credit);
    else
      histories(
        viz,
        controls,
        title,
        unit,
        groups,
        note,
        credit,
        coins ? "書店及出版業" : null,
        (name, r) => {
          if (!coins)
            headline(
              num(r.value) + unit,
              (part ? r.year + "–" + (r.year + 1) + " 期" : r.year) + " · " + name + " · " + title,
            );
        },
      );
  }

  metric.onchange = () => {
    remember({ type: metric.value, period: null, field: null, scope: null, against: null, activity: null });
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
  host.innerHTML = `<a class="back" href="#local">← 地方文化政策</a><h1>縣市文化資源比較</h1><a href="#resources">查看歷年趨勢 →</a>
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
        central: "文化統計 財政 補助 參與 消費 就業",
        policy: "文化政策 八項業務 施政計畫 文化發展基金",
        publishing: "出版與閱讀 漫畫 文學 書店 數位出版",
        "publishing-text": "出版與閱讀 說法怎麼變 施政計畫",
        "publishing-budget": "出版與閱讀 預算怎麼變",
        "publishing-money": "出版與閱讀 錢給了誰 補助名單",
        arts: "表演與視覺藝術 戲劇 舞蹈 音樂 美術 演藝團隊",
        "arts-text": "表演與視覺藝術 說法怎麼變 施政計畫",
        "arts-budget": "表演與視覺藝術 預算怎麼變 場館",
        "arts-money": "表演與視覺藝術 錢給了誰 補助名單",
        laws: "文化法律與辦法 法規 文化基本法 文化資產保存法 施行細則",
        "publishing-laws": "出版與閱讀 相關法規與要點 補助要點 作業規範",
        "arts-laws": "表演與視覺藝術 相關法規與要點 補助要點 作業規範",
        "language-laws": "國家語言 相關法規與要點 補助要點 作業規範",
        "community-laws": "社區與博物館 相關法規與要點 補助要點 作業規範",
        "heritage-laws": "文化資產 相關法規與要點 補助要點 作業規範",
        "creative-industry-laws": "文化創意產業 相關法規與要點 補助要點 作業規範",
        "media-laws": "影視音與公共媒體 相關法規與要點 補助要點 作業規範",
        "exchange-laws": "文化交流 相關法規與要點 補助要點 作業規範",
        heritage: "文化資產業務 文化資產局 古蹟 歷史建築 考古遺址 古物 傳統藝術 民俗 修復",
        "heritage-text": "文化資產 說法怎麼變 施政計畫",
        "heritage-budget": "文化資產 預算怎麼變 前瞻 再造歷史現場",
        "heritage-money": "文化資產 錢給了誰 補助名單",
        local: "地方文化政策與縣市地圖",
        "central-0": "中央文化預決算 年度趨勢",
        "central-2": "中央補助與地方配合款",
        "local-1": "地方文化財政 預算決算",
        "local-3": "文化場館",
        "local-4": "藝文活動",
        "local-5": "文化資產",
        institutions: "文化部與所屬機構預算 行政法人 基金會 預算書",
        subsidy: "中央補助 歷年補助 社區營造 地方文化館 地方配合款",
        grants: "文化部捐補助款對象分析 縣市政府 行政法人 財團法人 補助對象 公視 國藝會 文策院 表演藝術中心 中央社 央廣 特別預算 前瞻",
        fund: "文化發展基金 公共藝術 購藏 財源 用途",
        whitepaper: "2018 文化政策白皮書 落實情形 追蹤",
        household: "家庭文化支出 文化消費 休閒 教育 書報雜誌 旅遊",
        employment: "文化就業 就業人數 出版 表演 設計 影視 產業",
        creative: "文創產業統計 營業額 家數 內銷 外銷 GDP",
        plans: "施政計畫的變化 議題 預算 文化部",
        forums: "三屆全國文化會議 議題比較 意見",
        resources: "縣市文化資源歷年比較 人均 場地 活動",
        tracking: "全國文化會議政策追蹤 提問 建議 政府回應 辦理情形",
        frequency: "文化參與頻率 電影 閱讀 戲劇 博物館",
        downloads: "資料下載中心 CSV 圖表 來源 統計方法",
        compare: "縣市比較 人均文化預算 每十萬人展演場所",
        "reports-1": "文化幣使用報告",
        "reports-2": "文化內容消費趨勢調查",
        "reports-3": "文創產業年報",
        "reports-4": "民眾文化參與及消費調查",
        journal: "CPME 學術研究",
        election: "大選政見追蹤",
        meetings: "全國文化會議 文化政策白皮書",
        conference: "全國文化會議 實錄 手冊 文件",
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
      add("網站", "網站架構圖", "about.html#sitemap", "網站導覽");
      for (const r of db.participation_reports) add("報告", r.title, r.report_url, r.year, "文化參與調查");
      for (const r of reports) add("報告", r.title, r.report_url || r.source_url, r.series, r.edition, r.attachment_note);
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
