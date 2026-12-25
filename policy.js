import { esc, ext } from "./explore.js?v=20261225-1";

// 文化政策：七項業務總覽 → 業務首頁 → 說法／預算／錢給了誰 → 單一計畫。目前只有「出版與閱讀」做完
const files = ["data/topics_2025.json", "data/policy_budget.json", "data/central_plan.json?v=20261224-4"];
const TITLE = "出版與閱讀",
  PLANS = ["文學發展及閱讀推廣", "出版事業之輔導", "出版產業振興方案", "保護出版文化內容原創力"],
  TABS = { "publishing-text": "說法怎麼變", "publishing-budget": "預算怎麼變", "publishing-money": "錢給了誰" },
  planKey = (name) => `publishing-plan-${PLANS.indexOf(name) + 1}`;
const pageTitles = {
  publishing: TITLE,
  ...Object.fromEntries(Object.entries(TABS).map(([key, name]) => [key, `${TITLE}：${name}`])),
  ...Object.fromEntries(PLANS.map((name) => [planKey(name), name])),
};
export const isPolicyPage = (key) => Object.hasOwn(pageTitles, key);

const SCOPE = "名單只算文化部本部 8 個補助科目，不含影視局、文化資產局與各館所。";
const comma = (v, d = 0) => v.toLocaleString("zh-TW", { minimumFractionDigits: d, maximumFractionDigits: d });
const money = (yuan) => (yuan >= 1e8 ? `${comma(yuan / 1e8, 2)} 億元` : `${comma(yuan / 1e4)} 萬元`);
const sum = (rows, value) => rows.reduce((total, row) => total + value(row), 0);
const more = '<span class="ar">→</span>';

// 小折線：points 為 [年度標示, 數值]，年度不連續就斷開
export function spark(points) {
  const w = 130,
    h = 40,
    years = points.map((p) => parseInt(p[0])),
    values = points.map((p) => p[1]),
    lo = Math.min(...values),
    span = Math.max(...values) - lo || 1,
    x = (year) => ((year - years[0]) / (years.at(-1) - years[0])) * (w - 8) + 4,
    y = (value) => h - 4 - ((value - lo) / span) * (h - 8);
  const path = years.map((year, i) => `${i && year - years[i - 1] === 1 ? "L" : "M"}${x(year).toFixed(1)} ${y(values[i]).toFixed(1)}`).join("");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${path}"/><circle cx="${x(years.at(-1))}" cy="${y(values.at(-1))}" r="3.5"/></svg>`;
}

let pending;
const load = (loadJson) =>
  (pending ??= Promise.all(files.map(loadJson))
    .then(([topics, budget, plan]) => ({
      topics: topics.records.topics,
      budget: budget.records.policy_budget.filter((r) => r.topic === "publishing"),
      goals: plan.records.goals.filter((g) => g.topics.includes("出版與文學")),
    }))
    .catch((error) => {
      pending = null;
      throw error;
    }));
const failed = (host) => (error) => {
  console.error(error);
  host.innerHTML = "<p>資料載入失敗，請重新整理或稍後再試。</p>";
};

