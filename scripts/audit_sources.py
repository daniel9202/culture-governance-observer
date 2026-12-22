"""拿正式 CSV 對照本機原檔，全量自動比對，再挑出要人工看的項目。只讀，不改資料。

用法：
  py -3 scripts/audit_sources.py --sources <原檔資料夾> --out tmp/audit
  py -3 scripts/audit_sources.py --sources ... --out ... --table conference_tracking --batch B20261223-1

原檔資料夾就是不進 git 的 sources/（含 研究報告/ 與 第二階段/，各有原檔清冊.csv）。
需要 PyMuPDF（fitz）與 openpyxl。

比對等級：
  cell    試算表同一年度、同一縣市、同一欄的值相同
  row     PDF 指定頁上，數值和它的項目名稱在同一橫列
  text    文件指定頁上找得到完整原文
  page    指定頁上有這個數值，但無法確認對應的項目（要抽查）
  joined  原文都在，但有跨欄或跨頁的銜接處（抽查）
  partial 指定頁上只找到部分原文（要人工看）
  derived 本站計算值，以公式重算（由 build_data.py 檢查）
  miss    指定頁上找不到（一定要人工看）
  nofile  本機沒有原檔或頁碼，無法比對
"""
import argparse
import csv
import io
import hashlib
import json
import random
import re
import subprocess
import unicodedata
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
STRONG = {"cell", "row", "text"}
REVIEW = {"miss", "partial"}
LOW_SAMPLE = 5
WORKERS = 4

# 有些 PDF 的文字層把字存錯（影像是「來」，複製出來是「的」）。政府文件多用標楷體，
# 內嵌字型保留原字型的字形編號，所以能用 Windows 的標楷體查回正確的字。
KAI_FONT = Path("C:/Windows/Fonts/kaiu.ttf")
# 文化幣報告的數字用私用區字碼：U+F6BE 起依序為 0–9。
PRIVATE_DIGITS = {0xF6BE + digit: str(digit) for digit in range(10)}


def rows(name):
    with (ROOT / "data" / "input" / f"{name}.csv").open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def norm(text):
    """去空白、統一全半形與異體字；只用來比對，不改資料。"""
    text = unicodedata.normalize("NFKC", str(text or ""))
    return re.sub(r"\s+", "", text).replace("台", "臺").replace("巿", "市").lower()


def bare(text):
    """再去掉標點，用於長文比對：PDF 換行與標點常有出入。"""
    return re.sub(r"[^\w]", "", norm(text))


def url_key(url):
    return unquote(str(url or "").split("#")[0]).strip().lower()


class Library:
    def __init__(self, base):
        self.files, self.cache, self.modes = {}, {}, set()
        self.bad_hash = []
        entries = []
        for folder, path_field in (("研究報告", "相對路徑"), ("第二階段", "本站")):
            inventory = base / folder / "原檔清冊.csv"
            if inventory.exists():
                with inventory.open(encoding="utf-8-sig", newline="") as handle:
                    entries += [(base / folder / row[path_field], row) for row in csv.DictReader(handle)]
        with ThreadPoolExecutor(WORKERS) as pool:
            digests = list(pool.map(lambda e: file_hash(e[0]), entries))
        for (path, row), digest in zip(entries, digests):
            if digest != row["SHA256"].lower():
                self.bad_hash.append(f"{'雜湊不符' if digest else '缺檔'}：{path.name}")
                continue
            for field in ("下載網址", "來源"):
                if row.get(field):
                    self.files.setdefault(url_key(row[field]), path)

    def __getstate__(self):
        return dict(self.__dict__, cache={})

    def find(self, url):
        return self.files.get(url_key(url))

    def page(self, path, number):
        """回傳該頁的（文字, 字詞）；只讀需要的頁。"""
        import fitz
        document = self.cache.get(path) or self.cache.setdefault(path, fitz.open(path))
        if not 0 < number <= len(document):
            return "", []
        if (path, number) not in self.cache:
            page = document[number - 1]
            text = page.get_text().translate(PRIVATE_DIGITS)
            words = [(*w[:4], w[4].translate(PRIVATE_DIGITS)) for w in page.get_text("words")]
            if "conference" in self.modes:
                text = fixed_text(page) or text
            self.cache[(path, number)] = (text, words)
        return self.cache[(path, number)]

    def text(self, path, numbers):
        return "".join(self.page(path, n)[0] for n in numbers)

    def page_words(self, path, number):
        return self.page(path, number)[1]


