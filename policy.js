import { esc, ext } from "./explore.js?v=20261226-2";

// 文化政策：總覽 → 業務首頁 → 說法／預算／錢給了誰 → 單一計畫。各業務的文字與計畫寫在 TOPICS
const files = ["data/topics_2025.json?v=20261230-3", "data/policy_budget.json?v=20261230-3", "data/central_plan.json?v=20261224-4"];
const TABS = { text: "說法怎麼變", budget: "預算怎麼變", money: "錢給了誰" };
const TOPICS = {
  publishing: {
    title: "出版與閱讀",
    short: "出版",
    intro: "這一塊談的是書：作者怎麼寫、出版社怎麼出、書店怎麼賣，讀者又怎麼讀到。範圍包括文學、漫畫、繪本、數位出版和實體書店，由文化部的人文及出版司負責。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是支持創作，獎勵文學、漫畫、繪本和圖文書。第二是用金鼎獎、金漫獎等獎項肯定作品，再透過版權行銷和外譯推向國際。第三是扶植實體書店、推動數位出版，並舉辦書展和閱讀活動，讓更多人買書、看書。",
    plansNote: "這些工作在預算書裡編成四個計畫。",
    // 各計畫做什麼，依 2025 年預算書的項目
    plans: {
      文學發展及閱讀推廣: "補助文學活動、文學獎和文學營，支持作家駐村與文學交流。",
      出版事業之輔導: "支持數位出版、有聲書、翻譯出版和參加書展，也辦理金鼎獎、金漫獎。",
      出版產業振興方案: "獎勵漫畫、繪本和青年創作，營運漫畫基地，協助作者和作品到國內外行銷。",
      保護出版文化內容原創力: "2024 年新增。支持中長篇漫畫、創新書市、獨立書店，以及電子書借閱。",
    },
    whole: "四個計畫",
    receivers: "創作者、出版社、書店和民間團體",
    textNote: "",
    budgetNote: "2024 年多了一個新計畫，2026 年則是原有的兩個計畫大幅增加。2026 年起，給縣市政府的補助改列在「一般性補助款」，已經加回來。",
    names: "「文學發展及閱讀推廣」2016 年叫「文學發展業務」。2016 年合計另含「圖文出版發展計畫」5,500 萬元。「保護出版文化內容原創力」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的人文及出版部分，本站當成同一項。國家漫畫博物館、國家動漫史料典藏、國家語言和中央通訊社不算在這裡。",
    noRule: { 出版產業振興方案: "漫畫基地營運直接捐給文化內容策進院，沒有對應的補助要點。" },
    stats: ["read", "house", "bookRevenue"],
    statsNote: "全國的閱讀情形和出版產業：",
  },
  arts: {
    title: "表演與視覺藝術",
    short: "藝術",
    intro: "這一塊談的是舞臺和展場上的藝術：戲劇、舞蹈、音樂、戲曲、美術和科技藝術。作品要被看見，需要創作的人、演出的團隊、展覽和場地，也需要觀眾。文化部由藝術發展司負責。",
    doing: "依 2026 年的施政計畫，主要有四個方向。第一是養團隊，扶植中小型演藝團隊，培育人才，開發觀眾。第二是帶視覺藝術家參加國內外的藝術博覽會。第三是扶植青年藝術家，幫他們和畫廊媒合，讓作品進入市場。第四是重建臺灣藝術史，整理美術、音樂、戲曲等領域的歷史，支持各地美術館和民間研究。",
    plansNote: "這些工作在預算書裡主要編成八個計畫。",
    plans: {
      表演藝術之輔導與推動: "補助演藝團隊創作、演出和推廣，媒合團隊進駐演藝場所，也補助縣市扶植在地團隊。",
      對財團法人國家文化藝術基金會捐助: "捐給國藝會，主要用來補助演藝團隊和視覺藝術組織的營運。",
      視覺藝術之輔導與推動: "補助視覺藝術的展覽、活動和研究，支持藝術村和藝術銀行。",
      視覺藝術能量提升暨品牌開展計畫: "2024 年新增。支持大型策展，並協助中壯世代藝術家辦展覽、開拓國際市場。",
      展演藝術之推廣與應用: "扶植青年藝術家，補助視覺藝術團體辦理或參加國際藝術展會。",
      "重建臺灣藝術史2.0計畫": "支持地方美術館，補助藝術史的調查和研究。",
      藝文場館科藝創新計畫: "補助科技藝術團隊跨領域創作，也補助場館辦理科技藝術展演。",
      表演暨視覺藝術政策之研議與推動: "推動文化體驗教育，讓學生接觸藝術，也提供藝文團體和人士急難補助。",
    },
    whole: "支持創作和展演的計畫",
    receivers: "藝文團體、藝術家、畫廊和縣市政府",
    homeVenue: (group) => `國家表演藝術中心、國立中正紀念堂和國立國父紀念館的營運費，2026 年共編 ${money(group("venue")(2026))}，比上面的計畫加起來還多。`,
    venues: {
      title: "場館的錢",
      text: "國家級場館每年都要營運費，蓋新場館的錢則看工程進度增減。兩張圖用同一個刻度，和上面的圖不同。",
      run: ["營運費", "國家表演藝術中心、國立中正紀念堂和國立國父紀念館"],
      build: ["興建與升級", "衛武營國家藝術文化中心、攝影文化中心、桃園市立美術館和縣市藝文場館"],
    },
    // 施政計畫裡談藝術的條目：[標題（照錄或節錄原文）, {年度: 條目編號}]，第一個編號是標題出處
    eras: [
      ["健全藝術產業，扶植青年藝術發展", { 2027: ["三（三）", "三（二）"] }],
      ["健全藝術產業，提升藝術能量", { 2026: ["三（三）", "三（四）", "三（二）"] }],
      ["健全藝術發展", { 2025: ["三（三）", "二（一）"] }],
      ["健全文化藝術發展", { 2024: ["三（二）", "一（一）"] }],
      ["建構文化創新生態系支持系統", { 2023: ["一（一）"], 2022: ["一（一）"], 2021: ["一（一）"] }],
      ["重建臺灣藝術史", { 2020: ["一（六）", "一（三）"], 2019: ["一（六）", "一（三）"] }],
      ["透過文化科技施政計畫，整建藝術史數位平臺", { 2018: ["一（六）", "一（三）", "一（五）"], 2017: ["一（六）", "一（三）", "一（五）"] }],
      ["設置藝術銀行", { 2016: ["二（三）", "三（三）", "一（十一）"], 2015: ["三（三）", "一（五）", "二（十一）"] }],
      ["以藝術村為臺灣參與國際藝文活動之交流平臺", { 2014: ["二（十一）", "二（十）"], 2013: ["二（十一）", "二（十）"] }],
      ["辦理演藝團隊分級獎助", { 2012: ["一（三）", "一（二）"] }],
    ],
    textNote: "談藝術的條目每年不只一條，這裡挑最直接的一條當標題，由本站選取，太長的只節錄一段。條目裡有些內容也談到其他領域。",
    budgetNote: "包含國家文化藝術基金會的捐助，不包含國家級場館的營運費和蓋場館的錢，這兩種另外列在下面。2026 年起，給縣市政府整修藝文場館的補助改列在「一般性補助款」，已經加回來。",
    names: "「藝文場館科藝創新計畫」2016 到 2018 年叫「臺灣科技融藝創新計畫」，2019 到 2022 年叫「科技藝術共生計畫」，2027 年改叫「科技藝術跨域鏈結推動計畫」。「視覺藝術能量提升暨品牌開展計畫」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的藝術發展部分。本站把它們當成同一項。國家文化藝術基金會的捐助 2018 年起才列在藝術業務，所以 2016、2017 年的合計沒有這一筆。合計另含藝術產業媒合交易平台等金額較小的計畫。國立臺灣交響樂團、國立傳統藝術中心和臺南國家美術館籌備處不算在這裡。",
    noRule: {
      對財團法人國家文化藝術基金會捐助: "這筆錢直接捐給國家文化藝術基金會，沒有對應的補助要點。國藝會再依自己的規定補助團隊和藝術家。",
      視覺藝術之輔導與推動: "捐給臺灣美術基金會辦理藝術銀行的 4,977 萬元，沒有對應的補助要點。",
    },
// 名單裡找不到的場館經費：[預算項目, 2025 年預算書列的付款方式]
    unlisted: [
      ["國家表演藝術中心", "捐給行政法人"],
      ["國立國父紀念館", "撥進它的基金"],
      ["桃園市立美術館", "補助桃園市政府蓋館"],
      ["國立中正紀念堂管理處", "撥進它的基金"],
    ],
    // 編在「擴大藝文消費及振興藝文產業」科目、名單 8 個科目以外的補助：[內容, 筆數, 核定元, 公告日, 公告名稱]
    revive: [
      ["表演團隊到偏鄉巡演", 45, 52590000, "3 月 27 日", "振興振心－文化部表演藝術偏鄉巡演補助計畫"],
      ["視覺藝術展覽和藝術節", 16, 23100000, "8 月 18 日", "文化部視覺藝術振興計畫"],
    ],
    rowNote: { 對財團法人國家文化藝術基金會捐助: "國藝會再分給藝文團隊，點進去看分給了誰。" },
    stats: ["artsJoin", "artsJobs", "artsRevenue"],
    statsNote: "全國的藝術參與、就業和產業：",
  },
  community: {
    title: "社區與博物館",
    short: "社區與博物館",
    intro: "這一塊談的是生活周遭的文化：居民一起整理自己地方的故事，縣市經營博物館和地方文化館，年輕人回到家鄉做文化工作。文化部由文化資源司負責，很多工作是把錢交給縣市政府和在地團體來做。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是打造百大文化基地，和青年、民間團體、地方政府一起調查、保存和推廣地方文化。第二是協助縣市的博物館和地方文化館整建空間，更新展示和設備。第三是加強博物館的研究、典藏、展示和教育，鼓勵館和館合作，參與國際組織。",
    plansNote: "這些工作在預算書裡主要編成五個計畫。",
    plans: {
      社區營造及村落文化發展: "補助縣市推動社區營造，也支持青年村落行動、原住民村落和民間團體的在地計畫。",
      博物館及地方藝文場館深耕計畫: "補助縣市的博物館和地方文化館，改善空間、展示和營運。",
      博物館事業推展: "支持博物館的國際交流、人員培訓和研究，也補助臺灣博物館文教基金會。",
      支持臺灣文化內容再開發: "2024 年新增。把博物館的典藏轉成展覽和其他作品，讓更多人看到。",
      地方創生文化事業發展: "2025 年起單獨編列。支持用文化帶動地方發展的計畫，例如老戲院、工藝和街區。",
    },
    whole: "社區與縣市館舍的計畫",
    receivers: "縣市政府、民間團體、地方工作者和公司",
    // 只和 2025 年比：前幾年的縣市館舍經費取自另一份統計
    change: (total) => `從 2025 年的 <b>${money(total(2025))}</b>，減少到 2026 年的 <b>${money(total(2026))}</b>。2027 年預算案編了 <b>${money(total(2027))}</b>`,
    homeVenue: (group) => `國立歷史博物館的營運費，2026 年編 ${money(group("venue")(2026))}。興建國家級博物館和其他文化設施的錢更多，2026 年編 ${money(group("build")(2026))}，超過上面的計畫加起來。`,
    venues: {
      title: "國家級博物館的錢",
      text: "蓋一座國家級博物館要好幾年，每年編多少看工程進度。兩張圖用同一個刻度，和上面的圖不同。",
      run: ["營運費", "國立歷史博物館"],
      build: ["興建與規劃", "國家鐵道博物館、國家漫畫博物館、國家兒童未來館、文化部聯合典藏中心和文化設施規劃"],
    },
    eras: [
      ["打造百大文化基地", { 2027: ["五（一）", "五（二）", "五（三）", "四（一）"], 2026: ["五（一）", "五（二）", "四（一）"] }],
      ["推動文化活動走入社區、巷弄及偏鄉", { 2025: ["一（四）", "二（四）"] }],
      ["發展在地知識賦權青年協力參與，營造支持青年返鄉發展環境", { 2024: ["三（三）", "三（四）", "四（四）"] }],
      ["發展在地知識及賦權青年協力參與", { 2023: ["二（一）", "二（三）", "二（二）"], 2022: ["二（一）", "二（三）", "二（二）"] }],
      ["發展在地知識及建構國家文化記憶庫", { 2021: ["二（一）", "二（三）", "二（二）"] }],
      ["整合地方社群", { 2020: ["四（一）", "五（一）", "三（二）"], 2019: ["四（一）", "五（一）", "三（二）"], 2018: ["四（一）", "五（一）", "三（二）"], 2017: ["四（一）", "五（一）", "三（二）"] }],
      ["促進文化扎根", { 2016: ["六（一）", "六（二）", "七（二）"] }],
      ["培育在地文化人才", { 2015: ["一（一）", "八（一）", "九（三）"], 2014: ["一（一）", "一（二）"], 2013: ["一（一）", "一（二）"] }],
      ["推動社區營造，培養文化公民", { 2012: ["四（一）", "四（五）"] }],
    ],
    textNote: "每年談社區和博物館的條目不只一條，這裡挑最直接的一條當標題，由本站選取，太長的只節錄一段。條目裡有些內容也談到其他領域。",
    budgetNote: "2018 到 2024 年，縣市博物館和地方文化館的經費不在文化部單位預算的這個科目裡，這裡改用文化部的統計補上。2026 年起，給縣市政府的補助改列在「一般性補助款」，也已經加回來。",
    names: "「博物館及地方藝文場館深耕計畫」2016、2017 年叫「博物館及地方文化館推動與輔導」，當時包含博物館事業推展。2018 到 2024 年的數字取自<a href=\"https://stat.moc.gov.tw/StatisticsData.aspx?id=57\" target=\"_blank\" rel=\"noopener\">文化部文化統計</a>，這段期間的縣市館舍升級主要由前瞻基礎建設特別預算支應。「支持臺灣文化內容再開發」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的文化資源部分，「地方創生文化事業發展」2026 年改列「打造永續共好地方創生計畫」，本站當成同一項。2027 年單獨編列的臺灣博物館文教基金會捐助，併入博物館事業推展。前瞻預算裡的地方創生經費、文化資產局的地方創生經費，以及國立臺灣博物館、國立臺灣歷史博物館、國立臺灣史前文化博物館和國家人權博物館各自的預算，不算在這裡。",
    noRule: {
      博物館事業推展: "給臺灣博物館文教基金會和中華民國博物館學會的兩筆，共 2,606 萬元，沒有查到依哪個要點。",
      支持臺灣文化內容再開發: "預算書沒有寫依哪個要點補助。",
      地方創生文化事業發展: "只有 1 筆查得到要點。其他 25 筆沒有寫明依哪個要點。",
    },
    unlisted: [["國立歷史博物館", "撥進它的基金"]],
    stats: ["museumJoin", "localGrants"],
    statsNote: "參觀博物館的人，和縣市拿到的補助：",
  },
};
// 網址 → {id 業務, tab 分頁, plan 計畫}
const pages = {};
for (const [id, topic] of Object.entries(TOPICS)) {
  pages[id] = { id };
  for (const tab in TABS) pages[`${id}-${tab}`] = { id, tab };
  Object.keys(topic.plans).forEach((plan, i) => (pages[`${id}-plan-${i + 1}`] = { id, plan }));
}
export const isPolicyPage = (key) => Object.hasOwn(pages, key);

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
      budget: budget.records.policy_budget,
      regrants: budget.records.regrants,
      goals: plan.records.goals,
    }))
    .catch((error) => {
      pending = null;
      throw error;
    }));
