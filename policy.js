import { esc, ext } from "./explore.js?v=20270102-2";

// 文化政策：總覽 → 業務首頁 → 政策論述／歷年預算／經費分配 → 單一計畫。各業務的文字與計畫寫在 TOPICS
const files = ["data/topics_2025.json?v=20270102-4", "data/policy_budget.json?v=20270102-1", "data/central_plan.json?v=20261224-4"];
const TABS = { text: "政策論述演變", budget: "歷年預算變化", money: "經費分配與補助對象", laws: "相關法規與要點" };
const TOPICS = {
  publishing: {
    title: "出版與閱讀",
    short: "出版",
    intro: "這一塊談的是書：作者怎麼寫、出版社怎麼出、書店怎麼賣，讀者又怎麼讀到。範圍包括文學、漫畫、繪本、數位出版和實體書店，由文化部的人文及出版司負責。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是支持創作，獎勵文學、漫畫、繪本和圖文書。第二是用金鼎獎、金漫獎等獎項肯定作品，再透過版權行銷和外譯推向國際。第三是扶植實體書店、推動數位出版，並舉辦書展和閱讀活動，讓更多人買書、看書。",
    plansNote: "上述業務在預算書裡編成四個計畫。",
    // 各計畫做什麼，依 2025 年預算書的項目
    plans: {
      文學發展及閱讀推廣: "補助文學活動、文學獎和文學營，支持作家駐村與文學交流。",
      出版事業之輔導: "支持數位出版、有聲書、翻譯出版和參加書展，也辦理金鼎獎、金漫獎。",
      出版產業振興方案: "獎勵漫畫、繪本和青年創作，營運漫畫基地，協助作者和作品到國內外行銷。",
      保護出版文化內容原創力: "2024 年新增。支持中長篇漫畫、創新書市、獨立書店，以及電子書借閱。",
    },
    whole: "四個計畫",
    budgetName: "出版與閱讀的四個計畫",
    receivers: "創作者、出版社、書店和民間團體",
    textNote: "",
    budgetNote: "2024 年多了一個新計畫，2026 年則是原有的兩個計畫大幅增加。2026 年起，給縣市政府的補助改列在「一般性補助款」，已經加回來。",
    names: "2025 年中央通訊社國際傳播的 5,000 萬元編在出版預算，核定名單按用途列在影視音與公共媒體。「文學發展及閱讀推廣」2016 年叫「文學發展業務」。2016 年合計另含「圖文出版發展計畫」5,500 萬元。「保護出版文化內容原創力」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的人文及出版部分，本站當成同一項。國家漫畫博物館、國家動漫史料典藏、國家語言和中央通訊社年度捐助不算在這裡。",
    noRule: { 出版產業振興方案: "漫畫基地營運直接捐給文化內容策進院，沒有對應的補助要點。" },
    stats: ["read", "house", "bookRevenue"],
    statsNote: "全國的閱讀情形和出版產業：",
  },
  arts: {
    title: "表演與視覺藝術",
    short: "藝術",
    intro: "這一塊談的是舞臺和展場上的藝術：戲劇、舞蹈、音樂、戲曲、美術和科技藝術。作品要被看見，需要創作的人、演出的團隊、展覽和場地，也需要觀眾。文化部由藝術發展司負責。",
    doing: "依 2026 年的施政計畫，主要有四個方向。第一是養團隊，扶植中小型演藝團隊，培育人才，開發觀眾。第二是帶視覺藝術家參加國內外的藝術博覽會。第三是扶植青年藝術家，幫他們和畫廊媒合，讓作品進入市場。第四是重建臺灣藝術史，整理美術、音樂、戲曲等領域的歷史，支持各地美術館和民間研究。",
    plansNote: "上述業務在預算書裡主要編成八個計畫。",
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
    homeVenue: (group) => `國家表演藝術中心、國立中正紀念堂和國立國父紀念館的營運費，2026 年共編 ${money(group("venue")(2026))}，比支持創作和展演的計畫加起來還多。`,
    venues: {
      title: "場館營運與興建經費",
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
    plansNote: "上述業務在預算書裡主要編成五個計畫。",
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
    homeVenue: (group) => `國立歷史博物館的營運費，2026 年編 ${money(group("venue")(2026))}。興建國家級博物館和其他文化設施的錢更多，2026 年編 ${money(group("build")(2026))}，超過社區與縣市館舍的計畫加起來。`,
    venues: {
      title: "國家級博物館營運與興建經費",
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
    names: "「博物館及地方藝文場館深耕計畫」2016、2017 年叫「博物館及地方文化館推動與輔導」，當時包含博物館事業推展。2018 年採用《2025 文化統計》表 C-3-1 的 542,930 千元，與文化統計網表 3301 的 480,566 千元相差 62,364 千元。2019 到 2024 年的數字取自<a href=\"https://stat.moc.gov.tw/StatisticsData.aspx?id=57\" target=\"_blank\" rel=\"noopener\">文化部文化統計</a>，這段期間的縣市館舍升級主要由前瞻基礎建設特別預算支應。「支持臺灣文化內容再開發」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的文化資源部分，「地方創生文化事業發展」2026 年改列「打造永續共好地方創生計畫」，本站當成同一項。2027 年單獨編列的臺灣博物館文教基金會捐助，併入博物館事業推展。前瞻預算裡的地方創生經費、文化資產局的地方創生經費，以及國立臺灣博物館、國立臺灣歷史博物館、國立臺灣史前文化博物館和國家人權博物館各自的預算，不算在這裡。",
    noRule: {
      博物館事業推展: "給臺灣博物館文教基金會和中華民國博物館學會的兩筆，共 2,606 萬元，沒有查到依哪個要點。",
      支持臺灣文化內容再開發: "預算書沒有寫依哪個要點補助。",
      地方創生文化事業發展: "只有 1 筆查得到要點。其他 25 筆沒有寫明依哪個要點。",
    },
    unlisted: [["國立歷史博物館", "撥進它的基金"]],
    stats: ["museumJoin", "localGrants"],
    statsNote: "參觀博物館的人，和縣市拿到的補助：",
  },
  exchange: {
    title: "文化交流",
    short: "文化交流",
    intro: "這一塊談的是臺灣文化怎麼走出去，也怎麼和別人來往：表演團隊到國外藝術節演出，作家和藝術家到海外駐村，駐外單位和當地的文化機構合作。文化部由文化交流司負責。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是把優秀的藝文團隊推到國際重要的藝文平臺和年會。第二是擴大和新南向、印太地區國家的合作，辦理人才交流和新住民的文化交流。第三是帶影視團隊、作家和出版社參加國際影視平臺和書展。",
    plansNote: "上述業務在預算書裡編成三個計畫。",
    plans: {
      全球布局策略推展計畫: "補助團體和個人出國展演、參加國際活動，也培養交流人才。",
      國際及兩岸區域布局計畫: "支持駐外據點和區域合作，補助文化臺灣基金會等團體辦理交流。",
      以文化內容為外交軟實力推動計畫: "2024 年新增。組成「文化內容國家隊」到國外參展，2025 年包含大阪世界博覽會。",
    },
    whole: "三個計畫",
    budgetName: "文化交流的三個計畫",
    receivers: "表演團隊、藝術家、基金會和民間團體",
    eras: [
      ["推展在地文化國際化", { 2027: ["七（一）"], 2026: ["七（一）"], 2025: ["四（三）"] }],
      ["打造文化內容國家隊，搶攻國際市場", { 2024: ["五（一）", "五（二）", "五（三）"] }],
      ["館館皆是臺灣文化櫥窗", { 2023: ["三（五）", "三（四）"], 2022: ["三（五）", "三（四）"], 2021: ["三（五）", "三（四）"] }],
      ["在地文化國際化", { 2020: ["九（二）", "九（一）"], 2019: ["九（二）", "九（一）"], 2018: ["九（二）", "九（一）"], 2017: ["九（二）", "九（一）"] }],
      ["推動海外文化據點為臺灣文化櫥窗及交流平臺", { 2016: ["一（一）", "一（二）", "一（五）"] }],
      ["建構臺灣文化外交網絡", { 2015: ["二（一）", "二（二）", "二（五）"], 2014: ["二（一）", "二（二）", "二（五）"], 2013: ["二（一）", "二（二）", "二（五）"] }],
      ["設置臺灣書院及海外文化據點", { 2012: ["五（一）", "五（二）", "五（三）"] }],
    ],
    textNote: "每年談交流的條目不只一條，這裡挑最直接的一條當標題，由本站選取，太長的只節錄一段。",
    budgetNote: "2024 年多了「以文化內容為外交軟實力推動計畫」。駐外單位自己辦活動的錢也編在這裡。",
    names: "2016 年的分法不同，當年編成「國際文化交流推展」和「兩岸文化交流推展」，2017 年起才改成現在的兩個計畫。「以文化內容為外交軟實力推動計畫」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的文化交流部分，本站當成同一項。預算書沒有把國際和兩岸的錢分開寫。蒙藏文化中心和其他司的國際展會補助不算在這裡。",
    noRule: {
      全球布局策略推展計畫: "名單裡有 4 筆、800 萬元沒有查到依哪個要點。",
      國際及兩岸區域布局計畫: "名單裡的兩筆是給臺灣生活美學基金會和文化臺灣基金會，沒有查到依哪個要點。",
      以文化內容為外交軟實力推動計畫: "名單裡的兩筆都是給文化臺灣基金會，沒有查到依哪個要點。",
    },
    direct: "給行政法人和基金會的專案",
    stats: ["institutions", "grants"],
    statsNote: "目前沒有專門談文化交流的統計。想看整個文化部的預算和補助：",
  },
  media: {
    title: "影視音與公共媒體",
    short: "影視音與公共媒體",
    intro: "這一塊談的是螢幕和聲音：電影、電視、廣播、流行音樂，以及用公共經費營運的媒體，像是公視、中央廣播電臺和中央通訊社。文化部本部由影視及流行音樂發展司負責，中央通訊社的捐助編在人文及出版司的預算裡。補助電影、電視劇和流行音樂製作的工作，另外由影視及流行音樂產業局辦理。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是健全製作環境，推動岸內影視基地和虛擬製作技術，保存流行音樂的歷史。第二是培養人才、開發原創故事，推動國際合資和合作。第三是強化公共媒體，支持公視各頻道和兒少節目，並經營國際影音平臺 TaiwanPlus。",
    plansNote: "上述業務在預算書裡主要編成十個計畫，前四個是給公共媒體的錢。",
    plans: {
      對財團法人公視基金會捐助: "捐給公視，用在公視主頻、台語台和兒少頻道的營運與節目。",
      發展國際數位傳播: "2021 年起編列。支持國際影音平臺 TaiwanPlus，向國外介紹臺灣。",
      對財團法人中央廣播電臺捐助: "捐給中央廣播電臺，製作對國外和中國大陸地區播送的節目。",
      對財團法人中央通訊社捐助: "捐給中央通訊社，用在國內外新聞報導。",
      行政法人國家電影及視聽文化中心營運與發展: "支持國家電影及視聽文化中心，典藏電影和視聽資產，辦理推廣。",
      影視音政策規劃補助與跨域整合: "補助影視音團體和活動，包括金馬影展、演唱會票券實名制。",
      推升影視音智慧發展: "2022 年起編列。用虛擬製作等新技術拍攝內容，也辦理文化科技展會。",
      推動臺灣流行音樂經典風華再現: "2024 年新增。整理臺灣流行音樂的歷史，辦理金曲展演和展覽。",
      岸內影視基地發展計畫: "2025 年起編列。在臺南興建時代場景、攝影棚和相關設施。",
      臺灣經典影視聽作品修復及利用: "用數位技術修復老電影和其他視聽作品。",
    },
    whole: "影視音與公共媒體的計畫",
    receivers: "公共媒體、行政法人、縣市政府和影視音團體",
    homeVenue: () => "這裡面大部分是給公共媒體的錢。國家電影及視聽文化中心二期場館和流行音樂中心的興建費另外計算。",
    venues: {
      title: "場館興建經費",
      text: "蓋場館的錢看工程進度增減，單獨畫一張圖，刻度和上面的圖不同。",
      build: ["興建與裝修", "北部流行音樂中心、海洋文化及流行音樂中心、國家電影中心和影視聽中心二期場館"],
    },
    eras: [
      ["健全影視音產製環境", { 2027: ["六（二）", "六（三）", "七（三）"], 2026: ["六（二）", "六（三）", "七（二）"] }],
      ["打造影視音臺流", { 2025: ["三（一）", "四（一）"] }],
      ["健全影視音產業生態系及培育影視音人力資源", { 2024: ["一（四）", "一（二）"] }],
      ["塑建文化傳播權", { 2023: ["三（三）"], 2022: ["三（三）"], 2021: ["三（三）"] }],
      ["從產製與流通提升影視音產業", { 2020: ["七（一）", "七（八）"], 2019: ["七（一）"], 2018: ["七（一）"], 2017: ["七（一）"] }],
      ["電影政策規劃，塑造健全產業發展環境", { 2016: ["五（三）", "五（一）", "五（二）"], 2015: ["六（三）", "六（一）", "六（二）"], 2014: ["六（三）", "六（一）", "六（二）"] }],
      ["強化影視及流行音樂發展", { 2013: ["三（二）"] }],
    ],
    textNote: "每年談影視音的條目不只一條，這裡挑最直接的一條當標題，由本站選取。2012 年的工作項目沒有專門談影視音的條目。",
    budgetNote: "2017 到 2023 年，公視除了每年 9 億元的捐助，還有一筆「公共電視發展與內容產製應用」。2024 年起這一筆不再單獨編列，公視的捐助增加到 23.09 億元。影視及流行音樂產業局的預算不算在這裡。",
    names: "「行政法人國家電影及視聽文化中心營運與發展」2020 年以前是「對財團法人國家電影中心捐助」。「臺灣經典影視聽作品修復及利用」2016 年和 2021 到 2023 年叫「臺灣經典電影數位修復及加值利用」，2017 到 2020 年沒有單獨編列，當時另有「國家電影資產保存與文化推廣」。「推動臺灣流行音樂經典風華再現」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的影視及流行音樂部分，本站當成同一項。2025 年另有 5,000 萬元給中央通訊社做國際傳播，編在出版的「保護出版文化內容原創力」裡。2027 年改列「一般性補助款」的 200 萬元已經加回來。",
    noRule: {
      對財團法人公視基金會捐助: "直接捐給公視基金會，不是開放申請的補助。",
      發展國際數位傳播: "直接捐給公視基金會，不是開放申請的補助。",
      推升影視音智慧發展: "兩筆是給高雄市政府和文化內容策進院，沒有查到依哪個要點。",
      推動臺灣流行音樂經典風華再現: "給臺北流行音樂中心的 4,180 萬元，沒有查到依哪個要點。",
      岸內影視基地發展計畫: "直接補助臺南市政府興建，沒有查到依哪個要點。",
      臺灣經典影視聽作品修復及利用: "直接捐給國家電影及視聽文化中心，不是開放申請的補助。",
      影視音政策規劃補助與跨域整合: "名單裡有 8 筆、5,680 萬元沒有查到依哪個要點，最大的一筆給中華民國電影事業發展基金會。",
    },
    sharedNotes: {
      中央通訊社國際傳播交流: "1 筆。編在出版的「保護出版文化內容原創力」計畫，不屬於上面的計畫。",
      "文策院創意內容大會（TCCF）": "1 筆。文化內容策進院辦理展會的經費，不對應上面的計畫。",
    },
    direct: "給行政法人和基金會的其他專案（不含 TCCF）",
    stats: ["film", "mediaRevenue", "mediaJobs"],
    statsNote: "全國的觀影情形、產業和就業：",
  },
  language: {
    title: "國家語言",
    short: "國家語言",
    intro: "這一塊談的是我們說的話：臺灣各固有族群的語言和臺灣手語。《文化基本法》把它們定為國家語言。有些語言會說的人愈來愈少，文化部要做的是保存語料、鼓勵用這些語言創作，也讓大家在生活裡有機會使用。文化部由人文及出版司負責。",
    doing: "依 2026 年的施政計畫，主要有四個方向。第一是推動國家語言整體發展方案，保存語料，辦理國家語言發展會議和復振活動。第二是成立「國家語言研究發展中心」，負責面臨傳承危機的語言。第三是請表演團隊用國家語言製作兒少節目。第四是持續支持公視台語台。",
    plansNote: "預算書沒有把國家語言單獨編成一個科目，主要編在「人文推廣業務」。",
    plans: {
      人文推廣業務: "補助縣市政府、民間團體和創作者推廣國家語言，也支持人文思想的講座和出版。",
      成立國家語言研究發展中心: "2025 年新增。籌備成立行政法人，負責語言的保存和研究。",
    },
    whole: "人文推廣業務和籌備語言中心",
    receivers: "縣市政府、民間團體和創作者",
    change: (total) => `從 2025 年的 <b>${money(total(2025))}</b>，增加到 2026 年的 <b>${money(total(2026))}</b>。2027 年預算案編了 <b>${money(total(2027))}</b>`,
    homeVenue: (group, topic) => `國家語言的錢不只編在這裡。2025 年捐給公視台語台 ${money(topic.also.find((a) => a[1].includes("台語台"))[3])}，算在影視音與公共媒體；表演藝術的台語節目核定 ${money(topic.also.find((a) => a[1].includes("台語節目"))[3])}，算在表演與視覺藝術。`,
    eras: [
      ["推動國家語言整體發展方案2.0", { 2027: ["八（一）", "八（二）", "八（三）", "八（四）"] }],
      ["復振國家語言，促進多元文化社會共融", { 2026: ["二（四）"] }],
      ["復振國家語言及營造友善環境", { 2025: ["一（五）"] }],
      ["落實文化平權及多元共融", { 2024: ["三（一）"] }],
      ["保障多元文化及促進多樣性發展", { 2023: ["一（三）"], 2022: ["一（三）"], 2021: ["一（三）"] }],
      ["落實文化平權", { 2020: ["一（四）"], 2019: ["一（四）"] }],
      ["由下而上推動文化事務", { 2018: ["一（一）"] }],
    ],
    textNote: "2018 年第一次在工作項目裡寫到推動《國家語言發展法》。2024 年以前沒有專門的標題，寫在文化平權或多元文化的條目裡；2012 到 2017 年的工作項目沒有找到談語言的條目。",
    budgetNote: "這個科目同時包含國家語言和人文推廣，預算書沒有逐年分開。2023 年增加很多，當年的施政計畫開始寫推動「國家語言整體發展方案」。2026 年起，給縣市政府的補助改列在「一般性補助款」，已經加回來。",
    names: "「人文推廣業務」2016 年叫「人文研發業務」。2026 年這個科目有 2.53 億元寫明用在國家語言發展，不含改列一般性補助款的 5,493 萬元。「成立國家語言研究發展中心」2025 年叫「成立國家語言發展研究中心」。公視台語台、表演藝術的台語節目，以及客家委員會、原住民族委員會的語言經費，不算在這裡。",
    noRule: { 人文推廣業務: "名單裡有 4 筆、605.8 萬元沒有查到依哪個要點。", 成立國家語言研究發展中心: "這是籌備機構的經費，沒有對應的補助要點。" },
    stats: ["institutions", "grants"],
    statsNote: "目前沒有收錄語言使用的統計。想看整個文化部的預算和補助：",
  },
  heritage: {
    title: "文化資產",
    short: "文化資產",
    agency: "文化資產局",
    scope: "名單只算文化資產局的「文化資產業務」，不含文化部本部、其他機關，也不含代辦經費。",
    book: "https://themefile.culture.tw/file/2025-07-25/5dad3ae1-5023-411d-bc1c-ebf7f1963ece/114%E5%B9%B4%E5%BA%A6%E6%9C%AC%E5%B1%80%E5%96%AE%E4%BD%8D%E9%A0%90%E7%AE%97.pdf#page=48",
    intro: "這一塊談的是留下來的東西：古蹟、歷史建築、聚落、考古遺址和古物，也包括傳統藝術、民俗和修復技術。怎麼修、怎麼維護、誰來傳承，都在這個範圍裡。這項業務由文化部的所屬機關「文化部文化資產局」負責，它有自己的預算，不是文化部本部的司。",
    doing: "依 2026 年的施政計畫，主要有三個方向。第一是修訂《文化資產保存法》等法規，做好日常維護、防災和監測。第二是推動「再造歷史現場2.0」，整合不同領域的資源，保存、展示和活化歷史場域。第三是培育傳統工匠和修復人才，把技術傳下去。",
    plansNote: "上述業務在文化資產局的預算書裡編成八個計畫，這裡介紹其中七個。",
    plans: {
      文化資產多元實踐計畫: "金額最大。補助縣市修復古蹟、歷史建築和聚落，也支持傳統藝術、民俗的傳習和校園推廣。",
      文化資產價值詮釋計畫: "修復之前的功課：普查、調查研究、規劃設計，以及建置文化資產資料庫。",
      文化資產永續創能計畫: "防災守護、小型修繕和修復人才培育，也推動世界遺產潛力點和國際交流。",
      文化資產維護管理及再利用計畫: "指定與登錄的審議、法規、文化路徑和全國古蹟日等經常工作。",
      再造歷史現場計畫: "2026 年起單獨編列。補助地方政府保存、活化和展示歷史場域，連結在地的歷史記憶。",
      水下文化資產保存維護管理計畫: "調查、監看沉船等水下文化資產，保存出水文物，也培育人才。2020 年起單獨編列。",
      地方創生文化事業發展計畫: "2025 年起編在這裡。用文化資產的空間和技術推動地方創生。",
    },
    whole: "文化資產局的文化資產業務",
    receivers: "縣市政府、民間團體、學校和個人",
    change: (total) => `從 2025 年的 <b>${money(total(2025))}</b>，降到 2026 年的 <b>${money(total(2026))}</b>。2027 年預算案編了 <b>${money(total(2027))}</b>`,
    homeVenue: (group) => `前瞻基礎建設的特別預算也有文化資產的錢，2017 到 2025 年合計 ${money(sum([2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025], group("special")))}，沒有算進上面的數字。`,
    venues: {
      title: "前瞻基礎建設特別預算",
      text: "這是一般年度預算以外的錢，編到 2025 年為止，只計給文化資產局的獎補助費。再造歷史現場在 2025 年以前主要靠這筆錢，2026 年起才改編在年度預算。",
      special: ["前瞻特別預算", "文化生活圈建設，加上 2021 到 2024 年的地方創生。最高是 2020 年的 27.10 億元"],
    },
    combined: {
      title: "歷史與文化資產維護發展計畫：三期合計",
      text: "這是文化資產局最大的計畫，每四到六年換一期，底下的分支計畫也跟著改名重編。把同一期的分支加起來，才能看出長期變化。2016 到 2019 年是第三期，2020 到 2023 年是第四期，2024 年起是第五期。第三期還包含水下文化資產，當時沒有分開編。",
      items: ["文化資產多元永續發展計畫", "古物遺址及水下資產活化發展計畫", "文化資產跨域發展計畫", "文化資產環境與價值深化計畫", "文化資產數典及防災科技應用計畫", "文化資產場域系統治理計畫", "文化資產多元實踐計畫", "文化資產價值詮釋計畫", "文化資產永續創能計畫"],
    },
    // 2025 年各計畫的獎補助費編列（千元），依文資局 2025 年單位預算
    planGrants: { 文化資產多元實踐計畫: 1684237, 文化資產價值詮釋計畫: 502908, 文化資產永續創能計畫: 280918, 文化資產維護管理及再利用計畫: 43422 },
    planNotes: {
      文化資產多元實踐計畫: "傳統藝術、民俗與保存技術的傳習推廣有 293 筆、1.86 億元，這個計畫和其他計畫都編了同類經費，所以沒有算進來。",
      再造歷史現場計畫: "再造歷史現場從 2016 年提出，2017 到 2025 年的經費主要編在前瞻特別預算，所以 2025 年的年度預算裡沒有這個計畫。2.0 計畫的執行期間是 2026 到 2030 年，總經費 76.93 億元，其中中央負擔 50 億元。",
      水下文化資產保存維護管理計畫: "這個計畫大多由文化資產局自己辦理或委託辦理，2025 年編列的 6,395 萬元裡，獎補助費只有 230 萬元。",
      地方創生文化事業發展計畫: "文化資產局 2025 年年報列出 10 件核定的場域創生計畫，共核定 1.97 億元，包含跨年度的工程。這些案件不在補助名單裡，所以沒有列入下面的金額。",
    },
    eras: [
      ["推動系統性文化保存，奠立文化根基", { 2027: ["二（一）", "二（二）", "二（三）"], 2026: ["二（一）", "二（二）", "二（三）"] }],
      ["重建歷史現場，維護核心文化資產", { 2025: ["一（一）", "一（二）", "一（三）"] }],
      ["推動文化資產保存，完備專業文化場館", { 2024: ["四（一）", "四（二）"] }],
      ["實踐文化資產保存", { 2023: ["二（二）"], 2022: ["二（二）"], 2021: ["二（二）"] }],
      ["有形、無形文化資產保存、活化與再生，推動文化保存、再造歷史現場", { 2020: ["二（一）", "二（二）"], 2019: ["二（一）", "二（二）"], 2018: ["二（一）", "二（二）"] }],
      ["再造歷史現場：有形、無形文化資產保存、活化與再生", { 2017: ["二（一）", "二（二）"] }],
      ["推動歷史與文化資產維護發展計畫", { 2016: ["七（三）"] }],
      ["活化文化資產", { 2015: ["一（五）", "九（四）"], 2014: ["一（五）"], 2013: ["一（五）"] }],
      ["保存及活用文化資產，充實城鄉文化資源", { 2012: ["四（二）", "四（三）", "四（四）"] }],
    ],
    textNote: "2012、2017 到 2020、2024、2026 和 2027 年用主要目標的標題，其他年份用工作項目的標題。條目裡有些內容也談到博物館、社區或傳統戲曲。",
    budgetNote: "2017 年特別高，是因為多編了國家鐵道博物館園區 7.75 億元，這筆錢 2018 年起改由文化部本部編列。2026 年起，給縣市政府的補助改列在「一般性補助款」，已經加回來。",
    names: "2026 年的數字是機關歲出 9.25 億元，加上一般性補助款 17.06 億元；2027 年預算案是 10.51 億元加 23.61 億元。2027 年預算案把 2026 年的機關歲出寫成 9.71 億元，和 2026 年預算書不同，本站用 2026 年預算書的數字。「價值產值化計畫」和「臺灣文化生活品牌國際化計畫」只計編在文化資產局、用於臺中文創園區的部分。文化資產局的人事和基本行政費不算在這裡。丹娜絲颱風災後重建特別預算另編 2.94 億元給文化資產局，是 2025 到 2027 年合計，無法分年，所以沒有畫進圖裡。國立傳統藝術中心的預算也不算在這裡。",
    noRule: Object.fromEntries(["文化資產多元實踐計畫", "文化資產價值詮釋計畫", "文化資產永續創能計畫", "文化資產維護管理及再利用計畫"].map((name) => [name, "名單沒有寫依哪個要點。上面是預算書寫明、這個計畫適用的要點。"]).concat([["再造歷史現場計畫", "2026 年預算書沒有寫明適用的補助要點。"]])),
    sharedNotes: {
      "傳統藝術、民俗與保存技術的傳習推廣": "293 筆。多個計畫都編了同類經費，名單沒寫用哪一個，尚未對應到計畫。",
      "古蹟與聚落的日常管理維護": "28 筆。多個計畫都編了同類經費，名單沒寫用哪一個，尚未對應到計畫。",
    },
    stats: ["heritageCount", "resources", "institutions"],
    statsNote: "各地有多少文化資產，以及整個文化部的預算：",
  },
  "creative-industry": {
    title: "文化創意產業",
    short: "文化創意產業",
    intro: "這一塊談的是文化怎麼變成產品和產業：角色圖像、時尚、文化科技、沉浸式體驗，還有文創園區。鼓勵年輕人看表演、買書的文化幣也編在這裡。文化部由文創發展司負責，產業投資和海外展會多由文化內容策進院執行。",
    doing: "依 2026 年的施政計畫，主要有四個方向。第一是用國發基金和投資抵減，吸引資金投入文化內容。第二是辦理臺灣文化創意博覽會，推廣文創商品和圖像授權。第三是發展文化科技，包括虛實體驗、時裝週和空總臺灣當代文化實驗場。第四是發文化幣給 13 到 22 歲的青少年，用在藝文消費。",
    plansNote: "上述業務在預算書裡主要編成七個計畫。",
    plans: {
      藝文消費促進推展: "2024 年起編在這裡。主要是發給年輕人的文化幣，也補助表演團隊提供青年席位。",
      行政法人文化內容策進院營運與發展: "2020 年起編列。支持文化內容策進院營運，協助業者找資金、拓展市場。",
      推動創意內容產業多元生態發展: "2024 年新增。補助臺灣角色圖像 IP 開發，也支持體驗科技等內容。",
      空總臺灣當代文化實驗場計畫: "營運空軍總部舊址的實驗場，支持科技藝術和跨領域創作。",
      推動文創產業科技應用創新: "2024 年新增。支持時尚、沉浸式內容，以及高齡者的數位藝文體驗。",
      文化創意產業推動與輔導: "補助縣市發展地方文創，也獎勵在國際競賽得獎的人。",
      產業集聚效應推展: "營運花蓮、嘉義等文創園區，協助創作者進駐。",
    },
    whole: "文化創意產業的計畫",
    receivers: "行政法人、縣市政府、表演團隊、業者，以及領文化幣的青年",
    change: (total) => `從 2025 年的 <b>${money(total(2025))}</b>，增加到 2026 年的 <b>${money(total(2026))}</b>。2027 年預算案編了 <b>${money(total(2027))}</b>`,
    homeVenue: () => "預算裡最大的一筆是文化幣所在的「藝文消費促進推展」，2026 年占了六成以上。扣掉這一筆，其他計畫合計 15.96 億元。",
    eras: [
      ["協助文化內容產業化，推動文化創意產業發展", { 2027: ["六（一）", "六（四）", "三（一）"], 2026: ["六（一）", "六（四）", "三（一）"] }],
      ["策進文化創意產業發展", { 2025: ["三（四）", "三（二）"] }],
      ["強化內容開發", { 2024: ["一（二）", "五（一）"] }],
      ["加速文化內容開發與科技應用", { 2023: ["三（一）", "三（四）"], 2022: ["三（一）", "三（四）"], 2021: ["三（一）", "三（四）"] }],
      ["成立行政法人文化內容策進院", { 2020: ["六（一）", "七（三）", "七（五）"], 2019: ["六（一）", "七（三）", "七（五）"] }],
      ["推動文策院設置條例立法，作為文化產業的扶植機制", { 2018: ["六（一）", "六（二）", "七（三）"], 2017: ["六（一）", "六（二）", "七（三）"] }],
      ["促進文創發展：「價值產值化」計畫", { 2016: ["二（一）"], 2015: ["三（一）"], 2014: ["三（一）"], 2013: ["三（一）"] }],
      ["推動文創產業基礎資料與市場趨勢調查", { 2012: ["三（一）", "三（二）"] }],
    ],
    textNote: "每年談文創的條目不只一條，這裡挑最直接的一條當標題，由本站選取，太長的只節錄一段。條目裡有些內容也談到影視音。",
    budgetNote: "2024 年增加很多，主要是「藝文消費促進推展」開始編在這個科目，當年 19.99 億元。2026 年起，給縣市政府的補助改列在「一般性補助款」，已經加回來。",
    names: "「推動創意內容產業多元生態發展」2026 年在預算書改列「匯聚臺流文化黑潮計畫」的文創發展部分，本站當成同一項。空總 2018、2019 年叫「空總文化實驗室」，2021 年沒有單獨編列。時尚的錢 2019 到 2022 年是「時尚跨界整合旗艦計畫」，2023 年是「永續時尚產業及文化科技匯流計畫」，2027 年另編「臺灣時尚創新發展模式推動計畫」。2023 年編在這個科目的兩廳院平台營運發展 1.998 億元，屬於國家表演藝術中心，沒有算進來。國發基金的投資和租稅優惠不是文化部的預算，也不算在這裡。",
    noRule: {
      行政法人文化內容策進院營運與發展: "直接捐給文化內容策進院，不是開放申請的補助。",
      空總臺灣當代文化實驗場計畫: "直接捐給臺灣生活美學基金會，沒有查到依哪個要點。",
      產業集聚效應推展: "名單裡只有 1 筆，給臺灣生活美學基金會，沒有查到依哪個要點。",
      推動創意內容產業多元生態發展: "給文化內容策進院的兩筆、6,100 萬元，沒有查到依哪個要點。",
      推動文創產業科技應用創新: "名單裡有 4 筆、1.25 億元沒有查到依哪個要點，主要是給文化內容策進院的。",
    },
    rowNote: { 藝文消費促進推展: "文化禮金只列總額，不是逐人補助，而且包含 114 和 115 兩個年度。" },
    stats: ["coin", "creativeRevenue", "creativeJobs"],
    statsNote: "文化幣、文創產業和就業：",
  },
};
// 網址 → {id 業務, tab 分頁, plan 計畫}
const pages = {};
for (const [id, topic] of Object.entries(TOPICS)) {
  pages[id] = { id };
  for (const tab in TABS) pages[`${id}-${tab}`] = { id, tab };
  Object.keys(topic.plans).forEach((plan, i) => (pages[`${id}-plan-${i + 1}`] = { id, plan }));
}
// 全站共用的法律頁；#laws-業務 會展開該業務
for (const key of ["laws", "laws-common", ...Object.keys(TOPICS).map((id) => `laws-${id}`)]) pages[key] = { statutes: key.slice(5) };
export const isPolicyPage = (key) => Object.hasOwn(pages, key);

const ALLOCATION_BOOK = "https://file.moc.gov.tw/001/Upload/470/relfile/10557/241129/8cb4c491-aec2-4cbf-b8ec-0bd72fe91d1f.pdf#page=74";
// 獎補助對象五類的顏色（使用者 2026-12-30 選定堆疊橫條）
const KINDS = { 公設財團法人: "k-fund", 行政法人: "k-agency", 縣市政府與所屬機構: "k-local", 其他民間團體: "k-civil", 個人: "k-person" };
const SCOPE = "名單只算文化部本部 8 個補助科目，不含影視局、文化資產局與各館所。";
const agencyOf = (info) => info.agency || "文化部";
const scopeOf = (info) => info.scope || SCOPE;
const comma = (v, d = 0) => v.toLocaleString("zh-TW", { minimumFractionDigits: d, maximumFractionDigits: d });
const money = (yuan) => (yuan >= 1e8 ? `${comma(yuan / 1e8, 2)}\u00a0億元` : `${comma(yuan / 1e4)}\u00a0萬元`);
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
      commonLaws: topics.records.common_laws,
      budget: budget.records.policy_budget,
      regrants: budget.records.regrants,
      allocation: budget.records.allocation,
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
  ["國家語言", "人文及出版司", "臺灣各固有族群的語言和臺灣手語。《文化基本法》把它們定為國家語言，要求國家保存、復振，讓語言繼續使用下去。", "language"],
  ["表演與視覺藝術", "藝術發展司", "戲劇、舞蹈、音樂、美術和公共藝術。支持藝文團體和藝術家創作、展演，也培育年輕藝術家。", "arts"],
  ["社區與博物館", "文化資源司", "博物館、地方文化館和社區營造。協助地方經營文化場館，讓居民參與整理和分享自己的地方文化。", "community"],
  ["文化資產", "文化資產局（所屬機關）", "古蹟、歷史建築、考古遺址、古物，以及傳統藝術、民俗和修復技術。補助縣市調查、修復和維護，也培育傳承的人。", "heritage"],
  ["文化創意產業", "文創發展司", "讓文化內容成為產品和產業，包括時尚、文化科技和產業投資，也包括鼓勵年輕人參與藝文活動的文化幣。", "creative-industry"],
  ["影視音與公共媒體", "影視及流行音樂發展司", "電影、電視、廣播和流行音樂，以及公視、中央廣播電臺和中央通訊社。", "media"],
  ["文化交流", "文化交流司", "國際和兩岸的文化往來，包括到海外展演、藝文人才交流與合作。", "exchange"],
];

// 文化政策總覽
export function policyHub(host, documents) {
  host.innerHTML ||= `<div class="prose"><p>${ext(LAW + "H0170151", "《文化基本法》")}在 2019 年公布，寫明人民有創作、參與文化和選擇語言的權利，也要求政府寬列文化預算，並讓民眾參與政策。文化政策就是把這些原則變成實際的工作。</p>
    <p>全國性的文化事務由文化部統籌。文化部每年提出施政計畫、編列預算，再透過補助、捐助和自己辦理的活動執行。文化的範圍很廣，所以部內依領域分成不同的司，有的管出版，有的管藝術，有的管博物館和社區。下面就照這個分工介紹。</p></div>
    <section class="block"><h2>文化部業務範疇</h2><div class="biz">${FIELDS.map(([name, unit, text, key]) => {
      const tag = key ? "a" : "div";
      return `<${tag}${key ? ` href="#${key}"` : ""}><div><b>${name}${key ? ` ${more}` : "<i>建構中</i>"}</b><small>${unit}</small></div><p>${text}</p></${tag}>`;
    }).join("")}</div>
    <p class="scope">分工依${ext(LAW + "H0010029", "《文化部處務規程》")}整理。國家語言的經費編在人文推廣業務，本站另外列出。文化資產由所屬機關文化資產局負責，不是文化部本部的司，預算和補助名單也分開計算。</p></section>
    <section class="block"><h2>跨業務政策文件</h2><p>不屬於單一領域，談的是整個文化部的方向。</p><div class="biz">${documents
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
  if (pages[key].statutes !== undefined) return statutePage(host, pages[key].statutes, loadJson);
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
      const view = plan ? planView : { text: textView, budget: budgetView, money: moneyView, laws: lawsView }[tab] || homeView;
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
    film: () => { const a = join("電影院看電影"), b = join("流行音樂"); return ["參與率調查", "reports-4", `過去一年進電影院看電影的人 ${percent(a)}，參加流行音樂活動 ${percent(b)}（${span(a)}）`]; },
    mediaRevenue: () => { const [a, b, c] = ["電影", "廣播電視", "流行音樂及文化內容"].map(revenue); return ["文創產業統計", "creative", `營業額：電影 ${comma(a.value / 1e5)} 億元，廣播電視 ${comma(b.value / 1e5)} 億元，流行音樂及文化內容 ${comma(c.value / 1e5)} 億元（${a.period}）`]; },
    mediaJobs: () => { const [a, b] = ["影片、聲音錄製及音樂發行", "廣播、電視節目及傳播"].map((l) => metric("文化就業", "就業人數", l)); return ["文化就業", "employment", `影片與音樂業就業 ${comma(+a.value)} ${a.unit}，廣播電視業 ${comma(+b.value)} ${b.unit}（${a.period}）`]; },
    coin: () => ["文化幣", "reports-1", "文化幣有多少人領、花在哪裡"],
    creativeRevenue: () => { const a = revenue("合計"); return ["文創產業統計", "creative", `文創產業營業額 ${comma(a.value / 1e9, 2)} 兆元（${a.period}）`]; },
    creativeJobs: () => { const a = metric("文化就業", "就業人數", "合計"); return ["文化就業", "employment", `文化相關就業 ${comma(a.value / 1e4, 1)} 萬${a.unit}（${a.period}）`]; },
    heritageCount: () => ["各縣市文化資產", "local-5", "各縣市有多少古蹟、歷史建築、考古遺址和傳統藝術"],
    resources: () => ["縣市文化資源", "resources", "文化資產、場館和藝文活動的歷年變化"],
    institutions: () => ["文化部與所屬機構預算", "institutions", "文化部每年編多少、分到哪些機關"],
    finance: () => ["中央文化財政", "central-0", "文化支出占政府總預算多少"],
    grants: () => ["補助對象", "grants", "文化部歷年補助了哪些人和單位"],
    subsidy: () => ["歷年補助", "subsidy", "社區營造與地方文化館歷年補助"],
    cities: () => ["各縣市比較", "central-2", "中央補助各縣市多少"],
  };
  const related = (lead, ...keys) =>
    `<aside class="rel"><h2>相關統計</h2><p>${lead}</p><ul>${keys.map((k) => stats[k]()).map(([name, to, text]) => `<li><a href="#${to}">${name} ${more}</a><span>${text}</span></li>`).join("")}</ul></aside>`;
  // 出版社、書店以外的業務，單位類別不寫「書店」
  const kind = (name) => name === "縣市政府" ? "縣市政府與所屬機構" : (id === "publishing" ? name : name.replace("公司、書店與工作室", "公司與工作室").replace("文化禮金與青年席位", "其他青年席位團隊"));
  return { id, info, names, planKey, topic, commonLaws: data.commonLaws, budget, goals: data.goals, regrants: data.regrants, allocation: data.allocation.find((r) => r.topic === id), years, amount, total: group("support"), group, series, items, plans, related, kind };
}
const turn = (before, after) => `<p class="next"><a href="#${before[0]}">← ${before[1]}</a>${after ? `<a href="#${after[0]}">${after[1]} →</a>` : ""}</p>`;

// 經費概況：獎補助費與業務費的比例只有 2025 年法定預算有整理，總額再補 2026 年
function budgetBrief({ info, allocation, total }) {
  const { operating, capital, grants } = allocation,
    whole = operating + capital + grants,
    share = (part) => `${Math.round((part / whole) * 100)}%`,
    change = Math.round((total(2026) / total(2025) - 1) * 100);
  return `2025 年，${info.budgetName || info.whole}共編列 ${money(whole * 1e3)}。其中獎補助費 ${money(grants * 1e3)}，約占 ${share(grants)}，用來補助${info.receivers}；業務費 ${money(operating * 1e3)}，約占 ${share(operating)}，是${agencyOf(info)}自己辦理或委託辦理各項工作的費用。2026 年共編列 ${money(total(2026))}，比 2025 年${change < 0 ? "減少" : "增加"}約 ${Math.abs(change)}%。`;
}

function homeView(view) {
  const { id, info, names, planKey, topic, total, group, related } = view,
    since = info.eras ? Math.min(...info.eras.flatMap((e) => Object.keys(e[1]))) : 2012,
    entry = (tab, text) => `<a href="#${id}-${tab}"><b>${TABS[tab]}</b><span>${text}</span><i aria-hidden="true">→</i></a>`;
  return `<div class="prose"><p>${info.intro}</p></div>
  <section class="block"><h2>業務概要</h2><div class="prose"><p>${info.doing}</p><p>${budgetBrief(view)}</p>${
    info.homeVenue ? `<p>${info.venues?.run ? "另外，" : ""}${info.homeVenue(group, topic)}</p>` : ""
  }</div></section>
  <section class="block"><h2>政策、經費與法規</h2><div class="major">${entry("text", `${since} 年以來，文化部在施政計畫裡怎麼談${info.short}。`)}${entry("budget", "2016 年以來，每個計畫每年編了多少錢。")}${entry("money", "2025 年獎補助費的比例，以及補助對象。")}${entry("laws", `和${info.title}有關的法律、要點與作業規範。`)}</div></section>
  <section class="block"><h2>主要計畫</h2><p>${info.plansNote}</p><div class="biz">${names.map((name) => `<a href="#${planKey(name)}"><b>${name} ${more}</b><p>${info.plans[name]}</p></a>`).join("")}</div></section>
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
        years: Object.entries(byYear).sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, rows: items.map((no) => goals.find((g) => g.year == year && g.item_no === no && g.level === "工作項目" && (id === "heritage" ? no !== "一（五）" || g.text.startsWith("活化文化資產") : !g.text.startsWith("活化文化資產")))) })), // 2015 年有兩個一（五）
      }))
    : publishingEras(goals);
  const original = ({ year, rows }) => {
    const agency = +year === 2012 ? "行政院文化建設委員會" : "文化部";
    const sources = [...new Set(rows.map((g) => g.source_url))];
    return `<details><summary>${year} 年原文${rows[0].is_draft && rows[0].is_draft !== "0" ? "（草案）" : ""}</summary>${rows.map((g) => `${info.eras && g.detail ? `<p><b>${esc(g.text)}</b></p>` : ""}<p>${esc(g.detail || g.text)}</p>`).join("")}<small>${sources.map((url) => ext(url, `看${agency}原檔${sources.length > 1 ? "第 " + url.split("#page=")[1] + " 頁" : ""}`)).join("　")}</small></details>`;
  }
  return `<p class="lead1">文化部每年的施政計畫，用什麼標題談${info.short}。</p><p class="scope">標題照錄原文，點開看當年寫了什麼。分段由本站整理。${eras.some((e) => e.years.some((y) => +y.year === 2012)) ? "2012 年資料出自行政院文化建設委員會。" : ""}${info.textNote}</p>
  <div class="eras">${eras.map(({ text, years }) => `<section class="era"><b>${years.length > 1 ? `${years.at(-1).year}–${years[0].year}` : years[0].year}</b><div><h2>${esc(text)}</h2>${years.map(original).join("")}</div></section>`).join("")}</div>
  ${related("政策之外，實際的數字在這裡：", ...info.stats)}${turn([id, info.title], [`${id}-budget`, `下一頁：${TABS.budget}`])}`;
}

