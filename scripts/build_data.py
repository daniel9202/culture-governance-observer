#!/usr/bin/env python3
import csv
import io
import json
import math
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "data" / "input"
OUTPUT = ROOT / "data"
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
PROPOSER_ROLES = {"候選人", "現任議員", "推定現任議員", "待判定"}
# published_date 留空時 editor_notes 必須包含這句，說明是來源沒有日期而不是還沒查
NO_DATE_NOTE = "來源頁面沒有發布日期"
CONTENT_NATURES = {"本屆競選政見", "公職政績"}
# 現行身分狀態。判斷用，前台分頁與 related_records 驗證都讀這欄。
# 沒有任何公職身分的候選人當一般候選人處理，不收公職政績紀錄，所以沒有「已卸任」。
OFFICE_CATEGORIES = {"首長", "民意代表"}
# 候選人頁「官網政見」區只收這幾種來源；official_topic 有值時 source_type 必須是其一。
OFFICIAL_SOURCE_TYPES = {"候選人官網", "候選人官方社群", "政黨候選人頁"}
REVIEW_STATUSES = {"人工審核", "AI初審待複核"}
TOPIC_CATEGORY_NAMES = {
    "文化治理與預算", "文化資產", "文化場館", "表演藝術", "視覺藝術", "博物館與地方文化館",
    "閱讀與圖書館", "影視與流行音樂", "文化產業與文創", "地方文化與社區營造", "民俗節慶",
    "藝文節慶", "原住民族文化", "客家文化", "語言與族群", "文化教育", "文化平權與參與",
    "高齡與世代共融", "永續與ESG", "數位文化與科技", "文化觀光", "文化空間與城市再生",
    "國際與兩岸交流", "青年"
}
TOPIC_CATEGORY_CONFIG = ROOT / "config" / "topic_categories.csv"
ISSUE_TAGS_CONFIG = ROOT / "config" / "issue_tags.json"
_TOPIC_CATEGORY_MAP = None
TOPIC_WARNINGS = []

def rows(name):
    # 欄位內的換行統一成 \n，否則同一份 CSV 在 Windows 與 Linux 會建出不同的 JSON。
    with (INPUT / name).open(encoding="utf-8-sig", newline="") as f:
        records = list(csv.DictReader(io.StringIO(f.read().replace("\r\n", "\n"), newline="")))
    # 有 id 欄的檔案一律不得重複，避免同一筆資料重複寫入。
    seen = {}
    for index, row in enumerate(records, start=2):
        record_id = (row.get("id") or "").strip()
        if record_id and record_id in seen:
            raise ValueError(f"{name} row {index}: duplicate id {record_id}（與 row {seen[record_id]} 重複）")
        seen[record_id] = index
    return records

def topic_category_map():
    global _TOPIC_CATEGORY_MAP
    if _TOPIC_CATEGORY_MAP is not None:
        return _TOPIC_CATEGORY_MAP
    issue_tags = json.loads(ISSUE_TAGS_CONFIG.read_text(encoding="utf-8"))
    if set(issue_tags) != TOPIC_CATEGORY_NAMES:
        missing = sorted(TOPIC_CATEGORY_NAMES - set(issue_tags))
        extra = sorted(set(issue_tags) - TOPIC_CATEGORY_NAMES)
        raise ValueError(f"config/issue_tags.json 必須正好包含 24 個大類；缺少={missing}，多出={extra}")
    mapping = {}
    with TOPIC_CATEGORY_CONFIG.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            tag = (row.get("tag") or "").strip()
            if not tag:
                continue
            categories = [x.strip() for x in (row.get("categories") or "").split("|") if x.strip()]
            invalid = sorted(set(categories) - TOPIC_CATEGORY_NAMES)
            if invalid:
                raise ValueError(f"config/topic_categories.csv 標籤「{tag}」含 24 類以外的大類：{'、'.join(invalid)}")
            if tag in mapping:
                raise ValueError(f"config/topic_categories.csv 細標籤重複：{tag}")
            subcategory = (row.get("subcategory") or "").strip()
            mapping[tag] = (categories, subcategory)
    _TOPIC_CATEGORY_MAP = mapping
    return mapping

def classify_topics(topics, label):
    mapping = topic_category_map()
    categories, subcategories = [], []
    for topic in topics:
        entry = mapping.get(topic)
        if entry is None:
            warning = f"{label}: topics 標籤「{topic}」不在 config/topic_categories.csv 對照表中"
            if warning not in TOPIC_WARNINGS:
                TOPIC_WARNINGS.append(warning)
            continue
        mapped_categories, subcategory = entry
        for category in mapped_categories:
            if category not in categories:
                categories.append(category)
            if subcategory:
                subcategory_label = f"{category}／{subcategory}"
                if subcategory_label not in subcategories:
                    subcategories.append(subcategory_label)
    return categories, subcategories

def baseline_candidate_ids():
    """Load committed candidate IDs so only newly added rows require publish_id immediately."""
    try:
        result = subprocess.run(
            ["git", "show", "HEAD:data/input/candidates.csv"],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8-sig",
        )
    except (OSError, subprocess.CalledProcessError) as exc:
        raise ValueError("無法讀取 Git HEAD 的 candidates.csv，不能區分既有與新增資料") from exc
    return {
        (row.get("id") or "").strip()
        for row in csv.DictReader(io.StringIO(result.stdout))
        if (row.get("id") or "").strip()
    }

def required(row, fields, label):
    missing = [field for field in fields if not row.get(field, "").strip()]
    if missing:
        raise ValueError(f"{label}: missing {', '.join(missing)}")

def valid_date(value, label):
    if not DATE_RE.match(value):
        raise ValueError(f"{label}: date must be YYYY-MM-DD")

def valid_url(value, label):
    parsed = urlparse(value)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"{label}: invalid URL")

def valid_choice(value, allowed, field, label):
    if value not in allowed:
        raise ValueError(f"{label}: {field} must be one of {', '.join(sorted(allowed))}")

def field_sources(value, fallback_title, fallback_url, label):
    sources = []
    for item in (value or "").split("||"):
        item = item.strip()
        if not item:
            continue
        title, separator, url = item.partition("::")
        if not separator or not title.strip() or not url.strip():
            raise ValueError(f"{label}: sources must be 標題::網址")
        valid_url(url.strip(), label)
        sources.append({"title": title.strip(), "url": url.strip()})
    return sources or [{"title": fallback_title or "主要來源", "url": fallback_url}]

def number(value, label):
    if value == "":
        return None
    try:
        result = int(value)
    except ValueError as exc:
        raise ValueError(f"{label}: amount must be an integer in TWD") from exc
    if result < 0:
        raise ValueError(f"{label}: amount cannot be negative")
    return result

def money(value):
    if value is None:
        return "尚待查核"
    if value >= 100_000_000:
        return f"{value / 100_000_000:.2f} 億元"
    if value >= 10_000:
        return f"{value / 10_000:.1f} 萬元"
    return f"{value:,} 元"

def ratio(part, total):
    if part is None or total in {None, 0}:
        return None
    return round(part / total * 100, 3)