const failed = (host) => (error) => {
  console.error(error);
  host.innerHTML = "<p>資料載入失敗，請重新整理或稍後再試。</p>";
};

// 文化部的分工：[業務, 主管單位, 管什麼]，依《文化部處務規程》與 2025 年預算科目
const LAW = "https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=";
const FIELDS = [
  ["出版與閱讀", "人文及出版司", "文學、漫畫、圖書出版和實體書店。支持作家和漫畫家創作，協助出版社、書店經營，也推廣閱讀。", "publishing"],
  ["國家語言", "人文及出版司", "臺灣各固有族群的語言和臺灣手語。《文化基本法》把它們定為國家語言，要求國家保存、復振，讓語言繼續使用下去。"],
  ["表演與視覺藝術", "藝術發展司", "戲劇、舞蹈、音樂、美術和公共藝術。支持藝文團體和藝術家創作、展演，也培育年輕藝術家。", "arts"],
  ["社區與博物館", "文化資源司", "博物館、地方文化館和社區營造。協助地方經營文化場館，讓居民參與整理和分享自己的地方文化。", "community"],
  ["文化創意產業", "文創發展司", "讓文化內容成為產品和產業，包括時尚、文化科技和產業投資，也包括鼓勵年輕人參與藝文活動的文化幣。"],
  ["影視音與公共媒體", "影視及流行音樂發展司", "電影、電視、廣播和流行音樂，以及公視、中央廣播電臺和中央通訊社。"],
  ["文化交流", "文化交流司", "國際和兩岸的文化往來，包括到海外展演、藝文人才交流與合作。"],
];