function budgetView({ id, info, names, planKey, budget, years, amount, total, group, series, related }) {
  const max = Math.max(...names.flatMap((name) => years.map((year) => amount(year, name)))),
    items = [...new Set([...names, ...budget.map((r) => r.item)])],
    label = `2016 到 2027 年${info.short}預算`,
    since = (name) => years.find((year) => amount(year, name)),
    pair = (value, label) => `<div class="wide">${bars(series(value), { w: 1126, h: 300, max: Math.max(...years.map(value)), label, all: true })}</div><div class="narrow">${bars(series(value), { w: 360, h: 230, max: Math.max(...years.map(value)), label })}</div>`,
    small = (value, label) => bars(series(value), { w: 480, h: 190, max: Math.max(...["venue", "build", "special"].flatMap((kind) => years.map(group(kind)))), label });
  const cells = (value) => years.map((year) => `<td>${value(year) ? comma(value(year) / 1e4) : "—"}</td>`).join("");
  return `<p class="lead1">${info.whole}，預算${info.change ? info.change(total) : `從 2023 年的 <b>${money(total(2023))}</b>，增加到 2026 年的 <b>${money(total(2026))}</b>`}。</p><p class="scope">${info.budgetNote}</p>
  <section class="block"><h2>${info.whole}合計</h2><p>單位：億元。預算是年度開始前安排的錢，包含補助，也包含${agencyOf(info)}自己辦活動的費用。斜線是 2027 年預算案，還沒定案。</p>${pair(total, label)}</section>
  ${info.combined ? `<section class="block"><h2>${info.combined.title}</h2><p>${info.combined.text}</p>${pair((year) => sum(info.combined.items, (item) => amount(year, item)), info.combined.title)}</section>` : ""}
  <section class="block"><h2>各計畫預算增減</h2><p>每張圖用同一個刻度。點計畫名稱看它做什麼、給了誰。</p><div class="multi">${names.map((name) => `<div><h3><a href="#${planKey(name)}">${name} ${more}</a></h3><small>${amount(2023, name) ? `${money(amount(2023, name))}（2023）` : `${since(name)} 年起單獨編列`}，${money(amount(2026, name))}（2026）</small>${bars(series((year) => amount(year, name)), { w: 480, h: 170, max, label: name })}</div>`).join("")}</div></section>
  ${info.venues ? `<section class="block"><h2>${info.venues.title}</h2><p>${info.venues.text}</p><div class="multi">${[["venue", info.venues.run], ["build", info.venues.build], ["special", info.venues.special]].filter(([, words]) => words).map(([kind, [name, what]]) => `<div><h3>${name}</h3><small>${what}</small>${small(group(kind), `${info.short}：${name}`)}</div>`).join("")}</div>${info.venues.special ? `<p class="scope">金額依行政院主計總處公布的${[...new Set(budget.filter((r) => r.group === "special").map((r) => r.source_url))].map((url, i) => ext(url, `第 ${i + 1} 期`)).join("、")}特別預算書。</p>` : ""}</section>` : ""}
  <section class="block"><h2>數據與資料來源</h2><details><summary>看數字表與原始預算書（萬元）</summary><div class="tw" tabindex="0" role="region" aria-label="歷年預算數字表"><table><thead><tr><th scope="col">計畫</th>${years.map((year) => `<th scope="col"><a href="${esc(budget.find((r) => r.year === year).source_url)}" target="_blank" rel="noopener">${year}</a></th>`).join("")}</tr></thead><tbody>${[["support", "合計"], ["venue", "場館營運合計"], ["build", `${info.venues?.build?.[0]}合計`], ["special", "特別預算合計"]]
    .map(([kind, name]) => {
      const own = items.filter((item) => budget.some((r) => r.item === item && r.group === kind));
      return own.length ? own.map((item) => `<tr><th scope="row">${esc(item)}</th>${cells((year) => amount(year, item))}</tr>`).join("") + `<tr class="sum"><th scope="row">${name}</th>${cells(group(kind))}</tr>` : "";
    })
    .join("")}</tbody></table></div><p class="scope">點年份開啟${agencyOf(info)}單位預算書。${id === "community" ? `博物館及地方文化館 2018 年的數字見${ext(budget.find((r) => r.year === 2018 && r.status === "文化部統計").source_url, "《2025 文化統計》第 236 頁")}。` : ""}「—」是當年這個科目沒有單獨編列。</p></details>
  <p class="scope">${info.names}</p></section>
  ${related(`這頁只談${info.short}；想看整個文化部：`, "institutions", "finance")}${turn([`${id}-text`, TABS.text], [`${id}-money`, `下一頁：${TABS.money}`])}`;
}