def build_candidates():
    records = []
    baseline_ids = baseline_candidate_ids()
    missing_legacy_publish_ids = []
    seen_publish_ids = set()
    for index, row in enumerate(rows("candidates.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"candidates.csv row {index}"
        required(row, ["id", "city", "office", "candidate", "party", "summary", "source_title", "source_url", "last_verified", "proposer_role", "content_nature", "role_evidence"], label)
        if "publish_id" not in row:
            raise ValueError("candidates.csv: missing publish_id column")
        publish_id = (row.get("publish_id") or "").strip()
        if publish_id:
            if publish_id in seen_publish_ids:
                raise ValueError(f"{label}: duplicate publish_id {publish_id}")
            seen_publish_ids.add(publish_id)
        elif row["id"] not in baseline_ids and not (row.get("correction_log", "") or "").startswith("2026-10-04｜由 civic_policy_calls.csv 既有資料遷入；"):
            raise ValueError(f"{label}: new record requires publish_id")
        else:
            missing_legacy_publish_ids.append(index)
        # 候選人競選網站的政見頁本來就沒有發布日期，填擷取日會變成假資訊。
        # 這種情況允許留空，但 editor_notes 必須寫明，避免和「還沒查」混在一起。
        if row["published_date"]:
            valid_date(row["published_date"], label)
        elif NO_DATE_NOTE not in (row.get("editor_notes") or ""):
            raise ValueError(f"{label}: published_date 留空時，editor_notes 必須註明「{NO_DATE_NOTE}」")
        valid_date(row["last_verified"], label)
        valid_url(row["source_url"], label)
        valid_choice(row["proposer_role"], PROPOSER_ROLES, "proposer_role", label)
        valid_choice(row["content_nature"], CONTENT_NATURES, "content_nature", label)
        # 公職政績必須標明現行身分：office_category 給程式判斷，current_office 給讀者看。
        # 身分一律以現行職位為準，與這次參選的 office 無關（例如現任議員參選縣市長）。
        office_category = (row.get("office_category") or "").strip()
        current_office = (row.get("current_office") or "").strip()
        if row["content_nature"] == "公職政績":
            if not office_category or not current_office:
                raise ValueError(f"{label}: 公職政績必須填 office_category 與 current_office")
            valid_choice(office_category, OFFICE_CATEGORIES, "office_category", label)
        elif office_category:
            valid_choice(office_category, OFFICE_CATEGORIES, "office_category", label)
        # official_topic 是官網主題原名（例如「四大客家政見」），official_subtopic 是主題下的子計畫。
        # 前台依這兩欄把官網資料分子標題；新聞資料兩欄都留空，以新聞標題當子卡標題。
        official_topic = (row.get("official_topic") or "").strip()
        official_subtopic = (row.get("official_subtopic") or "").strip()
        if official_topic and row["source_type"] not in OFFICIAL_SOURCE_TYPES:
            raise ValueError(f"{label}: 有 official_topic 時 source_type 必須是 {'、'.join(sorted(OFFICIAL_SOURCE_TYPES))}")
        if official_subtopic and not official_topic:
            raise ValueError(f"{label}: official_subtopic 需要搭配 official_topic")
        review_status = (row.get("review_status") or "").strip() or "人工審核"
        valid_choice(review_status, REVIEW_STATUSES, "review_status", label)
        related_sources = [x.strip() for x in (row.get("related_sources") or "").split("|") if x.strip()]
        for source in related_sources:
            valid_url(source, label)
        topics = [x.strip() for x in row["topics"].split("|") if x.strip()]
        topic_categories, topic_subcategories = classify_topics(topics, label)
        # policy_argument 留空就是留空：來源沒有論述段落時，前台顯示「尚未收錄可核實的
        # 政策論述」才是誠實的。先前這裡會用標籤拼出「以A、B為主要政策方向。」填補，
        # 讀者無從分辨那句是程式生成的，違反忠於原文、不推論的規則。
        argument = (row.get("policy_argument") or "").strip()
        proposals = [x.strip() for x in (row.get("concrete_proposals") or "").split("||") if x.strip()]
        statements = [x.strip() for x in (row.get("related_statements") or "").split("||") if x.strip()]
        editor_notes = [x.strip() for x in (row.get("editor_notes") or "").split("||") if x.strip()]
        # public_note 是前台唯一會顯示的本站說明，只用來交代出處：來源頁或官網分類
        # 本身看不出是文化政策時（例如從「教育政策」頁挑出的基隆學），告訴讀者這筆
        # 從哪裡來。本站的刪節、剔除框架詞、收錄範圍與篩選判斷一律留在 editor_notes，
        # 不對外呈現——只收錄文化相關內容是本站的前提，不需要逐筆註記。
        public_note = (row.get("public_note") or "").strip()
        if "||" in public_note:
            raise ValueError(f"{label}: public_note 只能一句，不要用 || 分段")
        if public_note and public_note in editor_notes:
            raise ValueError(f"{label}: public_note 不要與 editor_notes 重複同一句")
        sources = {
            "policy_argument": field_sources(row.get("policy_argument_sources"), row["source_title"], row["source_url"], label),
            "concrete_proposals": field_sources(row.get("concrete_proposal_sources"), row["source_title"], row["source_url"], label),
            "related_statements": field_sources(row.get("related_statement_sources"), row["source_title"], row["source_url"], label),
        }
        records.append({
            "id": row["id"], "city": row["city"], "office": row["office"], "candidate": row["candidate"], "party": row["party"],
            "publish_id": publish_id,
            "review_status": review_status, "editor_notes": editor_notes, "public_note": public_note,
            "policy_title": row.get("policy_title") or "",
            "official_topic": official_topic, "official_subtopic": official_subtopic, "source_outlet": (row.get("source_outlet") or "").strip(),
            "topics": topics, "topic_categories": topic_categories, "topic_subcategories": topic_subcategories,
            "summary": row["summary"], "policy_argument": argument, "concrete_proposals": proposals, "related_statements": statements, "field_sources": sources, "published_date": row["published_date"],
            "source_title": row["source_title"], "source_url": row["source_url"], "related_sources": related_sources, "source_type": row["source_type"], "last_verified": row["last_verified"],
            "proposer_role": row["proposer_role"], "content_nature": row["content_nature"], "role_evidence": row["role_evidence"],
            "office_category": office_category, "current_office": current_office,
            "corrections": [x.strip() for x in row["correction_log"].split("||") if x.strip()]
        })
    if missing_legacy_publish_ids:
        examples = ", ".join(str(index) for index in missing_legacy_publish_ids[:8])
        suffix = "…" if len(missing_legacy_publish_ids) > 8 else ""
        print(
            f"WARNING candidates.csv: {len(missing_legacy_publish_ids)} 筆既有資料尚無 publish_id（資料列 {examples}{suffix}）",
            file=sys.stderr,
        )
    return records

def build_shared_policy_groups():
    records = []
    for index, row in enumerate(rows("shared_policy_groups.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"shared_policy_groups.csv row {index}"
        required(row, ["id", "city", "office", "party", "title", "summary", "published_date", "source_title", "source_url", "last_verified"], label)
        scope = (row.get("scope") or "regional").strip()
        if scope not in {"party", "regional"}:
            raise ValueError(f"{label}: scope must be party or regional")
        if scope == "regional" and not row.get("candidates", "").strip():
            raise ValueError(f"{label}: regional shared policies require candidates")
        valid_date(row["published_date"], label)
        valid_date(row["last_verified"], label)
        valid_url(row["source_url"], label)
        topics = [x.strip() for x in row.get("topics", "").split("|") if x.strip()]
        topic_categories, topic_subcategories = classify_topics(topics, label)
        records.append({
            "id": row["id"], "scope": scope, "city": row["city"], "office": row["office"], "party": row["party"],
            "candidates": [x.strip() for x in row.get("candidates", "").split("||") if x.strip()],
            "title": row["title"], "topics": topics, "topic_categories": topic_categories, "topic_subcategories": topic_subcategories,
            "summary": row["summary"], "concrete_proposals": [x.strip() for x in row.get("concrete_proposals", "").split("||") if x.strip()],
            "published_date": row["published_date"], "source_title": row["source_title"], "source_url": row["source_url"],
            "source_type": row.get("source_type", "共同政見記者會"), "last_verified": row["last_verified"],
            "corrections": [x.strip() for x in row.get("correction_log", "").split("||") if x.strip()]
        })
    return records
def build_local_issues():
    records = []
    for index, row in enumerate(rows("local_cultural_issues.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"local_cultural_issues.csv row {index}"
        required(row, ["id", "city", "title", "issue_type", "summary", "published_date", "source_title", "source_url", "last_verified"], label)
        valid_date(row["published_date"], label)
        valid_date(row["last_verified"], label)
        valid_url(row["source_url"], label)
        topics = [x.strip() for x in row["topics"].split("|") if x.strip()]
        topic_categories, topic_subcategories = classify_topics(topics, label)
        records.append({
            "id": row["id"], "city": row["city"], "title": row["title"], "issue_type": row["issue_type"],
            "topics": topics, "topic_categories": topic_categories, "topic_subcategories": topic_subcategories, "summary": row["summary"],
            "related_actor": row["related_actor"], "published_date": row["published_date"], "source_title": row["source_title"],
            "source_url": row["source_url"], "source_type": row["source_type"], "last_verified": row["last_verified"],
            "corrections": [x.strip() for x in row["correction_log"].split("||") if x.strip()]
        })
    return records

def build_civic_calls():
    records = []
    for index, row in enumerate(rows("civic_policy_calls.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"civic_policy_calls.csv row {index}"
        required(row, ["id", "city", "proposer", "proposer_type", "summary", "requested_action", "published_date", "source_title", "source_url", "last_verified"], label)
        valid_date(row["published_date"], label)
        valid_date(row["last_verified"], label)
        valid_url(row["source_url"], label)
        review_status = (row.get("review_status") or "").strip() or "人工審核"
        valid_choice(review_status, REVIEW_STATUSES, "review_status", label)
        topics = [x.strip() for x in row["topics"].split("|") if x.strip()]
        topic_categories, topic_subcategories = classify_topics(topics, label)
        records.append({
            "id": row["id"], "city": row["city"], "proposer": row["proposer"], "proposer_type": row["proposer_type"],
            "review_status": review_status,
            "topics": topics, "topic_categories": topic_categories, "topic_subcategories": topic_subcategories,
            "summary": row["summary"], "requested_action": row["requested_action"],
            "published_date": row["published_date"], "source_title": row["source_title"], "source_url": row["source_url"],
            "source_type": row["source_type"], "last_verified": row["last_verified"],
            "corrections": [x.strip() for x in row["correction_log"].split("||") if x.strip()]
        })
    return records

def build_fulfillment(candidate_records=None):
    records = []
    # not_checked：本站還沒查，不代表任何關於候選人的判斷。
    # not_assessable：查過了，但政見只寫方向、沒有可驗證的作為。兩者不可混用。
    allowed_statuses = {"fulfilled", "partial", "in_progress", "no_verified_progress", "not_assessable", "not_checked"}
    # pledge_nature 描述政見原文本身的性質，不是查核結果。選填。
    allowed_natures = {"具體措施", "政策方向"}
    governance_ids = {
        record["id"]
        for record in (candidate_records or [])
        if record.get("content_nature") == "公職政績" and record.get("office_category") == "首長"
    }
    for index, row in enumerate(rows("pledge_fulfillment.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"pledge_fulfillment.csv row {index}"
        base_required = ["id", "city", "person", "party", "current_office", "term", "election", "reelection_status", "pledge_source_type", "pledge_title", "pledge_summary", "pledge_date", "pledge_source_title", "pledge_source_url", "responsibility", "status"]
        # 尚未查核時沒有查核結果也沒有查核日期，硬填反而是假資訊。
        if row.get("status", "").strip() != "not_checked":
            base_required += ["evidence_summary", "last_verified"]
        required(row, base_required, label)
        valid_date(row["pledge_date"], label)
        if row["last_verified"].strip():
            valid_date(row["last_verified"], label)
        valid_url(row["pledge_source_url"], label)
        if row["status"] not in allowed_statuses:
            raise ValueError(f"{label}: invalid status")
        nature = (row.get("pledge_nature") or "").strip()
        if nature and nature not in allowed_natures:
            raise ValueError(f"{label}: invalid pledge_nature {nature}")
        # related_records 指向 candidates.csv 的「現任首長施政」紀錄，以 | 分隔。
        related_records = [x.strip() for x in (row.get("related_records") or "").split("|") if x.strip()]
        for related in related_records:
            if related not in governance_ids:
                raise ValueError(f"{label}: related_records {related} 不是 candidates.csv 裡 office_category 為「首長」的公職政績紀錄")
        evidence_url = row.get("evidence_source_url", "").strip()
        if evidence_url:
            valid_url(evidence_url, label)
        # 補充證據每筆為「標題::網址」，多筆以 || 分隔。
        additional_evidence = []
        for item in row.get("additional_evidence", "").split("||"):
            item = item.strip()
            if not item:
                continue
            title, separator, url = item.partition("::")
            if not separator or not title.strip() or not url.strip():
                raise ValueError(f"{label}: additional_evidence must be 標題::網址")
            valid_url(url.strip(), label)
            additional_evidence.append({"title": title.strip(), "url": url.strip()})
        topics = [x.strip() for x in row["topics"].split("|") if x.strip()]
        topic_categories, topic_subcategories = classify_topics(topics, label)
        records.append({
            "id": row["id"], "city": row["city"], "person": row["person"], "party": row["party"],
            "current_office": row["current_office"], "term": row["term"], "election": row["election"],
            "reelection_status": row["reelection_status"],
            "topics": topics, "topic_categories": topic_categories, "topic_subcategories": topic_subcategories,
            "pledge_title": row["pledge_title"], "pledge_summary": row["pledge_summary"], "pledge_date": row["pledge_date"],
            "pledge_source_type": row["pledge_source_type"], "pledge_source_title": row["pledge_source_title"], "pledge_source_url": row["pledge_source_url"],
            "responsibility": row["responsibility"], "status": row["status"],
            "pledge_nature": nature, "related_records": related_records,
            "evidence_summary": row["evidence_summary"],
            "evidence_source_title": row.get("evidence_source_title", ""), "evidence_source_url": evidence_url,
            "additional_evidence": additional_evidence,
            "last_verified": row["last_verified"], "corrections": [x.strip() for x in row["correction_log"].split("||") if x.strip()]
        })
    return records

def build_governments():
    records = []
    for index, row in enumerate(rows("governments.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"governments.csv row {index}"
        required(row, ["id", "city", "year", "methodology", "official_source_title", "official_source_url", "last_verified"], label)
        valid_date(row["last_verified"], label)
        valid_url(row["official_source_url"], label)
        amount_fields = ["cultural_expenditure_budget", "cultural_expenditure_final", "bureau_budget", "bureau_final", "total_budget"]
        amounts = {key: number(row[key].strip(), f"{label} {key}") for key in amount_fields}
        cultural_execution_ratio = ratio(amounts["cultural_expenditure_final"], amounts["cultural_expenditure_budget"])
        bureau_execution_ratio = ratio(amounts["bureau_final"], amounts["bureau_budget"])
        cultural_budget_ratio = ratio(amounts["cultural_expenditure_budget"], amounts["total_budget"])
        bureau_budget_ratio = ratio(amounts["bureau_budget"], amounts["total_budget"])
        bureau_share_of_cultural_budget = ratio(amounts["bureau_budget"], amounts["cultural_expenditure_budget"])
        records.append({
            "id": row["id"], "city": row["city"], "year": int(row["year"]), **amounts,
            **{f"{key}_display": money(value) for key, value in amounts.items()},
            "cultural_execution_ratio": cultural_execution_ratio,
            "bureau_execution_ratio": bureau_execution_ratio,
            "cultural_budget_ratio": cultural_budget_ratio,
            "bureau_budget_ratio": bureau_budget_ratio,
            "bureau_share_of_cultural_budget": bureau_share_of_cultural_budget,
            "cultural_execution_ratio_display": f"{cultural_execution_ratio:.2f}%" if cultural_execution_ratio is not None else "尚待查核",
            "bureau_execution_ratio_display": f"{bureau_execution_ratio:.2f}%" if bureau_execution_ratio is not None else "尚待查核",
            "cultural_budget_ratio_display": f"{cultural_budget_ratio:.2f}%" if cultural_budget_ratio is not None else "尚待查核",
            "bureau_budget_ratio_display": f"{bureau_budget_ratio:.2f}%" if bureau_budget_ratio is not None else "尚待查核",
            "bureau_share_of_cultural_budget_display": f"{bureau_share_of_cultural_budget:.2f}%" if bureau_share_of_cultural_budget is not None else "尚待查核",
            "bureau_scope_note": row["bureau_scope_note"], "methodology": row["methodology"],
            "official_source_title": row["official_source_title"], "official_source_url": row["official_source_url"],
            "key_policies": [x.strip() for x in row["key_policies"].split("|") if x.strip()], "last_verified": row["last_verified"], "notes": row["notes"]
        })
    return records

def build_region_metrics():
    # Tuple, not a set: iteration order decides the JSON key order, so it must be stable across builds.
    numeric_fields = (
        "monuments", "historical_buildings", "memorial_buildings", "settlements", "historical_sites",
        "cultural_landscapes", "archaeological_sites", "antiquities", "traditional_arts", "folklore",
        "oral_traditions", "traditional_knowledge", "cultural_venues_total", "dedicated_arts_venues",
        "museum_art_venues", "memorial_cultural_halls", "galleries", "auditoriums", "theatre_rehearsal_venues",
        "library_data_venues", "statutory_museums", "local_cultural_halls", "arts_events_total",
        "arts_attendance_thousands", "visual_arts_events", "craft_events", "design_events",
        "classical_traditional_music_events", "popular_music_events", "drama_events", "dance_events",
        "folklore_heritage_events", "language_library_events", "festivals", "international_festivals",
        "festival_days", "festival_attendance", "arts_groups", "arts_foundations", "street_performance_venues",
        "street_artists_or_groups", "central_grants_thousand", "local_matching_thousand",
        "community_grants_thousand", "community_matching_thousand", "museum_hall_grants_thousand",
        "museum_hall_matching_thousand",
    )
    records = []
    for index, row in enumerate(rows("region_metrics.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"region_metrics.csv row {index}"
        required(row, ["id", "city", "year", "source_title", "source_url", "last_verified"], label)
        valid_date(row["last_verified"], label)
        valid_url(row["source_url"], label)
        record = {"id": row["id"], "city": row["city"], "year": int(row["year"])}
        for field in numeric_fields:
            value = row.get(field, "").strip()
            if not value:
                record[field] = None
            else:
                parsed = float(value)
                record[field] = int(parsed) if parsed.is_integer() else parsed
        record.update({
            "source_title": row["source_title"], "source_url": row["source_url"],
            "source_files": [x.strip() for x in row.get("source_files", "").split("|") if x.strip()],
            "last_verified": row["last_verified"], "notes": row.get("notes", "")
        })
        records.append(record)
    return records

REGISTERED_OFFICES = {"縣市長", "縣市議員", "縣轄市長"}
CITIES = {
    "臺北市", "新北市", "桃園市", "臺中市", "臺南市", "高雄市", "基隆市", "新竹市", "嘉義市", "新竹縣", "苗栗縣",
    "彰化縣", "南投縣", "雲林縣", "嘉義縣", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "澎湖縣", "金門縣", "連江縣",
}

def build_registered_candidates():
    """中選會登記名冊（scripts/import_cec_registrations.py 產生），用於計算各縣市參選人數。"""
    records, sources = [], []
    for index, row in enumerate(rows("registered_candidates.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"registered_candidates.csv row {index}"
        required(row, ["city", "office", "district", "candidate", "party", "registered_date", "source_title", "source_url", "as_of"], label)
        if row["city"] not in CITIES:
            raise ValueError(f"{label}: unknown city {row['city']}")
        if row["office"] not in REGISTERED_OFFICES:
            raise ValueError(f"{label}: office must be one of {', '.join(sorted(REGISTERED_OFFICES))}")
        if row.get("incumbent", "") not in {"", "是"}:
            raise ValueError(f"{label}: incumbent must be blank or 是")
        if row.get("incumbent") == "是" and row["office"] != "縣市長":
            raise ValueError(f"{label}: incumbent may only be 是 for 縣市長")
        valid_date(row["registered_date"], label)
        valid_date(row["as_of"], label)
        valid_url(row["source_url"], label)
        # 縣轄市長取自另一份公告（鄉鎮市長登記彙總表），製表日期與四合一的審定公告不同，
        # 所以來源改為依職務各自一份，不再要求全表一致。
        source = {"offices": row["office"], "title": row["source_title"], "url": row["source_url"], "as_of": row["as_of"]}
        same_office = [item for item in sources if item["offices"] == row["office"]]
        if same_office and same_office[0] != source:
            raise ValueError(f"{label}: 同一職務的所有列必須共用同一個來源與 as_of")
        if not same_office:
            sources.append(source)
        records.append({
            "city": row["city"], "office": row["office"], "district": row["district"], "candidate": row["candidate"],
            "party": row["party"], "registered_date": row["registered_date"],
            "incumbent": row.get("incumbent", ""),
        })
    # 來源只在檔案層級記錄，避免前台資料過大；依職務各一份
    return records, sources

def build_ballot_numbers(registered):
    records, sources, seen_numbers = [], [], set()
    roster = {(r["city"], r["office"], r["district"], r["candidate"]) for r in registered}
    covered = set()
    for index, row in enumerate(rows("ballot_numbers.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"ballot_numbers.csv row {index}"
        required(row, ["city", "office", "district", "candidate", "ballot_number", "ballot_source_title", "ballot_source_url", "ballot_as_of"], label)
        if row["office"] not in {"縣市長", "縣市議員"}:
            raise ValueError(f"{label}: office must be 縣市長 or 縣市議員")
        if not row["ballot_number"].isdigit() or int(row["ballot_number"]) <= 0:
            raise ValueError(f"{label}: ballot_number must be a positive integer")
        valid_date(row["ballot_as_of"], label)
        url = row["ballot_source_url"]
        allowed_ballot_origins = ("https://web.cec.gov.tw/", "https://eebulletin.cec.gov.tw/")
        if not url.startswith(allowed_ballot_origins) or url.rstrip("/") in {origin.rstrip("/") for origin in allowed_ballot_origins}:
            raise ValueError(f"{label}: ballot_source_url must be an actual CEC announcement, attachment or election bulletin URL")
        identity = (row["city"], row["office"], row["district"], row["candidate"])
        if identity not in roster:
            raise ValueError(f"{label}: candidate not found in registered_candidates.csv")
        number_key = (*identity[:3], int(row["ballot_number"]))
        if number_key in seen_numbers:
            raise ValueError(f"{label}: duplicate ballot number in the same district")
        seen_numbers.add(number_key); covered.add(identity)
        source = {"title": row["ballot_source_title"], "url": url, "as_of": row["ballot_as_of"]}
        if source not in sources: sources.append(source)
        records.append({"city": row["city"], "office": row["office"], "district": row["district"], "candidate": row["candidate"], "ballot_number": int(row["ballot_number"]), "source_id": None, "_source": source})
    for i, source in enumerate(sources, 1):
        for record in records:
            if record["_source"] == source: record["source_id"] = f"S{i}"
        source["id"] = f"S{i}"
    for record in records: record.pop("_source")
    target = {key for key in roster if key[1] in {"縣市長", "縣市議員"}}
    missing = target - covered
    if missing:
        print(f"WARNING ballot_numbers.csv: {len(missing)} 位縣市長／縣市議員尚未取得號次", file=sys.stderr)
    return records, sources

def build_election_results(registered, districts):
    """獨立當選名單；身分必須精確對上名冊，不猜測姓名或當選狀態。"""
    records, sources, seen = [], [], set()
    roster = {(r["city"], r["office"], r["district"], r["candidate"]): r for r in registered}
    for index, row in enumerate(rows("election_results.csv"), start=2):
        if not any(row.values()):
            continue
        label = f"election_results.csv row {index}"
        required(row, ["city", "office", "district", "candidate", "party", "votes", "result_status", "result_source_title", "result_source_url", "result_as_of"], label)
        if row["office"] not in {"縣市長", "縣市議員", "縣轄市長"}:
            raise ValueError(f"{label}: unsupported office")
        if not re.fullmatch(r"[0-9]+", row["votes"]) or int(row["votes"]) <= 0:
            raise ValueError(f"{label}: votes must be a positive integer")
        if row["result_status"] not in {"開票結果", "公告當選"}:
            raise ValueError(f"{label}: result_status must be 開票結果 or 公告當選")
        valid_date(row["result_as_of"], label)
        date.fromisoformat(row["result_as_of"])
        url = row["result_source_url"]
        parsed = urlparse(url)
        if parsed.scheme != "https" or parsed.netloc not in {"web.cec.gov.tw", "vote.cec.gov.tw"} or parsed.path in {"", "/"}:
            raise ValueError(f"{label}: result_source_url must be an actual CEC result or announcement URL")
        identity = (row["city"], row["office"], row["district"], row["candidate"])
        if identity not in roster:
            similar = [r["candidate"] for key, r in roster.items() if key[:3] == identity[:3] and same_candidate(key[3], identity[3])]
            if similar:
                report_warnings([f"{label}: 姓名寫法不同；名冊為 {similar}，須人工核對，不能自動配對"])
            raise ValueError(f"{label}: candidate not found in registered_candidates.csv: {identity}")
        person = (row["city"], row["office"], row["candidate"])
        if person in seen:
            raise ValueError(f"{label}: duplicate elected candidate")
        seen.add(person)
        # 名冊原始「無」統一輸出為前台既定的「無黨籍」。
        expected_party = "無黨籍" if roster[identity]["party"] == "無" else roster[identity]["party"]
        if row["party"] != expected_party:
            raise ValueError(f"{label}: party differs from registered_candidates.csv")
        source = {"title": row["result_source_title"], "url": url, "as_of": row["result_as_of"]}
        if source not in sources:
            sources.append(source)
        record = {field: row[field] for field in ("city", "office", "district", "candidate", "party", "result_status")}
        record.update(votes=int(row["votes"]), source_id=f"S{sources.index(source) + 1}")
        records.append(record)
    for index, source in enumerate(sources, 1):
        source["id"] = f"S{index}"
    # 驗票中的雲林、花蓮暫不列入完整性檢查；不能將缺資料當作落選。
    skipped = {"雲林縣", "花蓮縣"}
    expected = {}
    for r in registered:
        if r["city"] not in skipped and r["office"] in {"縣市長", "縣轄市長"}:
            expected[(r["city"], r["office"], r["district"])] = 1
    for d in districts:
        if d["city"] not in skipped:
            expected[(d["city"], "縣市議員", d["district"])] = d["seats"]
    counts = {}
    for r in records:
        key = (r["city"], r["office"], r["district"])
        counts[key] = counts.get(key, 0) + 1
    report_warnings([f"election_results.csv: {'／'.join(key)} 當選名單 {counts.get(key, 0)} 人，應選 {seats} 人（待補或待查）"
                     for key, seats in expected.items() if counts.get(key, 0) != seats])
    return records, sources


DISTRICT_TYPES = {"區域", "平地原住民", "山地原住民"}
ELECTION_DISTRICTS_CONFIG = ROOT / "config" / "election_districts.csv"

def build_election_districts(registered):
    """中選會選舉區劃分公告（scripts/import_cec_districts.py 產生）。

    區域選舉區帶鄉鎮市區（新竹市與新竹縣竹北市是村里）清單；原住民選舉區涵蓋全縣市或
    跨多個鄉鎮市區，與區域選舉區重疊，只保留公告原文的範圍敘述。
    """
    records, sources = [], []
    with ELECTION_DISTRICTS_CONFIG.open(encoding="utf-8-sig", newline="") as handle:
        for index, row in enumerate(csv.DictReader(handle), start=2):
            if not any(row.values()):
                continue
            label = f"config/election_districts.csv row {index}"
            required(row, ["city", "district", "district_type", "scope", "seats", "source_title", "source_url", "as_of"], label)
            if row["city"] not in CITIES:
                raise ValueError(f"{label}: unknown city {row['city']}")
            if row["district_type"] not in DISTRICT_TYPES:
                raise ValueError(f"{label}: district_type must be one of {', '.join(sorted(DISTRICT_TYPES))}")
            if not row["district"].startswith(row["city"]):
                raise ValueError(f"{label}: district {row['district']} must start with {row['city']}")
            if not row["seats"].isdigit():
                raise ValueError(f"{label}: seats must be a number")
            valid_date(row["as_of"], label)
            valid_url(row["source_url"], label)
            source = {"title": row["source_title"], "url": row["source_url"], "as_of": row["as_of"]}
            if sources and source not in sources:
                raise ValueError(f"{label}: all rows must share one source and as_of date")
            sources = sources or [source]
            records.append({
                "city": row["city"], "district": row["district"], "district_type": row["district_type"],
                "scope": row["scope"], "scope_prefix": row.get("scope_prefix", ""),
                "units": [unit for unit in row.get("units", "").split("|") if unit],
                "unit_level": row.get("unit_level", ""), "seats": int(row["seats"]),
            })
    # 選舉區名稱必須與候選人名冊一致，否則前台查不到候選人的選區
    listed = {record["district"] for record in records}
    registered_districts = {row["district"] for row in registered if row["office"] == "縣市議員"}
    missing = registered_districts - listed
    if missing:
        raise ValueError(f"config/election_districts.csv 缺少名冊中的選舉區：{'、'.join(sorted(missing))}")
    return records, (sources[0] if sources else None)

def same_candidate(registered_name, name):
    """中選會名冊可能在姓名後附原住民族傳統名字（例：林筱薇IcyangTamana），與 map.js 的比對規則一致。"""
    return registered_name == name or registered_name.startswith(name)

def normal_party(party):
    return "無黨籍" if party.strip() in {"", "無", "無黨籍"} else party.strip()

def check_against_registration(candidates, shared_groups, registered):
    """候選人資料與中選會登記名冊交叉檢查。

    錯誤（停止建置）：縣市或職務寫法不在清單內、政黨與中選會「推薦之政黨」不符。
    警告（照常建置）：名冊中找不到該候選人，或比對到多人。
    """
    errors, warnings = [], []
    roster = {}
    for record in registered:
        roster.setdefault((record["city"], record["office"]), []).append(record)
    people = [(f"candidates.csv {c['id']}", c["city"], c["office"], c["candidate"], c["party"]) for c in candidates]
    for group in shared_groups:
        if group["scope"] == "party":
            continue
        people += [(f"shared_policy_groups.csv {group['id']}", group["city"], group["office"], name, group["party"]) for name in group["candidates"]]
    checked = set()
    for label, city, office, name, party in people:
        if city not in CITIES:
            errors.append(f"{label}: 縣市「{city}」不是 22 縣市的標準寫法（例：臺北市，不是台北市）")
            continue
        if office not in REGISTERED_OFFICES:
            errors.append(f"{label}: 職務「{office}」必須是 縣市長、縣市議員 或 縣轄市長")
            continue
        if (city, office, name, party) in checked:
            continue
        checked.add((city, office, name, party))
        matches = [r for r in roster.get((city, office), []) if same_candidate(r["candidate"], name)]
        if not matches:
            warnings.append(f"{label}: {city}{office}「{name}」不在中選會登記名冊中，請確認姓名寫法或是否已登記參選")
        elif len(matches) > 1:
            warnings.append(f"{label}: {city}{office}「{name}」在名冊中比對到 {len(matches)} 人（{'、'.join(m['candidate'] for m in matches)}），請改用完整姓名")
        elif normal_party(matches[0]["party"]) != normal_party(party):
            errors.append(f"{label}: {city}{office}「{name}」政黨填「{party}」，中選會推薦之政黨為「{matches[0]['party']}」；政黨以中選會為準（未推薦請填 無黨籍）")
    return errors, warnings

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")

def build_party_colors(candidates, shared_groups):
    """讀 config/party_colors.json，檢查色碼，並對沒有政黨色的政黨發出警告。"""
    config = json.loads((ROOT / "config" / "party_colors.json").read_text(encoding="utf-8"))
    parties, other = config["parties"], config["_other"]
    for name, item in [*parties.items(), ("_other", other)]:
        for field in ("color", "outline"):
            if field in item and not HEX_RE.match(item[field]):
                raise ValueError(f"config/party_colors.json {name}: {field} must be #RRGGBB")
        if not item.get("short"):
            raise ValueError(f"config/party_colors.json {name}: missing short")
    used = {c["party"] for c in candidates} | {g["party"] for g in shared_groups if g["scope"] == "regional"}
    warnings = [f"政黨「{party}」沒有設定政黨色，地圖會顯示為「{other['short']}」；請確認公認色後補進 config/party_colors.json"
                for party in sorted(used - parties.keys())]
    return {"parties": parties, "other": other}, warnings

def report_warnings(warnings):
    for message in warnings:
        # 在 GitHub Actions 中以 annotation 顯示，本機則印出到標準錯誤
        print(f"::warning title=資料檢查::{message}" if os.environ.get("GITHUB_ACTIONS") else f"WARNING {message}", file=sys.stderr)

def build_central_finance():
    records = rows("central_finance.csv")
    for row in records:
        for key in ("year", "cultural_expenditure_budget", "cultural_expenditure_final", "total_budget"):
            row[key] = int(row[key])
            if row[key] <= 0:
                raise ValueError(f"central_finance.csv: {key} 應為正整數")
        if urlparse(row["source_url"]).hostname != "stat.moc.gov.tw":
            raise ValueError("central_finance.csv: 缺少文化統計來源")
    records.sort(key=lambda row: row["year"])
    years = [row["year"] for row in records]
    if not years or years != list(range(2008, years[-1] + 1)) or years[-1] < 2024:
        raise ValueError("central_finance.csv: 年度缺漏或重複")
    return records


TAICCA_PDF_HOST = "taicca.s3.ap-northeast-1.amazonaws.com"


def build_policy_reports():
    records = rows("policy_reports.csv")
    seen = set()
    for row in records:
        if not row["title"] or row["title"] in seen:
            raise ValueError("policy_reports.csv: 報告名稱空白或重複")
        seen.add(row["title"])
        conference = row["series"] in ("全國文化會議", "文化政策白皮書")
        if not conference and row["series"] not in ("文化幣", "消費趨勢調查", "文創產業年報"):
            raise ValueError(f"未知報告系列：{row['series']}")
        if conference and not row["edition"]:
            raise ValueError(f"會議或白皮書缺少年份：{row['title']}")
        if row["published_date"]:
            date.fromisoformat(row["published_date"])
        for key in ("source_url", "report_url"):
            if key == "report_url" and not row[key]:
                continue
            url = urlparse(row[key])
            allowed = {"twcp.moc.gov.tw", "taicca.tw", "www.taicca.tw", "research.taicca.tw"}
            if key == "report_url" and row["series"] in ("消費趨勢調查", "文創產業年報") and url.path.endswith(".pdf"):
                allowed.add(TAICCA_PDF_HOST)
            if conference:
                allowed = {"themefile.culture.tw", "file.moc.gov.tw", "library.lym.gov.tw"}
                # 全國大會手冊由主辦方透過 Drive 提供，僅接受已核對的檔案。
                if url.path == "/file/d/1Wr5pFcufhEZ68nx-aUOf0-L4cNRvIgFa/view":
                    allowed.add("drive.google.com")
            if url.scheme != "https" or url.hostname not in allowed:
                raise ValueError(f"policy_reports.csv: 非官方連結 {row[key]}")
    return records


def build_research():
    # Every published indicator retains a link to its source, including the table page.
    specs = {
        "research_metrics": "series metric period label",
        "coin_guides": "year",
        "participation_metrics": "year metric group",
        "participation_reports": "year",
        "regional_indicators": "city year metric",
        "cpme_articles": "url",
        "local_finance_totals": "year",
    }
    output = {}
    for name, key in specs.items():
        seen = set()
        output[name] = records = rows(name + ".csv")
        if not records:
            raise ValueError(f"{name} 缺少資料")
        for number, row in enumerate(records, 2):
            where = f"{name}:{number}"
            identity = tuple(row[k] for k in key.split())
            if identity in seen or any(not v for k, v in row.items() if k != "doi"):
                raise ValueError(f"{where} 欄位空白或指標重複")
            seen.add(identity)
            for k, v in row.items():
                if k.endswith("url"):
                    url = urlparse(v)
                    if url.scheme != "https" or url.hostname not in {
                        "tacps.tw", "stat.moc.gov.tw", "twcp.moc.gov.tw", "www.ris.gov.tw",
                        "taicca.tw", "www.taicca.tw", "research.taicca.tw", TAICCA_PDF_HOST
                    }:
                        raise ValueError(f"{where} 來源非核准網站")
            if "value" in row:
                value = row["value"] = float(row["value"])
                if not math.isfinite(value) or value < 0 or (row["unit"] == "%" and value > 100):
                    raise ValueError(f"{where} 統計值不合理")
    # 縣市合併前（2008–2010 年）只有地方合計；2011 年起由 governments.csv 加總。
    for row in output["local_finance_totals"]:
        for key in ("year", "city_count", "cultural_expenditure_budget", "cultural_expenditure_final", "total_budget"):
            row[key] = int(row[key])
        if row["city_count"] != 25 or not 0 < row["cultural_expenditure_budget"] < row["total_budget"] or row["cultural_expenditure_final"] <= 0:
            raise ValueError(f"local_finance_totals.csv: {row['year']} 年數字不合理")
    if [row["year"] for row in output["local_finance_totals"]] != [2008, 2009, 2010]:
        raise ValueError("local_finance_totals.csv: 年度應為 2008–2010")
    paid = [r["value"] for r in output["research_metrics"]
            if r["series"] == "消費趨勢調查" and r["period"] == "2025" and r["metric"] == "付費閱聽族群"]
    if len(paid) != 4 or sum(paid) != 100:
        raise ValueError("2025 年付費閱聽族群應有四組且合計 100%")
    population = [r for r in output["regional_indicators"] if r["metric"] == "年底人口" and r["year"] == "2024"]
    by_city = {r["city"]: r["value"] for r in population}
    national = by_city.pop("全國")
    if set(by_city) != {r["city"] for r in rows("region_metrics.csv")} or sum(by_city.values()) != national or min(by_city.values()) <= 0:
        raise ValueError("縣市人口未齊或與全國加總不一致")
    for r in rows("policy_reports.csv"):
        if r["series"] == "文化幣":
            uptake = {x["label"]: x["value"] for x in output["research_metrics"]
                      if x["period"] == r["edition"] + " " + r["period"] and x["metric"] == "領用概況"}
            if not uptake.get("符合資格") or abs(uptake["已領取"] * 100 / uptake["符合資格"] - uptake["領取率"]) > 0.005:
                raise ValueError(f"文化幣人數與領取率不符 {r['title']}")
            parts = [x for x in output["research_metrics"] if x["metric"] == "消費類別占比"
                     and x["period"] == r["edition"] + " " + r["period"]]
            if len(parts) != 7 or abs(sum(x["value"] for x in parts) - 100) > 0.05:
                raise ValueError(f"{r['title']} 類別未齊或占比合計有誤")
    return output


def build_observatory():
    specs = {
        "budget_books": ("book_id", "category agency year document pages sha256 source_url file_url"),
        "institution_amounts": ("agency scope year", "thousand book_id page source_url"),
        "conference_tracking": ("record_id", "edition stage record_type topic source_no pdf_pages text response_column_label document source_url"),
        "resource_history": ("city year", "budget venues events attendance_thousand budget_url venues_url events_url"),
        "participation_frequency": ("activity year", "period value unit table source_url"),
    }
    hosts = set(("www.moc.gov.tw file.moc.gov.tw www.ncfta.gov.tw www.nmp.gov.tw www.nmtl.gov.tw "
                 "www.ntmofa.gov.tw www.bamid.gov.tw www.nhrm.gov.tw www.ntm.gov.tw www.nmth.gov.tw "
                 "www.ntcri.gov.tw tcdbdata.ntcri.gov.tw www.npac-ntch.org npac-www-file.npac-ntch.org "
                 "mpfroc.org clab.org.tw cms.clab.org.tw www.tfaf.org.tw themefile.culture.tw "
                 "stat.moc.gov.tw www.ris.gov.tw www.boch.gov.tw").split())
    data = {}
    for name, (identity, required) in specs.items():
        data[name] = records = rows(name + ".csv")
        seen = set()
        if not records:
            raise ValueError(name)
        for i, r in enumerate(records, 2):
            key = tuple(r[k] for k in identity.split())
            if not all(key) or key in seen or not all(r[k] for k in required.split()):
                raise ValueError(f"{name}:{i} 重複或缺少欄位")
            seen.add(key)
            for k, v in r.items():
                if k.endswith("_url") and v:
                    u = urlparse(v)
                    if u.scheme not in ("https", "http") or u.netloc not in hosts:
                        raise ValueError(f"{name}:{i} 非核准來源 {u.hostname}")
                if k in ("pages", "page", "year", "value", "budget", "venues", "events", "attendance_thousand", "thousand"):
                    if not 0 <= float(v) < 1e13:
                        raise ValueError(f"{name}:{i} 數值異常")
    books = {r["book_id"]: r for r in data["budget_books"]}
    for key, book in books.items():
        if len(book["sha256"]) != 64 or not book["sha256"].startswith(key):
            raise ValueError(key)
    for r in data["institution_amounts"]:
        b = books[r["book_id"]]
        if not 1 <= int(r["page"]) <= int(b["pages"]) or r["source_url"] != b["file_url"] + "#page=" + r["page"]:
            raise ValueError(r["agency"])
    # 2023 年決算分項合計較原書總計多 1 千元，保留原列值。
    # 2021 年以前文學館、臺史博，2018 年以前人權館的經費含在文化部本部，另列範圍、不重複加總。
    included = "主管歲出預算（含於文化部）"
    for year in range(2016, 2024):
        by_scope = {s: {r["agency"] for r in data["institution_amounts"] if r["scope"] == s and int(r["year"]) == year}
                    for s in ("主管歲出預算", included)}
        if len(by_scope["主管歲出預算"]) + len(by_scope[included]) != 11 or by_scope["主管歲出預算"] & by_scope[included]:
            raise ValueError(f"{year} 主管歲出預算機關未齊或重複")
    for scope, totals in [("主管歲出預算", {2024: 25918353, 2025: 27904821, 2026: 26252879}),
                          ("一般性補助款（主管歲出外）", {2026: 2386843}),
                          ("主管歲出決算", {2021: 17413154, 2022: 17401424, 2023: 20718135, 2024: 25689621})]:
        for year, total in totals.items():
            items = [int(r["thousand"]) for r in data["institution_amounts"]
                     if r["scope"] == scope and int(r["year"]) == year]
            if len(items) != (3 if scope.startswith("一般性") else 11) or sum(items) != total:
                raise ValueError(f"{year} {scope} 未平衡")
    replies = {r["record_id"]: r for r in data["conference_tracking"]}
    for key, r in replies.items():
        parent = replies[r["response_shared_with"] or key]
        if not parent["response_full"] or parent["document"] != r["document"]:
            raise ValueError(key)
    local = {(r["city"], r["year"]): r for r in rows("governments.csv")}
    for r in data["resource_history"]:
        if local[r["city"], r["year"]]["cultural_expenditure_budget"] != r["budget"]:
            raise ValueError(r["city"])
        if r["population"]:
            if not r["population_url"] or round(int(r["budget"]) / int(r["population"]), 2) != float(r["per_capita"]):
                raise ValueError(r["city"])
        elif r["per_capita"] or r["population_url"]:
            raise ValueError(r["city"])
    for year, total in enumerate([23561236, 23375314, 23264640, 23420442, 23400220], 2020):
        values = [int(r["population"]) for r in data["resource_history"] if int(r["year"]) == year]
        if len(values) != 22 or sum(values) != total:
            raise ValueError(f"{year} 年底人口")
    for r in data["participation_frequency"]:
        year = int(r["year"])
        if year == 2022 or r["period"] != f"{year}–{year+1}" or r["unit"] not in ("小時／週", "次／年"):
            raise ValueError(r["period"])
    return data



POLICY_TOPICS = ["文化資產保存", "博物館與地方文化館", "文化場館建設", "地方文化與社區營造", "文化平權與多元文化",
                 "國家語言", "藝文體驗與文化幣", "藝術創作與人才", "臺灣藝術史", "藝文工作者權益", "出版與文學",
                 "影視與流行音樂", "公共媒體", "文創產業與投資", "文化科技", "國際交流", "兩岸交流",
                 "人權與轉型正義", "傳統藝術與工藝", "永續與企業贊助", "文化法規與跨部會合作"]
# 會議常談、但施政計畫沒有對應的議題
CONFERENCE_TOPICS = ["公民參與與資訊公開", "預算與補助制度", "文化行政與中介組織"]


def check_topics(where, value, allowed, limit=None):
    topics = value.split("|") if value else []
    if set(topics) - set(allowed) or len(set(topics)) != len(topics) or (limit and len(topics) > limit):
        raise ValueError(f"{where} 議題不在清單內或重複：{value}")
    return topics


def check_official_page(where, row):
    url = urlparse(row["source_url"])
    if url.scheme != "https" or url.hostname not in {"file.moc.gov.tw", "www.moc.gov.tw", "themefile.culture.tw", "www.bamid.gov.tw",
                                                     "www.ncfta.gov.tw", "www.nhrm.gov.tw", "www.nmp.gov.tw", "www.nmth.gov.tw",
                                                     "www.nmtl.gov.tw", "www.ntcri.gov.tw", "www.ntm.gov.tw", "www.ntmofa.gov.tw",
                                                     "ws.dgbas.gov.tw"}:
        raise ValueError(f"{where} 非核准來源 {url.hostname}")
    if int(row["page"]) < 1 or url.fragment != "page=" + row["page"]:
        raise ValueError(f"{where} 頁碼與連結不符")


def build_policy_plans():
    goals, budget = rows("policy_plans.csv"), rows("plan_budgets.csv")
    for number, r in enumerate(goals, 2):
        where = f"policy_plans.csv:{number}"
        if not (r["year"] and r["text"] and r["item_no"]) or r["level"] not in ("主要目標", "工作項目") or r["is_draft"] not in ("", "是"):
            raise ValueError(f"{where} 缺少欄位或層級有誤")
        check_topics(where, r["topics"], POLICY_TOPICS + ["行政管理", "（未點名議題）"])
        for line in filter(None, r["mentions"].split("\n")):
            if line.partition("：")[0] not in POLICY_TOPICS:
                raise ValueError(f"{where} 提到的議題不在清單內：{line[:20]}")
        check_official_page(where, r)
    for number, r in enumerate(budget, 2):
        where = f"plan_budgets.csv:{number}"
        if not (r["agency"] and r["item"]) or int(r["thousand"]) < 0 or not check_topics(where, r["topics"], POLICY_TOPICS + ["行政管理"]):
            raise ValueError(f"{where} 缺少欄位或金額有誤")
        check_official_page(where, r)
    for year in {r["year"] for r in budget}:
        total = sum(int(r["thousand"]) for r in rows("institution_amounts.csv") if r["scope"] in ("主管歲出預算", "一般性補助款（主管歲出外）") and r["year"] == year)
        if sum(int(r["thousand"]) for r in budget if r["year"] == year) != total:
            raise ValueError(f"plan_budgets.csv: {year} 年合計與主管歲出預算加一般性補助款不符")
    return {"goals": goals, "budget": budget, "topics": POLICY_TOPICS, **build_grants(), "fund": build_culture_fund()}


GRANT_TOPICS = set(POLICY_TOPICS) - {"國家語言", "藝文體驗與文化幣"} | {"國家語言與人文推廣", "文化論壇"}


def build_grants():
    # 只收縣市政府、行政法人、財團法人三類；給民間團體與個人的補助年度還不完整，不放。
    books = {r["book_id"]: r for r in rows("budget_books.csv")}
    grants, special = rows("subsidy_recipients.csv"), rows("special_budget_recipients.csv")
    groups = {"直轄市政府", "縣市政府", "行政法人", "財團法人"}
    for number, r in enumerate(grants, 2):
        where = f"subsidy_recipients.csv:{number}"
        book = books[r["book_id"]]
        if r["category"] not in groups or not (r["agency"] and r["item"]) or int(r["thousand"]) <= 0:
            raise ValueError(f"{where} 缺少欄位、類別或金額有誤")
        if r["category"].endswith("法人") != bool(r["recipient"]):
            raise ValueError(f"{where} 法人要寫名稱，縣市政府不寫")
        if r["category"].endswith("政府") and r["topic"] not in GRANT_TOPICS:
            raise ValueError(f"{where} 業務不在清單內：{r['topic']}")
        if (book["agency"], book["year"]) != (r["agency"], r["year"]) or not 1 <= int(r["page"]) <= int(book["pages"]) \
                or r["source_url"] != book["file_url"] + "#page=" + r["page"]:
            raise ValueError(f"{where} 與預算書書目不符")
    for names, start, total in (({"直轄市政府", "縣市政府"}, 2013, 25146194), ({"行政法人"}, 2015, 27976867), ({"財團法人"}, 2013, 39689530)):
        chosen = [r for r in grants if r["category"] in names]
        years = {int(r["year"]) for r in chosen}
        # 總額只鎖 2026 年以前已核對的資料，之後的年度可以直接往下加
        if years != set(range(start, max(years) + 1)) or max(years) < 2026 or sum(int(r["thousand"]) for r in chosen if int(r["year"]) <= 2026) != total:
            raise ValueError(f"subsidy_recipients.csv: {names} 年度缺漏或合計不符")
    for number, r in enumerate(special, 2):
        where = f"special_budget_recipients.csv:{number}"
        if not all(r[k] for k in ("special_budget", "period", "agency", "item", "category")) or int(r["thousand"]) <= 0:
            raise ValueError(f"{where} 缺少欄位或金額有誤")
        check_official_page(where, r)
    for r in grants:
        del r["book_id"]
    return {"grants": grants, "special": special}


CIVIL = "民間、學校與其他"
CORPORATIONS = "公設財團法人與行政法人"
SUBSIDY_GROUPS = {"縣市政府": "縣市政府", "公設財團法人": CORPORATIONS, "行政法人": CORPORATIONS,
                  **dict.fromkeys(("公司與工作室", "民間團體", "民間基金會", "個人", "學校", "未能歸類"), CIVIL)}
SUBSIDY_FIELDS = {"影視與流行音樂", "表演與視覺藝術", "文化資產", "文化創意產業", "社區營造與博物館", "人文、出版與文學", "傳統藝術與工藝",
                  "國際與兩岸交流", "人權與綜合規劃", "數位建設與數位文創", "場館與文化生活圈建設", "原表沒寫科目", "其他"}


def build_subsidy():
    summary, official, relief, basis = (rows(f"subsidy_{n}.csv") for n in ("summary", "official", "relief", "basis"))
    groups, amounts, seen = defaultdict(set), Counter(), set()
    for number, r in enumerate(summary, 2):
        where, year = f"subsidy_summary.csv:{number}", int(r["year"])
        key = tuple(r[k] for k in ("year", "fund", "recipient", "unit", "field"))
        allowed = SUBSIDY_GROUPS if r["fund"] == "一般補助" else {"縣市政府", "機構、團體與個人"}
        if key in seen:
            raise ValueError(f"{where} 重複")
        if r["fund"] not in ("一般補助", "前瞻") or r["recipient"] not in allowed or r["field"] not in SUBSIDY_FIELDS:
            raise ValueError(f"{where} 經費、對象或業務不在清單內：{r['fund']}／{r['recipient']}／{r['field']}")
        seen.add(key)
        r["thousand"] = int(r["thousand"])
        if r["fund"] == "一般補助":
            group = SUBSIDY_GROUPS[r["recipient"]]
            groups[year].add(group)
            amounts[group, year, r["field"] == "原表沒寫科目"] += r["thousand"]
    for year, names in groups.items():
        for group in names:
            match = [b for b in basis if b["group"] == group and int(b["from"]) <= year <= int(b["to"] or year)]
            if len(match) != 1:
                raise ValueError(f"subsidy_basis.csv: {group} {year} 年要剛好對到一列")
            if (match[0]["field_known"] == "N") != (amounts[group, year, True] > amounts[group, year, False]):
                raise ValueError(f"subsidy_basis.csv: {group} {year} 年 field_known 和資料不符（過半沒寫科目填 N）")
    if len({(r["year"], r["measure"], r["recipient"]) for r in official}) != len(official):
        raise ValueError("subsidy_official.csv: 項目重複")
    for number, r in enumerate(official, 2):
        if r["measure"] not in {"公務預算", "前瞻基礎建設", "紓困振興", "文化部決算"} or int(r["thousand"]) < 0:
            raise ValueError(f"subsidy_official.csv:{number} 項目或金額有誤")
    for number, r in enumerate(relief, 2):
        if int(r["count"]) <= 0 or r["count_unit"] not in ("人", "件") or not (r["thousand"] or r["amount_note"]):
            raise ValueError(f"subsidy_relief.csv:{number} 核定數或金額有誤")
    for r in official + relief:
        if urlparse(r["source_url"]).hostname not in {"stat.moc.gov.tw", "www.moc.gov.tw"} or not r["source_url"].startswith("https://"):
            raise ValueError(f"補助統計來源不是文化部網站：{r['source_url']}")
    # 三類對象都有資料的年度才上網站
    whole = {year for year, names in groups.items() if len(names) == 3}
    return {"subsidyData": {
        "rows": [[int(r["year"]), r["recipient"], r["unit"], r["field"], r["thousand"]] for r in summary if r["fund"] == "一般補助" and int(r["year"]) in whole],
        "forward": [[int(r["year"]), r["recipient"], r["field"], r["thousand"]] for r in summary if r["fund"] == "前瞻"],
        "official": official, "relief": relief, "basis": basis}}


def build_culture_fund():
    records = rows("culture_fund.csv")
    amounts = {(r["year"], r["basis"], r["item"]): float(r["thousand"]) for r in records}
    if len(amounts) != len(records):
        raise ValueError("culture_fund.csv: 項目重複")
    for number, r in enumerate(records, 2):
        check_official_page(f"culture_fund.csv:{number}", r)
    for year, basis in {(r["year"], r["basis"]) for r in records}:
        get = lambda item: amounts[year, basis, item]
        parts = lambda item: sum(v for (y, b, i), v in amounts.items() if (y, b) == (year, basis) and i.startswith(item + "／"))
        gaps = (parts("基金來源") - get("基金來源"), parts("基金用途") - get("基金用途"),
                get("基金來源") - get("基金用途") - get("本期賸餘（短絀）"),
                get("期初基金餘額") + get("本期賸餘（短絀）") - get("期末基金餘額"))
        if max(map(abs, gaps)) > 0.01:
            raise ValueError(f"culture_fund.csv: {year} {basis} 收支不平衡 {gaps}")
    return records


def build_whitepaper():
    items, progress = rows("whitepaper_strategies.csv"), rows("whitepaper_progress.csv")
    strategies = [r for r in items if r["level"] == "策略"]
    keys = [(r["chapter"], r["section"]) for r in strategies]
    if len(keys) != 42 or len(set(keys)) != 42 or {(r["chapter"], r["section"]) for r in items} != set(keys) \
            or {(r["chapter"], r["section"]) for r in progress} != set(keys):
        raise ValueError("白皮書應有 42 項策略，且每項都要有 2022 年的回報")
    for number, r in enumerate(items, 2):
        if r["level"] not in ("策略", "方案") or int(r["page"]) < 1 or (r["level"] == "方案" and not r["text"]):
            raise ValueError(f"whitepaper_strategies.csv:{number} 缺少欄位")
    for number, r in enumerate(progress, 2):
        if not (r["measure"] and r["status_2022"]):
            raise ValueError(f"whitepaper_progress.csv:{number} 缺少欄位")
        check_official_page(f"whitepaper_progress.csv:{number}", r)
    by_key = lambda records, key: [r for r in records if (r["chapter"], r["section"]) == key]
    pick = lambda records, *fields: [{k: r[k] for k in fields} for r in records]
    return [{"chapter": c, "section": s,
             "items": [r for r in pick(by_key(items, (c, s)), "level", "item_no", "title", "text", "page") if r["text"]],
             "progress": pick(by_key(progress, (c, s)), "measure", "status_2022", "page", "source_url")} for c, s in keys]


def build_conference_opinions():
    # 與「建議與回應」重複的意見在 CSV 留空，原文一律取自 conference_tracking.csv，避免兩份不一致。
    tracking = {r["record_id"]: r for r in rows("conference_tracking.csv")}
    topics = [t for t in POLICY_TOPICS if t != "兩岸交流"] + CONFERENCE_TOPICS
    records, seen = rows("conference_opinions.csv"), set()
    for number, r in enumerate(records, 2):
        where = f"conference_opinions.csv:{number}"
        shared = tracking.get(r["record_id"])
        if not r["record_id"] or r["record_id"] in seen or bool(r["text"]) == bool(shared):
            raise ValueError(f"{where} 編號重複，或原文應留空／應填寫")
        seen.add(r["record_id"])
        if shared:
            if (shared["edition"], shared["stage"]) != (r["edition"], r["stage"]):
                raise ValueError(f"{where} 屆次或場次與建議表不同")
            r["text"] = shared["text"].strip()
        check_topics(where, r["issue_categories"], topics, 3)
        check_official_page(where, r)
    if tracking.keys() - seen:
        raise ValueError("conference_opinions.csv: 建議表有意見未歸類")
    return {"topics": topics, "opinions": records, "whitepaper": build_whitepaper()}


def last_updated(path, content):
    """內容與現有檔案相同時沿用原日期，只有內容真的改變才換成今天。"""
    try:
        previous = json.loads(path.read_text(encoding="utf-8"))
        previous_date = previous.pop("last_updated")
    except (OSError, ValueError, KeyError, AttributeError, TypeError):
        return date.today().isoformat()
    # 先轉成 JSON 再比，避免 tuple、數字鍵等型別差異被當成內容改變。
    same = previous == json.loads(json.dumps(content))
    return previous_date if same else date.today().isoformat()


def write_json(name, content, indent=2):
    path = OUTPUT / name
    updated = last_updated(path, {"schema_version": "1.1", **content})
    payload = {"schema_version": "1.1", "last_updated": updated, **content}
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")


def write(name, records, indent=2, **meta):
    write_json(name, {**meta, "records": records}, indent)

if __name__ == "__main__":
    candidates = build_candidates()
    shared_groups = build_shared_policy_groups()
    local_issues = build_local_issues()
    civic_calls = build_civic_calls()
    fulfillment = build_fulfillment(candidates)
    registered, registered_source = build_registered_candidates()
    ballot_numbers, ballot_sources = build_ballot_numbers(registered)
    districts, districts_source = build_election_districts(registered)
    election_results, result_sources = build_election_results(registered, districts)
    errors, warnings = check_against_registration(candidates, shared_groups, registered)
    party_colors, party_warnings = build_party_colors(candidates, shared_groups)
    report_warnings(warnings + party_warnings + TOPIC_WARNINGS)
    if errors:
        raise SystemExit("候選人資料與中選會登記名冊不符：\n" + "\n".join(f"- {message}" for message in errors))
    write("candidates.json", candidates)
    write("shared_policy_groups.json", shared_groups)
    write("local_cultural_issues.json", local_issues)
    write("civic_policy_calls.json", civic_calls)
    write("governments.json", build_governments())
    write("central_finance.json", build_central_finance())
    write("policy_reports.json", build_policy_reports())
    write("observatory.json", build_observatory(), checked_on="2026-12-24")
    write("central_plan.json", build_policy_plans())
    write("subsidy.json", build_subsidy(), indent=None)
    write("conference_issues.json", build_conference_opinions())
    write("research.json", build_research(), checked_on="2026-12-24")
    write("region_metrics.json", build_region_metrics())
    write("pledge_fulfillment.json", fulfillment)
    write("registered_candidates.json", registered, sources=registered_source)
    write("ballot_numbers.json", ballot_numbers, sources=ballot_sources)
    write("election_results.json", election_results, sources=result_sources)
    write("election_districts.json", districts, source=districts_source)
    write_json("party_colors.json", party_colors)
    print("data validation passed")