// 文化政策總覽
export function policyHub(host, documents) {
  host.innerHTML ||= `<div class="prose"><p>${ext(LAW + "H0170151", "《文化基本法》")}在 2019 年公布，寫明人民有創作、參與文化和選擇語言的權利，也要求政府寬列文化預算，並讓民眾參與政策。文化政策就是把這些原則變成實際的工作。</p>
    <p>全國性的文化事務由文化部統籌。文化部每年提出施政計畫、編列預算，再透過補助、捐助和自己辦理的活動執行。文化的範圍很廣，所以部內依領域分成不同的司，有的管出版，有的管藝術，有的管博物館和社區。下面就照這個分工介紹。</p></div>
    <section class="block"><h2>文化部管哪些事</h2><div class="biz">${FIELDS.map(([name, unit, text, key]) => {
      const tag = key ? "a" : "div";
      return `<${tag}${key ? ` href="#${key}"` : ""}><div><b>${name}${key ? ` ${more}` : "<i>建構中</i>"}</b><small>${unit}</small></div><p>${text}</p></${tag}>`;
    }).join("")}</div>
    <p class="scope">分工依${ext(LAW + "H0010029", "《文化部處務規程》")}整理。國家語言的經費編在人文推廣業務，本站另外列出。文化資產由文化資產局負責，還沒有整理進來。</p></section>
    <section class="block"><h2>整體的政策文件</h2><p>不屬於單一領域，談的是整個文化部的方向。</p><div class="biz">${documents
      .map(([[name, id], text]) => `<a href="#${id}"><b>${name} ${more}</b><p>${text}</p></a>`)
      .join("")}</div></section>`;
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
      return `<g><title>${r.year} 年${r.draft ? "預算案" : ""}：${r.value ? money(r.value) : "這個科目沒有單獨編列"}</title>${r.value ? `<rect x="${x}" y="${h - foot - height}" width="${bw}" height="${height}"${r.draft ? ` style="fill:url(#${id})"` : ""}/>` : ""}${
        r.value && show ? `<text x="${x + bw / 2}" y="${h - foot - height - 6}">${comma(r.value / 1e8, 2)}</text>` : ""
      }${year ? `<text class="year" x="${x + bw / 2}" y="${h - 5}">${r.year}</text>` : ""}</g>`;
    })
    .join("")}</svg>`;
}

export function policyPage(host, key, loadJson, db) {
  const { id, tab, plan } = pages[key],
    topic = TOPICS[id],
    name = plan || TABS[tab] || topic.title,
    trail = [["首頁", "home"], ["文化政策", "policy"]];
  if (key !== id) trail.push([topic.title, id]);
  if (plan) trail.push([TABS.money, `${id}-money`]);
  const tabs = tab
    ? `<nav class="tabs" aria-label="${topic.title}">${Object.entries(TABS).map(([t, label]) => `<a href="#${id}-${t}"${t === tab ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>`
    : "";
  host.innerHTML = `<div class="pol"><p class="crumb">${trail.map(([label, to]) => `<a href="#${to}">${label}</a><span>›</span>`).join("")}${name}</p><h1>${tab ? `${topic.title}：${name}` : name}</h1>${tabs}<div><p role="status">載入資料中…</p></div></div>`;
  const body = host.firstElementChild.lastElementChild;
  load(loadJson)
    .then((data) => {
      if (!body.isConnected) return;
      const view = plan ? planView : { text: textView, budget: budgetView, money: moneyView }[tab] || homeView;
      body.innerHTML = view(prepare(id, data, db), plan);
    })
    .catch(failed(body));
}

function prepare(id, data, db) {
  const info = TOPICS[id],
    names = Object.keys(info.plans),
    planKey = (name) => `${id}-plan-${names.indexOf(name) + 1}`,
    topic = data.topics.find((t) => t.key === id),
    budget = data.budget.filter((r) => r.topic === id),
    years = [...new Set(budget.map((r) => r.year))].sort(),
    draft = (year) => budget.find((r) => r.year === year).status === "預算案",
    amount = (year, item) => (budget.find((r) => r.year === year && r.item === item)?.thousand || 0) * 1e3,
    group = (kind) => (year) => sum(budget.filter((r) => r.year === year && r.group === kind), (r) => r.thousand * 1e3),
    series = (value) => years.map((year) => ({ year, value: value(year), draft: draft(year) })),
    items = topic.cards.flatMap((c) => c.items);
  const plans = names.map((name) => {
    const own = items.filter((i) => i.plan === name);
    return { name, items: own, amt: sum(own, (i) => i.list.amt), text: sum(own, (i) => i.list.text), batch: sum(own, (i) => i.list.batch) };
  }).sort((a, b) => b.amt - a.amt);
  const metric = (series, name, label) =>
    db.research_metrics.filter((r) => r.series === series && r.metric === name && r.label === label).sort((a, b) => a.period.localeCompare(b.period)).at(-1);
  const join = (name) => db.participation_metrics.filter((r) => r.metric === name && r.group === "全體").sort((a, b) => a.year - b.year).at(-1);
  const span = (r) => `${r.year}–${+r.year + 1}`,
    percent = (r) => `${(+r.value).toFixed(1)}%`,
    revenue = (label) => metric("文創產業", "營業額", label);
  const stats = {
    read: () => ["參與率調查", "reports-4", `過去一年讀過書的人 ${percent(join("閱讀書籍"))}（${span(join("閱讀書籍"))}）`],
    house: () => { const r = metric("家庭文化支出", "每戶支出", "書報雜誌文具"); return ["家庭文化支出", "household", `每戶買書報雜誌文具 ${comma(+r.value)} 元（${r.period}）`]; },
    bookRevenue: () => { const r = revenue("出版"); return ["文創產業統計", "creative", `出版產業營業額 ${comma(r.value / 1e5)} 億元（${r.period}）`]; },
    artsJoin: () => { const a = join("表演藝術類活動"), b = join("視覺藝術類活動"); return ["參與率調查", "reports-4", `表演藝術類活動參與率 ${percent(a)}，視覺藝術類 ${percent(b)}（${span(a)}）`]; },
    artsJobs: () => { const r = metric("文化就業", "就業人數", "創作及藝術表演"); return ["文化就業", "employment", `創作及藝術表演業就業 ${comma(+r.value)} ${r.unit}（${r.period}）`]; },
    artsRevenue: () => { const a = revenue("音樂及表演藝術"), b = revenue("視覺藝術"); return ["文創產業統計", "creative", `營業額：音樂及表演藝術 ${comma(a.value / 1e5)} 億元，視覺藝術 ${comma(b.value / 1e5)} 億元（${a.period}）`]; },
    museumJoin: () => { const r = join("參觀博物館"); return ["參與率調查", "reports-4", `過去一年參觀過博物館的人 ${percent(r)}（${span(r)}）`]; },
    localGrants: () => {
      const latest = (name) => db.regional_indicators.filter((r) => r.city === "全國" && r.metric === name).sort((a, b) => a.year - b.year).at(-1),
        a = latest("社區營造核定補助"), b = latest("博物館及地方文化館核定補助");
      return ["歷年補助", "subsidy", `${a.year} 年核定給縣市：社區營造 ${money(a.value * 1e3)}，博物館及地方文化館 ${money(b.value * 1e3)}`];
    },
    institutions: () => ["文化部與所屬機構預算", "institutions", "文化部每年編多少、分到哪些機關"],
    finance: () => ["中央文化財政", "central-0", "文化支出占政府總預算多少"],
    grants: () => ["補助對象", "grants", "文化部歷年補助了哪些人和單位"],
    subsidy: () => ["歷年補助", "subsidy", "社區營造與地方文化館歷年補助"],
    cities: () => ["各縣市比較", "central-2", "中央補助各縣市多少"],
  };
  const related = (lead, ...keys) =>
    `<aside class="rel"><h2>相關統計</h2><p>${lead}</p><ul>${keys.map((k) => stats[k]()).map(([name, to, text]) => `<li><a href="#${to}">${name} ${more}</a><span>${text}</span></li>`).join("")}</ul></aside>`;
  // 出版社、書店以外的業務，單位類別不寫「書店」
  const kind = (name) => (id === "publishing" ? name : name.replace("公司、書店與工作室", "公司與工作室"));
  return { id, info, names, planKey, topic, budget, goals: data.goals, regrants: data.regrants, years, amount, total: group("support"), group, series, items, plans, related, kind };
}
const turn = (before, after) => `<p class="next"><a href="#${before[0]}">← ${before[1]}</a>${after ? `<a href="#${after[0]}">${after[1]} →</a>` : ""}</p>`;

function homeView({ id, info, names, planKey, topic, total, group, plans, related }) {
  return `<div class="prose"><p>${info.intro}</p></div>
  <section class="block"><h2>政策在做什麼</h2><div class="prose"><p>${info.doing}</p></div></section>
  <section class="block"><h2>有哪些計畫</h2><p>${info.plansNote}</p><div class="biz">${names.map((name) => `<a href="#${planKey(name)}"><b>${name} ${more}</b><p>${info.plans[name]}</p></a>`).join("")}</div></section>
  <section class="block"><h2>錢怎麼分配</h2><div class="prose"><p>${info.whole}${info.change ? `，預算${info.change(total).replace(/<\/?b>/g, "")}` : `在 2026 年共編列 ${money(total(2026))}，是 2023 年的 ${(total(2026) / total(2023)).toFixed(1)} 倍`}。這些錢一部分由文化部自己辦活動，一部分補助${info.receivers}。</p>${
    info.homeVenue ? `<p>另外，${info.homeVenue(group)}</p>` : ""
  }<p>2025 年的補助名單共有 ${topic.n} 筆、${money(topic.total)}，其中「${plans[0].name}」最多，有 ${money(plans[0].amt)}。</p></div><p class="scope">${SCOPE}</p>
  <div class="major"><a href="#${id}-text"><b>${TABS.text}</b><span>2012 年以來，文化部在施政計畫裡怎麼談${info.short}。</span><i aria-hidden="true">→</i></a><a href="#${id}-budget"><b>${TABS.budget}</b><span>2016 年以來，每個計畫每年編了多少錢。</span><i aria-hidden="true">→</i></a><a href="#${id}-money"><b>${TABS.money}</b><span>2025 年的補助分到哪些計畫、哪些人和單位。</span><i aria-hidden="true">→</i></a></div></section>
  ${related(info.statsNote, ...info.stats)}`;
}

// 出版的施政計畫：標題相同的連續年份併成一段；2016 年以前的標題寫在主要目標，2012 年寫在工作項目
function publishingEras(goals) {
  const own = goals.filter((g) => g.topics.includes("出版與文學")),
    eras = [];
  for (const year of [...new Set(own.map((g) => +g.year))].sort((a, b) => b - a)) {
    const rows = own.filter((g) => +g.year === year),
      find = (level) => rows.find((g) => g.level === level)?.text,
      text = (year >= 2017 || year === 2012 ? find("工作項目") : find("主要目標").match(/^.*?扶植出版產業/)[0]).replace(/。$/, "");
    if (eras.at(-1)?.text !== text) eras.push({ text, years: [] });
    eras.at(-1).years.push({ year, rows });
  }
  return eras;
}

function textView({ id, info, goals, related }) {
  const eras = info.eras
    ? info.eras.map(([text, byYear]) => ({
        text,
        years: Object.entries(byYear).sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, rows: items.map((no) => goals.find((g) => g.year == year && g.item_no === no && g.level === "工作項目" && !g.text.startsWith("活化文化資產"))) })), // 2015 年有兩個一（五）
      }))
    : publishingEras(goals);
  const original = ({ year, rows }) =>
    `<details><summary>${year} 年原文${rows[0].is_draft && rows[0].is_draft !== "0" ? "（草案）" : ""}</summary>${rows.map((g) => `${info.eras && g.detail ? `<p><b>${esc(g.text)}</b></p>` : ""}<p>${esc(g.detail || g.text)}</p>`).join("")}<small>${ext(rows[0].source_url, "看文化部原檔")}</small></details>`;
  return `<p class="lead1">文化部每年的施政計畫，用什麼標題談${info.short}。</p><p class="scope">標題照錄原文，點開看當年寫了什麼。分段由本站整理。${info.textNote}</p>
  <div class="eras">${eras.map(({ text, years }) => `<section class="era"><b>${years.length > 1 ? `${years.at(-1).year}–${years[0].year}` : years[0].year}</b><div><h2>${esc(text)}</h2>${years.map(original).join("")}</div></section>`).join("")}</div>
  ${related("政策之外，實際的數字在這裡：", ...info.stats)}${turn([id, info.title], [`${id}-budget`, "下一頁：預算怎麼變"])}`;
}