def file_hash(path):
    if not path.exists():
        return ""
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


@lru_cache(1)
def kai_glyphs():
    """字形編號 → 正確的字。"""
    if not KAI_FONT.exists():
        return {}
    import fitz
    font, table = fitz.Font(fontfile=str(KAI_FONT)), {}
    for code in font.valid_codepoints():
        if 0x3400 <= code <= 0x9FFF:
            table.setdefault(font.has_glyph(code), set()).add(chr(code))
    return table


def wrong_glyphs(page):
    """逐字找出文字層與字形不符的位置：(存成的字, x, y) → 正確的字。"""
    table, spots, total = kai_glyphs(), {}, 0
    for span in page.get_texttrace():
        if "Kai" not in span["font"]:
            continue
        for code, glyph, origin, _ in span["chars"]:
            if 0x3400 <= code <= 0x9FFF and glyph in table:
                total += 1
                if chr(code) not in table[glyph]:
                    spots[(chr(code), round(origin[0]), round(origin[1]))] = min(table[glyph])
    # 內嵌字型若重編過字形編號，會幾乎全部不符，此時不能用這個方法。
    return ({}, total) if total and len(spots) > total * 0.3 else (spots, total)


def fixed_text(page):
    spots, _ = wrong_glyphs(page)
    if not spots:
        return ""
    out = []
    for block in page.get_text("rawdict")["blocks"]:
        for line in block.get("lines", []):
            for span in line["spans"]:
                for char in span["chars"]:
                    x, y = char["origin"]
                    out.append(spots.get((char["c"], round(x), round(y)), char["c"]))
    return "".join(out)


def glyph_report(path):
    import fitz
    found, total = Counter(), 0
    with fitz.open(path) as document:
        for page in document:
            spots, count = wrong_glyphs(page)
            total += count
            found.update(f"{key[0]}→{right}" for key, right in spots.items())
    return {"checked": total, "wrong": dict(found)}


def variants(value):
    number = float(value)
    forms = {f"{number:.{digits}f}" for digits in range(3) if abs(round(number, digits) - number) < 1e-9}
    forms |= {f"{float(form):,.{len(form.partition('.')[2])}f}" for form in forms}
    if number >= 10000 and number == int(number):
        high, low = divmod(int(number), 10000)
        forms.add(f"{high}萬{low:,}" if low else f"{high}萬")
    return forms


def match_number(library, path, page, value, labels):
    words = library.page_words(path, page)
    if not words:
        return "nofile", "指定頁沒有文字層，需看頁面影像"
    wanted, seen = variants(value), False
    for word in words:
        token = unicodedata.normalize("NFKC", word[4]).strip("%％()（）億元人次 ")
        if token not in wanted:
            continue
        seen = True
        middle, height = (word[1] + word[3]) / 2, max(word[3] - word[1], 6)
        line = norm("".join(w[4] for w in sorted(words, key=lambda w: w[0]) if abs((w[1] + w[3]) / 2 - middle) < height * 0.7))
        if any(norm(label) and norm(label) in line for label in labels):
            return "row", line[:80]
    if not seen:
        # 圖表頁的數字常是圖形，文字層只剩標點。
        page_text = library.text(path, [page])
        if any(form in norm(page_text) for form in wanted if len(form) >= 5):
            seen = True
        elif sum(char.isdigit() for char in page_text) < 40:
            return "nofile", "頁面數字是圖形，需看頁面影像"
    return ("page", "頁上有此數值，未確認對應項目") if seen else ("miss", f"第 {page} 頁找不到 {value}")