const row = (name, line, amt, note = "", href = "") =>
  `<${href ? `a href="#${href}"` : "div"}><b>${esc(name)}${href ? ` ${more}` : ""}</b>${line}<span class="num">${money(amt)}</span>${note ? `<small>${note}</small>` : ""}</${href ? "a" : "div"}>`;

function moneyView({ id, info, names, planKey, amount, topic, items, plans, allocation, related }) {
  const max = plans[0].amt,
    // 兩個計畫都編了的項目，以及給行政法人的專案，都不能歸到單一計畫
    shared = items.filter((i) => i.list.n && !names.includes(i.plan)),
    direct = sum(topic.orgs, (o) => o[2]);
  const { operating, capital, grants, recipients, next_year: next } = allocation,
    whole = operating + capital + grants,
    share = (part, all) => (part / all < 0.0005 ? "不到 0.1%" : `${comma((part / all) * 100, 1)}%`),
    natures = [
      ["獎補助費", grants, "撥給縣市政府、機構、團體和個人的補助、捐助與獎勵。"],
      ["業務費", operating, `${agencyOf(info)}自行辦理或委託辦理活動、調查、行銷和行政的費用。`],
      ["設備及投資", capital, "設備、系統和工程。"],
    ].filter(([, thousand]) => thousand),
    split = (name, part, all, max, note) => `<div><b>${name}<small>${share(part, all)}</small></b>${bar([["is-text", part]], max)}<span class="num">${money(part)}</span><small>${note}</small></div>`;
  return `<p class="lead1">2025 年，${info.whole}編列 <b>${money(whole * 1e3)}</b>，其中獎補助費占 <b>${share(grants, whole)}</b>，業務費占 <b>${share(operating, whole)}</b>。</p>
  <section class="block"><h2>經費性質</h2><p>2025 年法定預算的編列數。${info.venues ? (info.venues.special ? `${info.venues.title}另計，不在這裡。` : "場館營運與興建經費另計，不在這裡。") : ""}</p><div class="list">${natures.map(([name, thousand, note]) => split(name, thousand * 1e3, whole * 1e3, Math.max(operating, grants, capital) * 1e3, note)).join("")}</div>
  <p class="scope">依${ext(info.book || ALLOCATION_BOOK, `${agencyOf(info)} 2025 年度單位預算`)}「歲出計畫提要及分支計畫概況表」的用途別加總。</p></section>
  <section class="block"><h2>獎補助對象</h2><p>2025 年核定 ${topic.n} 筆，共 ${money(topic.total)}。${info.unlisted ? "名單裡沒有場館的營運或興建經費，另外列在本頁下方。" : ""}</p><div class="mix" role="img" aria-label="獎補助對象比例：${recipients.map((r) => `${r.name} ${share(r.amount, topic.total)}`).join("、")}">${recipients.map((r) => `<i class="${KINDS[r.name]}" style="width:${(r.amount / topic.total) * 100}%">${r.amount / topic.total >= 0.12 ? share(r.amount, topic.total) : ""}</i>`).join("")}</div><div class="list mixed">${recipients.map((r) => `<div><b><i class="${KINDS[r.name]}" aria-hidden="true"></i>${r.name}</b><span>${share(r.amount, topic.total)}</span><span class="num">${money(r.amount)}</span><small>${r.n} 筆。${r.name === "個人" ? "不列姓名。" : ""}${r.parts.length > 1 || /財團|行政/.test(r.name) ? `${r.parts.map(([name, amt]) => `${esc(name)} ${money(amt)}`).join("、")}。` : ""}</small></div>`).join("")}</div>
  <p class="scope">${scopeOf(info)}核定數取自補助名單，和上面的預算編列數來源不同，總額不會相等，不能相減。${next ? `其中案名單獨標示「115 年」的核定金額為 ${money(next)}。跨年度案件及只寫西元活動年份的案件未列入此數。` : ""}對象類別由本站依名稱整理；公設財團法人指政府捐助設立的基金會。縣市的美術館列在縣市政府。</p></section>
  <section class="block"><h2>各計畫核定金額</h2><div class="key"><span><i class="is-text"></i>有明確依據</span><span><i class="is-batch"></i>本站推定</span><span><i class="is-none"></i>尚未對應</span></div>
  <div class="list">${plans.map((p) => p.amt === 0 ? `<a href="#${planKey(p.name)}"><b>${p.name} ${more}</b><small>名單中尚未找到可對應此計畫的補助。</small></a>` : row(p.name, bar([["is-text", p.text], ["is-batch", p.batch]], max), p.amt, info.rowNote?.[p.name], planKey(p.name))).join("")}${shared.map((i) => row(i.name, bar([["is-none", i.list.amt]], max), i.list.amt, info.sharedNotes?.[i.name] || `${i.list.n} 筆。有兩個計畫都編了這筆錢，名單沒寫用哪一個，尚未對應到計畫。`)).join("")}${direct ? row(info.direct || "給行政法人的專案", bar([["is-none", direct]], max), direct, `${topic.orgs.length} 筆，給${[...new Set(topic.orgs.map((o) => esc(o[1])))].join("、")}，尚未對應到計畫。`) : ""}${topic.unmatched.n ? row("尚未對應", bar([["is-none", topic.unmatched.amt]], max), topic.unmatched.amt, `${topic.unmatched.n} 筆，案名看不出屬於哪個計畫。`) : ""}</div>
  <p class="scope">本站依${agencyOf(info)}預算書、補助名單及相關文件整理計畫歸屬。「有明確依據」表示案名或文件可辨識計畫；「本站推定」表示依核准日期、金額或用途推估；「尚未對應」表示無法歸入單一計畫。實際經費歸屬以主管機關資料為準。</p>
  ${topic.unmatched.n ? `<details><summary>查看金額較大的尚未對應案件</summary><ul class="lines">${topic.unmatched.big.map(([name, who, amt]) => `<li><span>${esc(name)}<small>${who === "個人" ? "個人，不列姓名" : esc(who)}</small></span><span class="num">${money(amt)}</span></li>`).join("")}</ul></details>` : ""}</section>
  ${info.unlisted ? `<section class="block"><h2>未列入補助名單的場館經費</h2><p>這${info.unlisted.length > 1 ? "幾" : ""}筆是 2025 年的預算，名單裡找不到，也沒有算進上面的總額。原因可能是付款方式和一般補助不同。</p><ul class="lines">${info.unlisted.map(([name, how]) => `<li><span>${name}<small>${how}</small></span><span class="num">${money(amount(2025, name))}</span></li>`).join("")}</ul></section>` : ""}
  ${info.revive ? `<section class="block"><h2>藝文振興經費</h2><p>文化部另外用振興藝文產業的經費補助藝術團隊和展覽。本站核對到 2025 年核定的 ${sum(info.revive, (r) => r[1])} 筆，共 ${money(sum(info.revive, (r) => r[2]))}。這筆錢編在「擴大藝文消費及振興藝文產業」，不在名單的 8 個科目裡，所以沒有算進上面的總額。</p><ul class="lines">${info.revive.map(([name, n, amt]) => `<li><span>${name}<small>${n} 筆</small></span><span class="num">${money(amt)}</span></li>`).join("")}</ul><p class="scope">依文化部 2025 年公告的名單：${info.revive.map(([, , , date, title]) => `${date}「${title}」`).join("、")}，已和文化部 2025 年補助報表核對。同一科目還有其他補助，本站尚未整理。</p></section>` : ""}
  ${related(`這頁只談${info.short}；想看文化部全部的補助：`, "grants", "subsidy", "cities")}${turn([`${id}-budget`, TABS.budget], [planKey(plans[0].name), "看金額最高的計畫"])}`;
}