function budgetView({ id, info, names, planKey, budget, years, amount, total, group, series, related }) {
  const max = Math.max(...names.flatMap((name) => years.map((year) => amount(year, name)))),
    items = [...new Set([...names, ...budget.map((r) => r.item)])],
    label = `2016 到 2027 年${info.short}預算`,
    since = (name) => years.find((year) => amount(year, name)),
    pair = (value, label) => `<div class="wide">${bars(series(value), { w: 1126, h: 300, max: Math.max(...years.map(value)), label, all: true })}</div><div class="narrow">${bars(series(value), { w: 360, h: 230, max: Math.max(...years.map(value)), label })}</div>`,
    small = (value, label) => bars(series(value), { w: 480, h: 190, max: Math.max(...years.map(group("venue")), ...years.map(group("build"))), label });
  const cells = (value) => years.map((year) => `<td>${value(year) ? comma(value(year) / 1e4) : "—"}</td>`).join("");
  return `<p class="lead1">${info.whole}，預算${info.change ? info.change(total) : `從 2023 年的 <b>${money(total(2023))}</b>，增加到 2026 年的 <b>${money(total(2026))}</b>`}。</p><p class="scope">${info.budgetNote}</p>
  <section class="block"><h2>${info.whole}合計</h2><p>單位：億元。預算是年度開始前安排的錢，包含補助，也包含文化部自己辦活動的費用。斜線是 2027 年預算案，還沒定案。</p>${pair(total, label)}</section>
  <section class="block"><h2>各計畫的增減</h2><p>每張圖用同一個刻度。點計畫名稱看它做什麼、給了誰。</p><div class="multi">${names.map((name) => `<div><h3><a href="#${planKey(name)}">${name} ${more}</a></h3><small>${amount(2023, name) ? `${money(amount(2023, name))}（2023）` : `${since(name)} 年起單獨編列`}，${money(amount(2026, name))}（2026）</small>${bars(series((year) => amount(year, name)), { w: 480, h: 170, max, label: name })}</div>`).join("")}</div></section>
  ${info.venues ? `<section class="block"><h2>${info.venues.title}</h2><p>${info.venues.text}</p><div class="multi">${[["venue", info.venues.run], ["build", info.venues.build]].map(([kind, [name, what]]) => `<div><h3>${name}</h3><small>${what}</small>${small(group(kind), `${info.short}：${name}`)}</div>`).join("")}</div></section>` : ""}
  <section class="block"><h2>數字與出處</h2><details><summary>看數字表與原始預算書（萬元）</summary><div class="tw" tabindex="0" role="region" aria-label="歷年預算數字表"><table><thead><tr><th scope="col">計畫</th>${years.map((year) => `<th scope="col"><a href="${esc(budget.find((r) => r.year === year).source_url)}" target="_blank" rel="noopener">${year}</a></th>`).join("")}</tr></thead><tbody>${[["support", "合計"], ["venue", "場館營運合計"], ["build", `${info.venues?.build[0]}合計`]]
    .map(([kind, name]) => {
      const own = items.filter((item) => budget.some((r) => r.item === item && r.group === kind));
      return own.length ? own.map((item) => `<tr><th scope="row">${esc(item)}</th>${cells((year) => amount(year, item))}</tr>`).join("") + `<tr class="sum"><th scope="row">${name}</th>${cells(group(kind))}</tr>` : "";
    })
    .join("")}</tbody></table></div><p class="scope">點年份開啟文化部單位預算書。「—」是當年這個科目沒有單獨編列。</p></details>
  <p class="scope">${info.names}</p></section>
  ${related(`這頁只談${info.short}；想看整個文化部：`, "institutions", "finance")}${turn([`${id}-text`, TABS.text], [`${id}-money`, "下一頁：錢給了誰"])}`;
}