def match_text(library, path, pages, text):
    source, wanted = bare(library.text(path, pages)), bare(text)
    if not source:
        return "nofile", "指定頁沒有文字層，需看頁面影像"
    if wanted and wanted in source:
        return "text", ""
    # 表格儲存格換行會把其他欄插進句子中間，所以長句再切成短段計算涵蓋率。
    size = 12
    parts = [wanted[i:i + size] for i in range(0, len(wanted), size)] or [""]
    missing = [part for part in parts if part not in source]
    def joined(part):
        return any(part[:cut] in source and part[cut:] in source for cut in range(3, len(part) - 2))

    if missing and all(joined(part) for part in missing) and len(missing) <= max(2, len(parts) // 5):
        return "joined", "跨欄或跨頁銜接處：" + "／".join(missing[:3])
    ratio = 1 - len(missing) / len(parts)
    if ratio >= 0.5:
        return "partial", f"涵蓋 {ratio:.0%}；找不到：{'／'.join(missing[:3])}"
    return "miss", f"涵蓋 {ratio:.0%}"


def page_of(url):
    found = re.search(r"#page=(\d+)", url or "")
    return int(found.group(1)) if found else None


def page_list(value):
    numbers = []
    for part in re.split(r"[,、;|\s]+", str(value or "").strip()):
        span = re.fullmatch(r"(\d+)(?:[-–~](\d+))?", part)
        if span:
            numbers += range(int(span[1]), int(span[2] or span[1]) + 1)
    return numbers


def audit_conference(library):
    library.modes.add("conference")
    records = {row["record_id"]: row for row in rows("conference_tracking")}
    for key, row in records.items():
        path, pages = library.find(row["source_url"]), page_list(row["pdf_pages"])
        for field in ("text", "response_full"):
            if row[field]:
                # 多個單位分別回應時，「【單位】」是本站加的分段標記，不拿去比對。
                source_text = row[field]
                for unit in row["response_unit"].split("；"):
                    source_text = source_text.replace(f"【{unit}】\n", "")
                yield key, field, row[field], row["source_url"], *(match_text(library, path, pages, source_text) if path and pages else ("nofile", "找不到原檔或頁碼"))


def audit_research(library):
    """文化幣領取率是本站用領取人數除以符合資格人數算的，重算核對；其他數值回原頁找。"""
    base = {(r["period"], r["label"]): float(r["value"]) for r in rows("research_metrics") if r["metric"] == "領用概況"}
    identity = ("series", "metric", "period", "label")
    for entry in audit_pdf_numbers(library, "research_metrics", identity, "value", ("label",)):
        _, metric, period, label = entry[0].split("｜", 3)
        if metric == "領用概況" and label == "領取率" and entry[4] not in STRONG:
            rate = base[(period, "已領取")] / base[(period, "符合資格")] * 100
            good = abs(rate - float(entry[2])) < 0.006
            entry = (*entry[:4], "derived" if good else "miss", f"重算為 {rate:.2f}")
        yield entry


def audit_pdf_numbers(library, table, identity, value_field, labels, derived=lambda row: False):
    for row in rows(table):
        key, page = "｜".join(row[k] for k in identity), page_of(row["source_url"])
        path = library.find(row["source_url"])
        if derived(row):
            result = ("derived", row.get("note", ""))
        elif not path or not page:
            result = ("nofile", "找不到原檔或頁碼")
        else:
            result = match_number(library, path, page, row[value_field], [row[k] for k in labels if row.get(k)])
        yield key, value_field, row[value_field], row["source_url"], *result


def sheet_table(path, index=0):
    """讀文化統計試算表：年度與類別只寫在第一列，往下補。"""
    import openpyxl
    values = list(openpyxl.load_workbook(path, data_only=True).worksheets[index].iter_rows(values_only=True))
    table, year = {}, None
    for row in values:
        cells = list(row)
        if cells and re.fullmatch(r"20\d\d", str(cells[0] or "").strip()):
            year = str(cells[0]).strip()
        for column in (1, 2):
            city = norm(cells[column]) if len(cells) > column else ""
            if year and re.fullmatch(r".{2}[縣市]", city):
                table[(year, city)] = cells
                break
    return values, table


def same(left, right):
    try:
        return abs(float(left) - float(right)) < 0.51
    except (TypeError, ValueError):
        return False


def audit_sheets(library):
    """縣市歷年資料：試算表同年度、同縣市那一列的指定欄。"""
    plans = [
        ("resource_history", "budget", "budget_url", 3, 1000),
        ("resource_history", "venues", "venues_url", "total", 1),
        ("resource_history", "events", "events_url", "events", 1),
        ("resource_history", "attendance_thousand", "events_url", "attendance", 1),
    ]
    loaded = {}
    for table, field, url_field, column, scale in plans:
        for row in rows(table):
            path = library.find(row[url_field])
            key = f"{row['city']}｜{row['year']}"
            if not path:
                yield key, field, row[field], row[url_field], "nofile", "找不到原檔"
                continue
            if path not in loaded:
                loaded[path] = sheet_table(path)
            cells = loaded[path][1].get((row["year"], norm(row["city"])))
            if not cells:
                yield key, field, row[field], row[url_field], "miss", "試算表沒有這個年度與縣市"
                continue
            numbers = [c for c in cells[3:] if isinstance(c, (int, float)) or re.fullmatch(r"[\d.]+", str(c or ""))]
            if isinstance(column, int):
                hit, level = same(float(cells[column]) * scale, row[field]), "cell"
            else:
                # 合計欄位置各年版本不同：先確認值在同一列，再由欄名確認。
                header = [norm("".join(str(line[i] or "") for line in loaded[path][0][:3] if i < len(line))) for i in range(len(cells))]
                word = {"total": "合計", "events": "活動個數", "attendance": "出席人次"}[column]
                named = [i for i, name in enumerate(header) if word in name]
                hit = any(same(cells[i], row[field]) for i in named)
                level = "cell"
                if not hit and any(same(n, row[field]) for n in numbers):
                    yield key, field, row[field], row[url_field], "page", "同一列有此數值，未確認欄名"
                    continue
            yield key, field, row[field], row[url_field], (level if hit else "miss"), "" if hit else "同列數值不同"


def audit_central(library):
    fields = {"cultural_expenditure_budget": 1, "cultural_expenditure_final": 2, "total_budget": 3}
    for row in rows("central_finance"):
        path = library.find(row["source_url"])
        values = sheet_table(path)[0] if path else []
        cells = next((line for line in values if str(line[0] or "").strip() == row["year"]), None)
        for field, column in fields.items():
            level = "nofile" if not path else "cell" if cells and same(float(cells[column]) * 1000, row[field]) else "miss"
            yield row["year"], field, row[field], row["source_url"], level, ""


def audit_population(library):
    for row in rows("resource_history"):
        if row["population"]:
            path, page = library.find(row["population_url"]), page_of(row["population_url"])
            result = match_number(library, path, page, row["population"], [row["city"]]) if path and page else ("nofile", "找不到原檔或頁碼")
            yield f"{row['city']}｜{row['year']}", "population", row["population"], row["population_url"], *result


def audits(library):
    derived = lambda row: any(word in row.get("note", "") for word in ("減去", "除以", "減「"))
    return {
        "conference_tracking": lambda: audit_conference(library),
        "institution_amounts": lambda: audit_pdf_numbers(library, "institution_amounts", ("agency", "scope", "year"), "thousand", ("agency",)),
        "research_metrics": lambda: audit_research(library),
        "participation_metrics": lambda: audit_pdf_numbers(library, "participation_metrics", ("year", "metric", "group"), "value", ("metric", "group"), derived),
        "participation_frequency": lambda: audit_pdf_numbers(library, "participation_frequency", ("activity", "period"), "value", ("activity",)),
        "regional_indicators": lambda: audit_pdf_numbers(library, "regional_indicators", ("city", "year", "metric"), "value", ("city", "metric"), derived),
        "resource_history": lambda: (item for part in (audit_sheets, audit_population) for item in part(library)),
        "central_finance": lambda: audit_central(library),
    }


def outliers(items):
    """同一項目相鄰年度變動最大的，優先抽查。"""
    series = defaultdict(list)
    for item in items:
        year = re.search(r"20\d\d", item["key"])
        try:
            series[(re.sub(r"20\d\d(–20\d\d)?", "", item["key"]), item["field"])].append((int(year.group()), float(item["value"]), item))
        except (AttributeError, ValueError):
            continue
    changes = []
    for points in series.values():
        points.sort(key=lambda p: p[0])
        for before, after in zip(points, points[1:]):
            if after[0] - before[0] <= 2 and before[1] > 0:
                changes.append((abs(after[1] / before[1] - 1), after[2]))
    return [dict(item, change=round(change, 3)) for change, item in sorted(changes, key=lambda c: -c[0]) if change > 0.3]


KEYS = {
    "conference_tracking": ("record_id",), "institution_amounts": ("agency", "scope", "year"),
    "research_metrics": ("series", "metric", "period", "label"), "participation_metrics": ("year", "metric", "group"),
    "participation_frequency": ("activity", "period"), "regional_indicators": ("city", "year", "metric"),
    "resource_history": ("city", "year"), "central_finance": ("year",),
}


def table_diff(table, base):
    """和公測站（origin/beta）的同一張表相比，新增、修改、刪除各幾筆。"""
    result = subprocess.run(["git", "show", f"{base}:data/input/{table}.csv"], cwd=ROOT, capture_output=True)
    if result.returncode:
        old = {}
    else:
        old = {tuple(r[k] for k in KEYS[table]): r for r in csv.DictReader(io.StringIO(result.stdout.decode("utf-8-sig")))}
    new = {tuple(r[k] for k in KEYS[table]): r for r in rows(table)}
    return {"added": len(new.keys() - old.keys()), "deleted": len(old.keys() - new.keys()), "changed": sum(old[k] != new[k] for k in old.keys() & new.keys())}


def run_table(library, table):
    return [dict(zip(("key", "field", "value", "source_url", "level", "detail"), map(str, entry))) for entry in audits(library)[table]()]


def choose(items, batch, table):
    """人工清單：對不上的全列；弱比對與強比對各抽固定筆數；大幅變動另列。種子固定，重跑結果相同。"""
    rng = random.Random(f"{batch}:{table}")
    must = [i for i in items if i["level"] in REVIEW]
    weak = [i for i in items if i["level"] in {"page", "nofile", "joined"}]
    strong = [i for i in items if i["level"] in STRONG]
    big = [i for i in outliers(items) if i["level"] not in REVIEW][:LOW_SAMPLE]
    return {
        "must": must,
        "weak": rng.sample(weak, min(len(weak), max(LOW_SAMPLE, len(weak) // 10))) if weak else [],
        "outlier": big,
        "strong": rng.sample(strong, min(len(strong), LOW_SAMPLE)),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--sources", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--table")
    parser.add_argument("--batch", default="全量檢查", help="要匯入審核台時用 B加日期與序號，例如 B20261223-1")
    parser.add_argument("--base", default="origin/beta", help="比較筆數差異的分支")
    args = parser.parse_args()
    library = Library(args.sources)
    available = audits(library)
    if args.table and args.table not in available:
        parser.error(f"--table 可用：{'、'.join(available)}")
    tables = [args.table] if args.table else list(available)
    documents = {library.find(row["source_url"]) for row in rows("conference_tracking")} - {None} if "conference_tracking" in tables else set()
    report = {"batch": args.batch, "file_problems": library.bad_hash, "glyphs": {}, "tables": {}}
    with ProcessPoolExecutor(WORKERS) as pool:
        glyphs = {path: pool.submit(glyph_report, path) for path in documents}
        jobs = {table: pool.submit(run_table, library, table) for table in tables}
        for path, job in glyphs.items():
            report["glyphs"][path.name] = job.result()
        for table, job in jobs.items():
            items = job.result()
            report["tables"][table] = {"total": len(items), "levels": dict(Counter(i["level"] for i in items)), "diff": table_diff(table, args.base), "review": choose(items, args.batch, table)}
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("原檔", "正常" if not library.bad_hash else library.bad_hash)
    for name, info in report["glyphs"].items():
        state = "、".join(f"{pair} {count} 處" for pair, count in info["wrong"].items()) or "正常"
        print(f"文字層 {name}：{state if info['checked'] else '無法檢查字形，請看頁面影像'}")
    for table, result in report["tables"].items():
        review = result["review"]
        print(f"{table}：{result['total']} 項 {result['levels']}｜人工必看 {len(review['must'])}、抽查 {len(review['weak']) + len(review['strong'])}、大幅變動 {len(review['outlier'])}")


if __name__ == "__main__":
    main()