// 相關法規與要點：只列名稱，連到文化部主管法規查詢系統；laws 依 LAW_KINDS 的順序分五組，每筆 [代碼, 名稱, 海外與兩岸為 1]
const LAW_SITE = "https://law.moc.gov.tw/";
const LAW_KINDS = ["補助、獎勵與徵件", "法律與辦法", "申請、審查與技術規範", "場館管理與內部作業", "組織與人事"];
const LAW_DATE = "清單核對日期：2027\u00a0年\u00a01\u00a0月\u00a02\u00a0日。";
const lawList = (rows) => `<ul class="laws">${rows.map(([code, name]) => `<li><a href="${LAW_SITE}LawContent.aspx?id=${code}" target="_blank" rel="noopener">${esc(name)}</a></li>`).join("")}</ul>`;
const count = (n) => `<small>${n} 項</small>`;
// 有海外項目的分類，國內與海外分開列
function lawSplit(rows) {
  const abroad = rows.filter((r) => r[2]),
    home = rows.filter((r) => !r[2]);
  if (!abroad.length) return lawList(rows);
  return [["國內", home], ["海外與兩岸", abroad]].map(([name, part]) => (part.length ? `<h4>${name}${count(part.length)}</h4>${lawList(part)}` : "")).join("");
}
const lawFold = (title, rows, tag, open) => (rows.length ? `<details${open ? " open" : ""}><summary><${tag}>${title}${count(rows.length)}</${tag}></summary>${lawSplit(rows)}</details>` : "");
const ABROAD_NOTE = "「海外與兩岸」指在國外辦理、以海外市場或國際推廣為主，或涉及外國、大陸、港澳的人與作品。";