const row = (name, line, amt, note = "", href = "") =>
  `<${href ? `a href="#${href}"` : "div"}><b>${esc(name)}${href ? ` ${more}` : ""}</b>${line}<span class="num">${money(amt)}</span>${note ? `<small>${note}</small>` : ""}</${href ? "a" : "div"}>`;

function moneyView({ id, info, names, planKey, amount, topic, items, plans, related, kind }) {
  const max = plans[0].amt,
    // 兩個計畫都編了的項目，以及給行政法人的專案，都不能歸到單一計畫
    shared = items.filter((i) => i.list.n && !names.includes(i.plan)),
    direct = sum(topic.orgs, (o) => o[2]),
    kinds = {};
  for (const [name, , amt] of [...items.flatMap((i) => i.list.kinds), ...topic.orgs.map((o) => ["公設財團法人與行政法人", 1, o[2]])]) kinds[name] = (kinds[name] || 0) + amt;
  const ranked = Object.entries(kinds).sort((a, b) => b[1] - a[1]);
  return `<p class="lead1">2025 年，文化部核定 <b>${money(topic.total)}</b>，共 ${topic.n} 筆。</p><p class="scope">${SCOPE}這是核定數，不能和預算相減。其他年度的名單還沒有對到計畫。</p>
  <section class="block"><h2>分到哪些計畫</h2><div class="key"><span><i class="is-text"></i>官方寫明</span><span><i class="is-batch"></i>本站推定</span><span><i class="is-none"></i>未能對應</span></div>
  <div class="list">${plans.map((p) => p.amt === 0 ? `<a href="#${planKey(p.name)}"><b>${p.name} ${more}</b><small>名單裡找不到寫明屬於這個計畫的補助。</small></a>` : row(p.name, bar([["is-text", p.text], ["is-batch", p.batch]], max), p.amt, info.rowNote?.[p.name], planKey(p.name))).join("")}${shared.map((i) => row(i.name, bar([["is-none", i.list.amt]], max), i.list.amt, `${i.list.n} 筆。有兩個計畫都編了這筆錢，名單沒寫用哪一個，未能對應到計畫。`)).join("")}${direct ? row("給行政法人的專案", bar([["is-none", direct]], max), direct, `${topic.orgs.length} 筆，給${[...new Set(topic.orgs.map((o) => esc(o[1])))].join("、")}，未能對應到計畫。`) : ""}${row("未能對應", bar([["is-none", topic.unmatched.amt]], max), topic.unmatched.amt, `${topic.unmatched.n} 筆，案名看不出屬於哪個計畫。`)}</div>
  <p class="scope">「官方寫明」是案名或文化部文件看得出屬於這個計畫；「本站推定」是本站依核准日期、金額或用途判斷。</p>
  <details><summary>看未能對應裡金額較大的</summary><ul class="lines">${topic.unmatched.big.map(([name, who, amt]) => `<li><span>${esc(name)}<small>${who === "個人" ? "個人，不列姓名" : esc(who)}</small></span><span class="num">${money(amt)}</span></li>`).join("")}</ul></details></section>
  ${info.unlisted ? `<section class="block"><h2>不在名單裡的場館經費</h2><p>這${info.unlisted.length > 1 ? "幾" : ""}筆是 2025 年的預算，名單裡找不到，也沒有算進上面的總額。原因可能是付款方式和一般補助不同。</p><ul class="lines">${info.unlisted.map(([name, how]) => `<li><span>${name}<small>${how}</small></span><span class="num">${money(amount(2025, name))}</span></li>`).join("")}</ul></section>` : ""}
  ${info.revive ? `<section class="block"><h2>另一筆振興經費</h2><p>文化部另外用振興藝文產業的經費補助藝術團隊和展覽。本站核對到 2025 年核定的 ${sum(info.revive, (r) => r[1])} 筆，共 ${money(sum(info.revive, (r) => r[2]))}。這筆錢編在「擴大藝文消費及振興藝文產業」，不在名單的 8 個科目裡，所以沒有算進上面的總額。</p><ul class="lines">${info.revive.map(([name, n, amt]) => `<li><span>${name}<small>${n} 筆</small></span><span class="num">${money(amt)}</span></li>`).join("")}</ul><p class="scope">依文化部 2025 年公告的名單：${info.revive.map(([, , , date, title]) => `${date}「${title}」`).join("、")}，已和文化部 2025 年補助報表核對。同一科目還有其他補助，本站尚未整理。</p></section>` : ""}
  <section class="block"><h2>給了哪些人和單位</h2><p>個人不列姓名。不含上面「未能對應」的 ${topic.unmatched.n} 筆。</p><div class="list">${ranked.map(([name, amt]) => row(kind(name), bar([["is-text", amt]], ranked[0][1]), amt)).join("")}</div></section>
  ${related(`這頁只談${info.short}；想看文化部全部的補助：`, "grants", "subsidy", "cities")}${turn([`${id}-budget`, TABS.budget], [planKey(plans[0].name), "看金額最高的計畫"])}`;
}