// 總覽：放在中央入口的「文化政策」頁
export function policyHub(host, loadJson, documents) {
  if (host.querySelector(".biz")) return;
  host.innerHTML = '<p role="status">載入資料中…</p>';
  load(loadJson)
    .then(({ topics }) => {
      const max = Math.max(...topics.map((t) => t.total));
      host.innerHTML = `<section class="block"><h2>七項業務</h2><p>金額是 2025 年核定的補助與捐助，合計 ${money(sum(topics, (t) => t.total))}。${SCOPE}</p>
      <div class="biz">${topics
        .map((t) => {
          const org = t.layers.rule.org,
            ready = isPolicyPage(t.key),
            tag = ready ? "a" : "div";
          return `<${tag}${ready ? ` href="#${t.key}"` : ""}><b>${esc(t.title)}${ready ? ` ${more}` : "<i>建構中</i>"}</b><span>${t.cards
            .filter((c) => !c.title.startsWith("施政計畫沒有"))
            .slice(0, 3)
            .map((c) => esc(c.title.replace(/（.*）/, "")))
            .join("；")}</span>${bar([["is-text", t.total - org], ["is-batch", org]], max)}<span class="num">${money(t.total)}</span></${tag}>`;
        })
        .join("")}</div>
      <div class="key"><span><i class="is-text"></i>其他補助</span><span><i class="is-batch"></i>直接捐給行政法人與公設財團法人，如公視、文策院</span></div></section>
      <section class="block"><h2>跨業務的政策文件</h2><dl class="docs">${documents
        .map(([name, links]) => `<div><dt>${name}</dt><dd>${links.map(([text, id]) => `<a href="#${id}">${text}</a>`).join("")}</dd></div>`)
        .join("")}</dl></section>`;
    })
    .catch(failed(host));
}

const bar = (parts, max) =>
  `<span class="bar" aria-hidden="true">${parts.map(([kind, value]) => (value ? `<i class="${kind}" style="width:${(value / max) * 100}%"></i>` : "")).join("")}</span>`;