function lawsView({ id, info, topic, commonLaws }) {
  // 法律與辦法集中在全站共用的一頁，這裡只留連結
  const group = (rows, i, tag, open, to) =>
    i === 1 && rows.length ? `<${tag} class="to"><a href="#laws-${to}">${LAW_KINDS[i]} ${more}</a>${count(rows.length)}</${tag}>` : lawFold(LAW_KINDS[i], rows, tag, open);
  return `<p class="lead1">和${info.title}有關的要點與作業規範，依性質分類，點標題可以收合。</p><p class="scope">點名稱可到${ext(LAW_SITE, "文化部主管法規查詢系統")}看全文。業務歸屬與分類由本站整理，同一項可能出現在不同業務。${ABROAD_NOTE}已廢止的不列；每年重新訂定的只列最近一年。${LAW_DATE}</p>
  <div class="law-groups">${topic.laws.map((rows, i) => (rows.length ? `<section class="block">${group(rows, i, "h2", i < 3, id)}</section>` : "")).join("")}<section class="block"><h2>各業務共同適用</h2>${commonLaws.map((rows, i) => group(rows, i, "h3", false, "common")).join("")}</section></div>${turn([`${id}-money`, TABS.money])}`;
}

// 全站共用的法律頁：先列法律，再依業務列法律與辦法，最後是組織與設置法
const isStatute = ([, name]) => /(法|條例)$/.test(name) && !/辦法$/.test(name);
function statutePage(host, target, loadJson) {
  const title = "文化法律與辦法";
  host.innerHTML = `<div class="pol"><p class="crumb"><a href="#home">首頁</a><span>›</span><a href="#policy">文化政策</a><span>›</span>${title}</p><h1>${title}</h1><div><p role="status">載入資料中…</p></div></div>`;
  const body = host.firstElementChild.lastElementChild;
  load(loadJson)
    .then(({ topics, commonLaws }) => {
      if (!body.isConnected) return;
      const sets = [["common", "各業務共同適用", commonLaws], ...FIELDS.map(([name, , , id]) => [id, name, topics.find((t) => t.key === id).laws])],
        statutes = (i) => [...new Map(sets.flatMap(([, , laws]) => laws[i].filter(isStatute)).map((r) => [r[0], r])).values()];
      body.innerHTML = `<p class="lead1">文化部主管的法律，以及依法律訂定的細則和辦法。</p><p class="scope">點名稱可到${ext(LAW_SITE, "文化部主管法規查詢系統")}看全文。業務歸屬由本站整理，同一項可能出現在不同業務。${ABROAD_NOTE}已廢止的不列。補助要點和作業規範放在各業務的「${TABS.laws}」。${LAW_DATE}</p>
      <div class="law-groups"><section class="block"><details open><summary><h2>法律${count(statutes(1).length)}</h2></summary>${lawList(statutes(1))}</details></section>
      <section class="block"><h2>各業務的法律與辦法</h2>${sets.map(([id, name, laws]) => `<div data-laws="${id}">${lawFold(name, laws[1], "h3", id === target)}${id === target && id !== "common" ? `<p class="scope"><a href="#${id}-laws">${name}的要點與作業規範 ${more}</a></p>` : ""}</div>`).join("")}</section>
      <section class="block">${lawFold("組織與設置的法律", statutes(4), "h2", false)}</section></div>`;
      if (target) body.querySelector(`[data-laws="${target}"]`).scrollIntoView();
    })
    .catch(failed(body));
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
  const tag = (official, confirmed = "有明確依據") => `<span class="tag${official ? "" : " guess"}">${official ? confirmed : "本站推定"}</span>`;
  const step = (i, head, note, html) => `<li><span class="dot">${i}</span><h2>${head}<small>${note}</small></h2>${html}</li>`;
  const who = (i, k) => {
    const { list } = i;
    return `<details class="who"${k ? "" : " open"}><summary><b>${esc(i.name)}</b><b class="num">核定 ${money(list.amt)}</b></summary>
    <p>${list.n} 筆：${list.kinds.map(([kind, n, amt]) => `${kind === "個人" ? "個人（不列姓名）" : esc(label(kind))} ${n} 筆、${money(amt)}`).join("；")}。</p>
    <p>計畫歸屬　${list.batch ? `${list.text ? money(list.text) + tag(true) + "、" : ""}${money(list.batch)}${tag(false)}` : tag(true)}<br>${list.top.length ? (list.orgs > list.top.length ? `${list.orgs} 個單位中，金額最高的 ${list.top.length} 個：` : "受補助單位：") : ""}</p>
    ${list.top.length ? `<ul class="lines">${list.top.map(([unit, amt]) => `<li><span>${esc(unit)}</span><span class="num">${money(amt)}</span></li>`).join("")}</ul>` : ""}${i.note ? `<p class="scope">${esc(i.note)}</p>` : ""}</details>`;
  };
  // 收款單位再分出去的錢，取代名單只有一筆總額的說明
  const lines = (rows) => `<ul class="lines">${rows.map(([unit, thousand]) => `<li><span>${esc(unit)}</span><span class="num">${money(thousand * 1e3)}</span></li>`).join("")}</ul>`;
  const onward = () =>
    `<p>名單上只有一筆，給國家文化藝術基金會。國藝會的決算寫明，這筆錢有四分之三用在三個專案，最多的是演藝團隊年度獎助：</p>${passed
      .map((r) => `<details class="who"><summary><b>${r.name}</b><b class="num">${money(r.thousand * 1e3)}</b></summary><p>${r.note}${ext(r.source_url, "看國藝會原檔")}</p>${r.groups.map((g) => (g.name ? `<p><b>${g.name}（${g.recipients.length} 團）</b></p>` : "") + lines(g.recipients)).join("")}</details>`)
      .join("")}<p class="scope">依國藝會 2027 年度預算書所附的 2025 年決算整理，六項只計文化部捐助款，分項合計 267,156 千元，原表總額為 267,157 千元，兩者相差 1 千元。每一件補助給了誰，可以到${ext("https://www.ncafroc.org.tw/search_founding_list.html", "國藝會的補助名單資料庫")}查詢。跨年度的補助，資料庫和決算有時列在不同年。</p>`;
  return `<p class="lead1">${given.length ? `2025 年從這個計畫核定了 <b>${money(plan.amt)}</b>，${passed.length ? "全數捐給國藝會" : given.length > 1 ? `分成 ${given.length} 項` : `共 ${given[0].list.n} 筆`}` : "2025 年的補助名單裡，找不到寫明屬於這個計畫的補助"}。</p><p class="scope">${scopeOf(info)}編列是預算、核定是名單，兩者不能相減。</p>${info.planNotes?.[name] ? `<p>${info.planNotes[name]}</p>` : ""}
  <ol class="path">${step(1, "計畫內容", "2025 年預算書", `<ul class="lines">${info.planGrants?.[name] ? `<li><span>整個計畫</span><span class="num">補助編列 ${money(info.planGrants[name] * 1e3)}</span></li>` : ""}${plan.items.map((i) => `<li><span>${esc(i.name)}</span><span class="num">${i.budget === null ? (info.planGrants?.[name] ? "含在上面" : "與其他項目合編") : `補助編列 ${money(i.budget * 1e3)}`}</span></li>`).join("") || `<li><span>${esc(name)}</span><span class="num">${amount(2025, name) ? `編列 ${money(amount(2025, name))}` : `${years.find((year) => amount(year, name))} 年起編列`}</span></li>`}</ul>`)}
  ${step(2, "歷年預算變化", `億元，含${agencyOf(info)}自己辦的費用；2027 年是預算案`, `<div class="mid">${bars(series((year) => amount(year, name)), { w: 480, h: 170, max: Math.max(...years.map((year) => amount(year, name))), label: name })}</div>`)}
  ${step(3, "補助依據", "適用的補助要點", `<p class="scope">「官方公告」表示官方文件或公告名單載明補助要點。本站另行比對預算計畫的歸屬。</p><ul class="lines">${Object.entries(rules).map(([rule, official]) => `<li><span>${esc(rule)}</span>${tag(official, "官方公告")}</li>`).join("")}</ul>${info.noRule[name] ? `<p class="scope">${/沒有查到|沒有寫(?:明)?依哪個要點/.test(info.noRule[name]) ? '<span class="tag guess">尚未確認</span> ' : ""}${info.noRule[name]}</p>` : ""}`)}
  ${step(4, "補助對象與金額", passed.length ? "2025 年決算" : "2025 年補助名單", (passed.length ? onward() : given.map(who).join("")) + (missing.length ? `<p class="warn">預算書有編、但名單裡找不到，尚未對應：${missing.map((i) => esc(i.name)).join("、")}。</p>` : "") || "<p>名單裡找不到。</p>")}</ol>
  ${related("想看文化部全部的補助和預算：", "grants", "institutions")}${turn([`${id}-money`, TABS.money])}`;
}
