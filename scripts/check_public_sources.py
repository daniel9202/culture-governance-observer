"""Read-only public source monitor. Store only fingerprints and status in ignored tmp/."""
import csv
import hashlib
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urldefrag, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "tmp" / "source-check.json"


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href") or ""
        if tag == "a" and re.search(r"pdf|zip|xlsx|issue-|StatisticsData|ImportantPointer|research/detail|download|eBook_List", href, re.I):
            self.links.add(href)


def check(url):
    # No PDF bodies are stored. HTML checks use links, not news counters or timestamps.
    try:
        headers = {"User-Agent": "CulturalPolicyWatch public link check/1.0"}
        if url.lower().endswith((".pdf", ".xlsx", ".zip")) or "book_download_file" in url:
            headers["Range"] = "bytes=0-1023"
        with urlopen(Request(url, headers=headers), timeout=18) as res:
            kind = res.headers.get_content_type()
            if kind == "text/html":
                if url.lower().endswith((".pdf", ".zip", ".xlsx")):
                    return {"status": "檔案回傳網頁"}
                parser = Catalog()
                parser.feed(res.read(2000000).decode("utf-8", "ignore"))
                data = json.dumps(sorted(parser.links)).encode()
            else:
                if "ImportantPointer_LatestDownload.aspx" in url:
                    # These small reports can receive fresh Last-Modified headers without changes.
                    data = res.read()
                    if not data.startswith(b"%PDF"):
                        return {"status": "PDF 格式待確認"}
                else:
                    data = res.read(1024) + str(res.headers.get("Last-Modified", "")).encode()
                if url.lower().endswith(".pdf") and b"%PDF" not in data:
                    return {"status": "PDF 格式待確認"}
            return {"status": "ok", "fingerprint": hashlib.sha256(data).hexdigest()}
    except HTTPError as e:
        return {"status": str(e.code)}
    except (OSError, ValueError) as e:
        return {"status": type(e).__name__}


def collect():
    urls = {"https://stat.moc.gov.tw/StatisticsData.aspx?id=" + str(i) for i in (10, 49, 96)}
    urls |= {"https://tacps.tw/cpme-zh/past-issue-zh/",
            "https://taicca.tw/intelligence/industry_research/list/5",
            "https://research.taicca.tw/static/trend_consumer"}
    for name in ["policy_reports", "cpme_articles", "coin_guides", "participation_reports", "central_finance", "regional_indicators", "research_metrics"]:
        path = ROOT / "data/input" / (name + ".csv")
        if not path.exists():
            continue
        with path.open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                for k in ("source_url", "report_url", "url"):
                    url = urldefrag(row.get(k) or "")[0]
                    host = urlsplit(url).hostname or ""
                    if url.startswith("https://") and (
                        any(host == h or host.endswith("." + h) for h in ("gov.tw", "taicca.tw", "tacps.tw"))
                        or host in ("themefile.culture.tw", "taicca.s3.ap-northeast-1.amazonaws.com")
                        or (host == "drive.google.com" and name == "policy_reports" and "/file/d/" in url)
                    ):
                        urls.add(url)
    return sorted(urls)


if __name__ == "__main__":
    old = json.loads(CACHE.read_text(encoding="utf-8"))["links"] if CACHE.exists() else {}
    urls = collect()
    with ThreadPoolExecutor(max_workers=3) as pool:
        result = dict(zip(urls, pool.map(check, urls)))
    for url, item in result.items():
        prev = old.get(url, {})
        if item["status"] != "ok":
            item["fingerprint"] = prev.get("fingerprint")
            print("待確認", item["status"], url)
        elif prev.get("status") not in (None, "ok"):
            print("連結恢復", url)
        elif prev.get("fingerprint") and prev["fingerprint"] != item["fingerprint"]:
            print("來源變更", url)
        elif old and not prev:
            print("新來源", url)
    print("檢查", len(result), "通過", sum(x["status"] == "ok" for x in result.values()))
    CACHE.parent.mkdir(exist_ok=True)
    CACHE.write_text(json.dumps({"time": datetime.now(timezone.utc).isoformat(), "links": result},
                                ensure_ascii=False, indent=2), encoding="utf-8")