let charts = 0;
// 歷年長條：單位億元，預算案畫斜線；窄圖只標重點年份
function bars(rows, { w, h, max, label, all }) {
  const id = `draft-${++charts}`,
    step = w / rows.length,
    bw = step * 0.66,
    foot = all ? 26 : 20,
    head = all ? 26 : 18,
    named = [rows[0].year, 2023, 2026],
    text = rows.filter((r) => r.value).map((r) => `${r.year} 年 ${comma(r.value / 1e8, 2)}${r.draft ? "（預算案）" : ""}`).join("、");
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}，單位億元：${text}"><defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="paper" width="6" height="6"/><rect width="2" height="6"/></pattern></defs>
  <line x1="0" x2="${w}" y1="${h - foot}" y2="${h - foot}"/>${rows
    .map((r, i) => {
      const x = i * step + (step - bw) / 2,
        height = ((h - foot - head) * r.value) / max,
        show = all || named.includes(r.year),
        year = show || (r.draft && w > 450);
      return `<g><title>${r.year} 年${r.draft ? "預算案" : ""}：${r.value ? money(r.value) : "沒有這個計畫"}</title>${r.value ? `<rect x="${x}" y="${h - foot - height}" width="${bw}" height="${height}"${r.draft ? ` style="fill:url(#${id})"` : ""}/>` : ""}${
        r.value && show ? `<text x="${x + bw / 2}" y="${h - foot - height - 6}">${comma(r.value / 1e8, 2)}</text>` : ""
      }${year ? `<text class="year" x="${x + bw / 2}" y="${h - 5}">${r.year}</text>` : ""}</g>`;
    })
    .join("")}</svg>`;
}

export function policyPage(host, key, loadJson, db) {
  const title = pageTitles[key],
    plan = PLANS.includes(title) && title,
    trail = [["首頁", "home"], ["文化政策", "policy"]];
  if (key !== "publishing") trail.push([TITLE, "publishing"]);
  if (plan) trail.push([TABS["publishing-money"], "publishing-money"]);
  const tabs = TABS[key]
    ? `<nav class="tabs" aria-label="${TITLE}">${Object.entries(TABS).map(([id, name]) => `<a href="#${id}"${id === key ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>`
    : "";
  host.innerHTML = `<div class="pol"><p class="crumb">${trail.map(([name, id]) => `<a href="#${id}">${name}</a><span>›</span>`).join("")}${TABS[key] || title}</p><h1>${title}</h1>${tabs}<div><p role="status">載入資料中…</p></div></div>`;
  const body = host.firstElementChild.lastElementChild;
  load(loadJson)
    .then((data) => {
      if (!body.isConnected) return;
      const view = plan ? planView : { publishing: homeView, "publishing-text": textView, "publishing-budget": budgetView, "publishing-money": moneyView }[key];
      body.innerHTML = view(prepare(data, db), plan);
    })
    .catch(failed(body));
}

function prepare({ topics, budget, goals }, db) {
  const topic = topics.find((t) => t.key === "publishing"),
    years = [...new Set(budget.map((r) => r.year))].sort(),
    draft = (year) => budget.find((r) => r.year === year).status === "預算案",
    amount = (year, item) => (budget.find((r) => r.year === year && r.item === item)?.thousand || 0) * 1e3,
    total = (year) => sum(budget.filter((r) => r.year === year), (r) => r.thousand * 1e3),
    series = (value) => years.map((year) => ({ year, value: value(year), draft: draft(year) })),
    items = topic.cards.flatMap((c) => c.items);
  const plans = PLANS.map((name) => {
    const own = items.filter((i) => i.plan === name);
    return { name, items: own, amt: sum(own, (i) => i.list.amt), text: sum(own, (i) => i.list.text), batch: sum(own, (i) => i.list.batch) };
  }).sort((a, b) => b.amt - a.amt);
  const metric = (series, name, label) =>
    db.research_metrics.filter((r) => r.series === series && r.metric === name && r.label === label).sort((a, b) => a.period.localeCompare(b.period)).at(-1);
  const read = db.participation_metrics.filter((r) => r.metric === "閱讀書籍" && r.group === "全體").sort((a, b) => a.year - b.year).at(-1),
    house = metric("家庭文化支出", "每戶支出", "書報雜誌文具"),
    revenue = metric("文創產業", "營業額", "出版");
  const stats = {
    read: ["參與率調查", "reports-4", `過去一年讀過書的人 ${(+read.value).toFixed(1)}%（${read.year}–${+read.year + 1}）`],
    house: ["家庭文化支出", "household", `每戶買書報雜誌文具 ${comma(+house.value)} 元（${house.period}）`],
    revenue: ["文創產業統計", "creative", `出版產業營業額 ${comma(revenue.value / 1e5)} 億元（${revenue.period}）`],
    institutions: ["文化部與所屬機構預算", "institutions", "文化部每年編多少、分到哪些機關"],
    finance: ["中央文化財政", "central-0", "文化支出占政府總預算多少"],
    grants: ["補助對象", "grants", "文化部歷年補助了哪些人和單位"],
    subsidy: ["歷年補助", "subsidy", "社區營造與地方文化館歷年補助"],
    cities: ["各縣市比較", "central-2", "中央補助各縣市多少"],
  };
  const related = (lead, ...keys) =>
    `<aside class="rel"><h2>相關統計</h2><p>${lead}</p><ul>${keys.map((k) => stats[k]).map(([name, id, text]) => `<li><a href="#${id}">${name} ${more}</a><span>${text}</span></li>`).join("")}</ul></aside>`;
  return { topic, budget, goals, years, amount, total, series, items, plans, related };
}
const turn = (before, after) => `<p class="next"><a href="#${before[0]}">← ${before[1]}</a>${after ? `<a href="#${after[0]}">${after[1]} →</a>` : ""}</p>`;

function homeView({ topic, total, series, plans, related }) {
  const step = (i, key, text, side) => `<section class="step"><span class="dot">${i}</span><div><h2><a href="#${key}">${TABS[key]} ${more}</a></h2><p>${text}</p></div><div>${side}</div></section>`;
  const say = (years, text) => `<small>${years} 年</small><p>${text}</p>`;
  return `<p class="lead1">漫畫、文學、書店和數位出版。這裡分三頁，依序看說法、預算和錢的去向。</p>
  ${step(1, "publishing-text", "施政計畫裡談出版的標題，2012 年以來換過好幾次。", say("2021–2023", "強化出版跨界應用") + say("2026–2027", "推動出版產業振興方案，保護文化內容原創力"))}
  ${step(2, "publishing-budget", `2023 年 ${money(total(2023))}，2026 年 ${money(total(2026))}，三年增加到 ${(total(2026) / total(2023)).toFixed(1)} 倍。`, bars(series(total), { w: 400, h: 130, max: total(2027), label: "歷年出版預算" }))}
  ${step(3, "publishing-money", `2025 年核定 ${money(topic.total)}，共 ${topic.n} 筆。${SCOPE}`, plans.slice(0, 3).map((p) => `<div class="mini"><span>${p.name}</span><b class="num">${money(p.amt)}</b>${bar([["is-text", p.amt]], plans[0].amt)}</div>`).join(""))}
  ${related("這三頁只談出版；想看全國的閱讀和出版產業：", "read", "house", "revenue")}`;
}

function textView({ goals, related }) {
  // 標題相同的連續年份併成一段；2016 年以前的標題寫在主要目標，2012 年寫在工作項目
  const heading = (year) => {
    const rows = goals.filter((g) => +g.year === year),
      find = (level) => rows.find((g) => g.level === level)?.text;
    return (year >= 2017 || year === 2012 ? find("工作項目") : find("主要目標").match(/^.*?扶植出版產業/)[0]).replace(/。$/, "");
  };
  const eras = [];
  for (const year of [...new Set(goals.map((g) => +g.year))].sort((a, b) => b - a)) {
    const text = heading(year);
    if (eras.at(-1)?.text === text) eras.at(-1).years.push(year);
    else eras.push({ text, years: [year] });
  }
  const original = (year) => {
    const rows = goals.filter((g) => +g.year === year);
    return `<details><summary>${year} 年原文${rows[0].is_draft && rows[0].is_draft !== "0" ? "（草案）" : ""}</summary>${rows.map((g) => `<p>${esc(g.detail || g.text)}</p>`).join("")}<small>${ext(rows[0].source_url, "看文化部原檔")}</small></details>`;
  };
  return `<p class="lead1">文化部每年的施政計畫，用什麼標題談出版。</p><p class="scope">標題照錄原文，點開看當年寫了什麼。分段由本站整理。</p>
  <div class="eras">${eras.map(({ text, years }) => `<section class="era"><b>${years.length > 1 ? `${years.at(-1)}–${years[0]}` : years[0]}</b><div><h2>${esc(text)}</h2>${years.map(original).join("")}</div></section>`).join("")}</div>
  ${related("政策談閱讀和出版產業，實際的數字在這裡：", "read", "house", "revenue")}${turn(["publishing", TITLE], ["publishing-budget", "下一頁：預算怎麼變"])}`;
}

function budgetView({ budget, years, amount, total, series, related }) {
  const max = Math.max(...PLANS.flatMap((name) => years.map((year) => amount(year, name)))),
    names = [...new Set([...PLANS, ...budget.map((r) => r.item)])],
    label = "2016 到 2027 年出版預算";
  return `<p class="lead1">出版的預算從 2023 年的 <b>${money(total(2023))}</b>，增加到 2026 年的 <b>${money(total(2026))}</b>。</p><p class="scope">2024 年多了一個新計畫，2026 年則是原有的兩個計畫大幅增加。</p>
  <section class="block"><h2>四個計畫合計</h2><p>單位：億元。預算是年度開始前安排的錢，包含補助，也包含文化部自己辦活動的費用。斜線是 2027 年預算案，還沒定案。</p>
  <div class="wide">${bars(series(total), { w: 1126, h: 300, max: total(2027), label, all: true })}</div><div class="narrow">${bars(series(total), { w: 360, h: 230, max: total(2027), label })}</div></section>
  <section class="block"><h2>各計畫的增減</h2><p>四張圖用同一個刻度。點計畫名稱看它做什麼、給了誰。</p><div class="multi">${PLANS.map((name) => `<div><h3><a href="#${planKey(name)}">${name} ${more}</a></h3><small>${amount(2023, name) ? `${money(amount(2023, name))}（2023）` : "2024 年新增"}，${money(amount(2026, name))}（2026）</small>${bars(series((year) => amount(year, name)), { w: 480, h: 170, max, label: name })}</div>`).join("")}</div>
  <details><summary>看數字表與原始預算書（萬元）</summary><div class="tw" tabindex="0" role="region" aria-label="歷年預算數字表"><table><thead><tr><th scope="col">計畫</th>${years.map((year) => `<th scope="col"><a href="${esc(budget.find((r) => r.year === year).source_url)}" target="_blank" rel="noopener">${year}</a></th>`).join("")}</tr></thead><tbody>${names.map((name) => `<tr><th scope="row">${esc(name)}</th>${years.map((year) => `<td>${amount(year, name) ? comma(amount(year, name) / 1e4) : "—"}</td>`).join("")}</tr>`).join("")}<tr><th scope="row">合計</th>${years.map((year) => `<td>${comma(total(year) / 1e4)}</td>`).join("")}</tr></tbody></table></div><p class="scope">點年份開啟文化部單位預算書。「—」是當年沒有這個計畫。</p></details>
  <p class="scope">「文學發展及閱讀推廣」2016 年叫「文學發展業務」。2016 年合計另含「圖文出版發展計畫」${money(amount(2016, "圖文出版發展計畫"))}。「保護出版文化內容原創力」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的人文及出版部分，本站當成同一項。國家漫畫博物館、國家動漫史料典藏、國家語言和中央通訊社不算在這裡。</p></section>
  ${related("這頁只談出版；想看整個文化部：", "institutions", "finance")}${turn(["publishing-text", TABS["publishing-text"]], ["publishing-money", "下一頁：錢給了誰"])}`;
}

const row = (name, line, amt, note = "", href = "") =>
  `<${href ? `a href="#${href}"` : "div"}><b>${esc(name)}${href ? ` ${more}` : ""}</b>${line}<span class="num">${money(amt)}</span>${note ? `<small>${note}</small>` : ""}</${href ? "a" : "div"}>`;

function moneyView({ topic, items, plans, related }) {
  const max = plans[0].amt,
    shop = items.find((i) => i.id === "shop"),
    kinds = {};
  for (const [name, , amt] of items.flatMap((i) => i.list.kinds)) kinds[name] = (kinds[name] || 0) + amt;
  const ranked = Object.entries(kinds).sort((a, b) => b[1] - a[1]);
  return `<p class="lead1">2025 年，文化部核定 <b>${money(topic.total)}</b>，共 ${topic.n} 筆。</p><p class="scope">${SCOPE}這是核定數，不能和預算相減。其他年度的名單還沒有對到計畫。</p>
  <section class="block"><h2>分到哪些計畫</h2><div class="key"><span><i class="is-text"></i>官方寫明</span><span><i class="is-batch"></i>本站推定</span><span><i class="is-none"></i>未能對應</span></div>
  <div class="list">${plans.map((p) => row(p.name, bar([["is-text", p.text], ["is-batch", p.batch]], max), p.amt, "", planKey(p.name))).join("")}${row(shop.name, bar([["is-none", shop.list.amt]], max), shop.list.amt, `${shop.list.n} 筆。有兩個計畫都編了這筆錢，名單沒寫用哪一個，未能對應到計畫。`)}${row("未能對應", bar([["is-none", topic.unmatched.amt]], max), topic.unmatched.amt, `${topic.unmatched.n} 筆，案名看不出屬於哪個計畫。`)}</div>
  <p class="scope">「官方寫明」是案名或文化部文件看得出屬於這個計畫；「本站推定」是本站依核准日期、金額或用途判斷。</p>
  <details><summary>看未能對應裡金額較大的</summary><ul class="lines">${topic.unmatched.big.map(([name, who, amt]) => `<li><span>${esc(name)}<small>${who === "個人" ? "個人，不列姓名" : esc(who)}</small></span><span class="num">${money(amt)}</span></li>`).join("")}</ul></details></section>
  <section class="block"><h2>給了哪些人和單位</h2><p>個人不列姓名。不含上面「未能對應」的 ${topic.unmatched.n} 筆。</p><div class="list">${ranked.map(([name, amt]) => row(name, bar([["is-text", amt]], ranked[0][1]), amt)).join("")}</div></section>
  ${related("這頁只談出版；想看文化部全部的補助：", "grants", "subsidy", "cities")}${turn(["publishing-budget", TABS["publishing-budget"]], [planKey(plans[0].name), "看金額最高的計畫"])}`;
}

function planView({ plans, years, amount, series, related }, name) {
  const plan = plans.find((p) => p.name === name),
    given = plan.items.filter((i) => i.list.n).sort((a, b) => b.list.amt - a.list.amt),
    missing = plan.items.filter((i) => !i.list.n),
    rules = {};
  for (const i of plan.items) {
    for (const [rule, , , source] of i.list.rules) if (rule) rules[rule] = source.endsWith("寫明");
    for (const rule of i.use.flatMap((u) => u.rule.split("、")).filter(Boolean)) if (!Object.keys(rules).some((r) => r.includes(rule))) rules[rule] = true;
  }
  const tag = (official) => `<span class="tag${official ? "" : " guess"}">${official ? "官方寫明" : "本站推定"}</span>`;
  const step = (i, head, note, html) => `<li><span class="dot">${i}</span><h2>${head}<small>${note}</small></h2>${html}</li>`;
  const who = (i, k) => {
    const { list } = i;
    return `<details class="who"${k ? "" : " open"}><summary><b>${esc(i.name)}</b><b class="num">核定 ${money(list.amt)}</b></summary>
    <p>${list.n} 筆：${list.kinds.map(([kind, n, amt]) => `${kind === "個人" ? "個人（不列姓名）" : esc(kind)} ${n} 筆、${money(amt)}`).join("；")}。</p>
    <p>${list.batch ? `${list.text ? money(list.batch) : "全部"}由${tag(false)}屬於這一項。` : tag(true)}${list.top.length ? (list.orgs > list.top.length ? `${list.orgs} 個單位中，金額最高的 ${list.top.length} 個：` : "受補助單位：") : ""}</p>
    ${list.top.length ? `<ul class="lines">${list.top.map(([unit, amt]) => `<li><span>${esc(unit)}</span><span class="num">${money(amt)}</span></li>`).join("")}</ul>` : ""}${i.note ? `<p class="scope">${esc(i.note)}</p>` : ""}</details>`;
  };
  return `<p class="lead1">2025 年從這個計畫核定了 <b>${money(plan.amt)}</b>，分成 ${given.length} 項。</p><p class="scope">${SCOPE}編列是預算、核定是名單，兩者不能相減。</p>
  <ol class="path">${step(1, "這個計畫做什麼", "2025 年預算書", `<ul class="lines">${plan.items.map((i) => `<li><span>${esc(i.name)}</span><span class="num">${i.budget === null ? "與其他項目合編" : `補助編列 ${money(i.budget * 1e3)}`}</span></li>`).join("")}</ul>`)}
  ${step(2, "歷年預算", "億元，含文化部自己辦的費用；2027 年是預算案", `<div class="mid">${bars(series((year) => amount(year, name)), { w: 480, h: 170, max: Math.max(...years.map((year) => amount(year, name))), label: name })}</div>`)}
  ${step(3, "依哪個規定申請", "補助要點", `<ul class="lines">${Object.entries(rules).map(([rule, official]) => `<li><span>${esc(rule)}</span>${tag(official)}</li>`).join("")}</ul>${plan.items.some((i) => i.id === "base") ? '<p class="scope">漫畫基地營運直接捐給文化內容策進院，沒有對應的補助要點。</p>' : ""}`)}
  ${step(4, "給了誰、多少錢", "2025 年補助名單", given.map(who).join("") + (missing.length ? `<p class="warn">預算書有編、但名單裡找不到，未能對應：${missing.map((i) => esc(i.name)).join("、")}。</p>` : ""))}</ol>
  ${related("想看文化部全部的補助和預算：", "grants", "institutions")}${turn(["publishing-money", TABS["publishing-money"]])}`;
}