function planView({ id, info, regrants, plans, years, amount, series, related, kind: label }, name) {
  const plan = plans.find((p) => p.name === name),
    given = plan.items.filter((i) => i.list.n).sort((a, b) => b.list.amt - a.list.amt),
    missing = plan.items.filter((i) => !i.list.n),
    passed = regrants.filter((r) => r.item === name),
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
    <p>${list.n} 筆：${list.kinds.map(([kind, n, amt]) => `${kind === "個人" ? "個人（不列姓名）" : esc(label(kind))} ${n} 筆、${money(amt)}`).join("；")}。</p>
    <p>${list.batch ? `${list.text ? money(list.batch) : "全部"}由${tag(false)}屬於這一項。` : tag(true)}${list.top.length ? (list.orgs > list.top.length ? `${list.orgs} 個單位中，金額最高的 ${list.top.length} 個：` : "受補助單位：") : ""}</p>
    ${list.top.length ? `<ul class="lines">${list.top.map(([unit, amt]) => `<li><span>${esc(unit)}</span><span class="num">${money(amt)}</span></li>`).join("")}</ul>` : ""}${i.note ? `<p class="scope">${esc(i.note)}</p>` : ""}</details>`;
  };
  // 收款單位再分出去的錢，取代名單只有一筆總額的說明
  const lines = (rows) => `<ul class="lines">${rows.map(([unit, thousand]) => `<li><span>${esc(unit)}</span><span class="num">${money(thousand * 1e3)}</span></li>`).join("")}</ul>`;
  const onward = () =>
    `<p>名單上只有一筆，給國家文化藝術基金會。國藝會的決算寫明，這筆錢有四分之三用在三個專案，最多的是演藝團隊年度獎助：</p>${passed
      .map((r) => `<details class="who"><summary><b>${r.name}</b><b class="num">${money(r.thousand * 1e3)}</b></summary><p>${r.note}${ext(r.source_url, "看國藝會原檔")}</p>${r.groups.map((g) => (g.name ? `<p><b>${g.name}（${g.recipients.length} 團）</b></p>` : "") + lines(g.recipients)).join("")}</details>`)
      .join("")}<p class="scope">依國藝會 2027 年度預算書所附的 2025 年決算整理，六項金額只算文化部捐的錢。每一件補助給了誰，可以到${ext("https://www.ncafroc.org.tw/search_founding_list.html", "國藝會的補助名單資料庫")}查詢。跨年度的補助，資料庫和決算有時列在不同年。</p>`;
  return `<p class="lead1">${given.length ? `2025 年從這個計畫核定了 <b>${money(plan.amt)}</b>，${passed.length ? "全數捐給國藝會" : given.length > 1 ? `分成 ${given.length} 項` : `共 ${given[0].list.n} 筆`}` : "2025 年的補助名單裡，找不到寫明屬於這個計畫的補助"}。</p><p class="scope">${SCOPE}編列是預算、核定是名單，兩者不能相減。</p>
  <ol class="path">${step(1, "這個計畫做什麼", "2025 年預算書", `<ul class="lines">${plan.items.map((i) => `<li><span>${esc(i.name)}</span><span class="num">${i.budget === null ? "與其他項目合編" : `補助編列 ${money(i.budget * 1e3)}`}</span></li>`).join("")}</ul>`)}
  ${step(2, "歷年預算", "億元，含文化部自己辦的費用；2027 年是預算案", `<div class="mid">${bars(series((year) => amount(year, name)), { w: 480, h: 170, max: Math.max(...years.map((year) => amount(year, name))), label: name })}</div>`)}
  ${step(3, "依哪個規定申請", "補助要點", `<ul class="lines">${Object.entries(rules).map(([rule, official]) => `<li><span>${esc(rule)}</span>${tag(official)}</li>`).join("")}</ul>${info.noRule[name] ? `<p class="scope">${info.noRule[name]}</p>` : ""}`)}
  ${step(4, "給了誰、多少錢", passed.length ? "2025 年決算" : "2025 年補助名單", (passed.length ? onward() : given.map(who).join("")) + (missing.length ? `<p class="warn">預算書有編、但名單裡找不到，未能對應：${missing.map((i) => esc(i.name)).join("、")}。</p>` : ""))}</ol>
  ${related("想看文化部全部的補助和預算：", "grants", "institutions")}${turn([`${id}-money`, TABS.money])}`;
}
