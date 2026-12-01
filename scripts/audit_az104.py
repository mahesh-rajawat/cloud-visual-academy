#!/usr/bin/env python3
"""Structural and language audit of the AZ-104 course (lessons, questions, labs).

Measures what a script can measure honestly: which teaching sections exist, how long sentences are, which
abbreviations are never expanded, how many examples, traps and practice items there are, how deep the question bank is
per objective, and duplicates. It does NOT judge technical accuracy: that comes from expert review notes in
docs/az104-upgrade/review-notes.json, merged into the report when present. A passing audit is not proof of accuracy.

Usage: python scripts/audit_az104.py [az-104|az-305]   (writes docs/<exam>-upgrade/audit.json and audit.md)
"""
from __future__ import annotations

import json
import sys
import re
from collections import Counter, defaultdict
from datetime import date
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Exam to audit: python scripts/audit_az104.py [az-104|az-305]. Records live in docs/<exam without dash>-upgrade/.
EXAM = next((a for a in sys.argv[1:] if a.startswith("az-")), "az-104")
CUR = ROOT / "curriculum" / EXAM
OUT = ROOT / "docs" / f"{EXAM.replace('-', '')}-upgrade"

# Abbreviations a learner meets in AZ-104 lessons, with the expansion the lesson should give at least once.
KNOWN = {
    "RBAC": "role-based access control", "NSG": "network security group", "ASG": "application security group", "VNet": "virtual network",
    "UDR": "user-defined route", "NVA": "network virtual appliance", "SAS": "shared access signature", "SSPR": "self-service password reset",
    "MFA": "multifactor authentication", "DNS": "Domain Name System", "CIDR": "Classless Inter-Domain Routing", "NIC": "network interface",
    "LRS": "locally redundant storage", "ZRS": "zone-redundant storage", "GRS": "geo-redundant storage", "GZRS": "geo-zone-redundant storage",
    "RPO": "recovery point objective", "RTO": "recovery time objective", "KQL": "Kusto Query Language", "DCR": "data collection rule",
    "AMA": "Azure Monitor Agent", "RTO": "recovery time objective", "SQL MI": "", "PaaS": "platform as a service", "IaaS": "infrastructure as a service", "SaaS": "software as a service", "WAF": "web application firewall", "CDN": "content delivery network", "HA": "", "DR": "disaster recovery", "AKS": "Azure Kubernetes Service", "API": "", "SLA": "service-level agreement", "ARM": "Azure Resource Manager", "VMSS": "virtual machine scale set", "ACR": "Azure Container Registry",
    "ACI": "Azure Container Instances", "PIM": "Privileged Identity Management", "CMK": "customer-managed key", "SLA": "service-level agreement",
    "HTTPS": "", "TLS": "Transport Layer Security", "SMB": "Server Message Block", "NFS": "Network File System", "UPN": "user principal name",
    "SKU": "", "IaC": "infrastructure as code", "CLI": "command-line interface", "VPN": "virtual private network", "BGP": "Border Gateway Protocol",
    "SNAT": "source network address translation", "NAT": "network address translation", "ABAC": "attribute-based access control",
    "LUN": "logical unit number", "HSM": "hardware security module", "ADE": "Azure Disk Encryption", "SSE": "server-side encryption",
}
ABSOLUTES = re.compile(r"\b(always|never|all|every|automatically|instantly|guaranteed?)\b", re.I)
SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9'\"(])")


def lessons() -> list[dict]:
    return [json.loads(p.read_text()) for p in sorted((CUR / "lessons").glob("*.json"))]


def text_of(lesson: dict) -> list[str]:
    """Teaching prose (not commands) the learner reads."""
    out = [lesson.get("learningObjective", "")] + lesson.get("foundation", []) + lesson.get("engineer", [])
    out += lesson.get("example", {}).get("body", []) + lesson.get("architectureDecisions", [])
    out += [m["myth"] + " " + m["reality"] for m in lesson.get("misconceptions", [])]
    out += [c["difference"] for c in lesson.get("comparisons", [])]
    out += [f"{t['symptom']} {t['cause']} {t['fix']}" for t in lesson.get("troubleshooting", [])]
    w = lesson.get("walkthrough") or {}
    for s in w.get("steps", []):
        out += s.get("body", []) + ([s["recap"]] if isinstance(s.get("recap"), str) else s.get("recap") or [])
    return [t for t in out if t]


def language(texts: list[str]) -> dict:
    sentences = [s for t in texts for s in SENT.split(t) if s.strip()]
    words = [len(s.split()) for s in sentences]
    long = sum(1 for n in words if n > 25)
    joined = " ".join(texts)
    unexplained = sorted(a for a, full in KNOWN.items() if full and re.search(rf"\b{re.escape(a)}s?\b", joined)
                         and not re.search(re.escape(full), joined, re.I) and not re.search(rf"\({re.escape(a)}s?\)", joined))
    return {
        "sentences": len(sentences),
        "avgWords": round(sum(words) / max(1, len(words)), 1),
        "longSentencePct": round(100 * long / max(1, len(words))),
        "absolutes": len(ABSOLUTES.findall(joined)),
        "unexplainedAbbreviations": unexplained,
    }


def sections(lesson: dict, labs: list[dict]) -> dict[str, bool]:
    """The A–K teaching structure, mapped onto existing lesson fields."""
    w = lesson.get("walkthrough") or {}
    cfg = lesson.get("configuration") or {}
    ex = lesson.get("example") or {}
    return {
        "A problem": bool(w.get("steps")) and w["steps"][0].get("kind") in ("story", "problem", None) or bool(ex.get("body")),
        "B prerequisites": len(lesson.get("prerequisites", [])) > 0,
        "C concept": len(lesson.get("foundation", [])) >= 2,
        "D working flow": len(w.get("steps", [])) >= 4,
        "E two examples": len(ex.get("body", [])) >= 2,
        "F comparison": len(lesson.get("comparisons", [])) >= 2,
        "G traps": len(lesson.get("misconceptions", [])) >= 3,
        "H configuration": sum(1 for k in ("portal", "cli", "powershell", "bicep") if cfg.get(k)) >= 2,
        "I break-and-fix": bool((lesson.get("lab") or {}).get("failureScenarios")) or any(lesson["id"] in l["lessonIds"] for l in labs if l.get("kind") == "troubleshoot"),
        "J revision": bool(w.get("learn")),
        "K mastery questions": True,  # filled from the question bank below
    }


EXPERT = ("technicalAccuracy", "logicalSequence", "visualExplanation", "examRelevance")


def rate(l: dict, lang: dict, sec: dict, objs: list[str], by_obj: dict, labs: list[dict]) -> dict[str, dict]:
    """0–10 per criterion with the evidence behind it. Expert criteria stay None until reviewed."""
    cfg = l.get("configuration") or {}
    qs = [q for o in objs for q in by_obj[o]]
    min_q = min((len(by_obj[o]) for o in objs), default=0)
    no_distractor = sum(1 for q in qs if q["answerMode"] in ("single", "multiple") and any(len(o.get("explanation", "")) < 20 for o in q["options"] if o["id"] not in q["correct"]))
    approaches = [k for k in ("portal", "cli", "powershell", "bicep") if cfg.get(k)]
    tlabs = [x["id"] for x in labs if l["id"] in x["lessonIds"]]
    clamp = lambda n: max(0, min(10, n))
    lang_score = clamp(10 - (lang["avgWords"] > 12) - (lang["longSentencePct"] // 3) - min(4, len(lang["unexplainedAbbreviations"])))
    out = {
        "languageSimplicity": (lang_score, f"avg {lang['avgWords']} words/sentence, {lang['longSentencePct']}% over 25 words, unexplained: {', '.join(lang['unexplainedAbbreviations']) or 'none'}"),
        "prerequisites": (clamp(4 + 2 * len(l.get("prerequisites", []))), f"{len(l.get('prerequisites', []))} prerequisites listed"),
        "realWorldExamples": (clamp(3 + 2 * len((l.get("example") or {}).get("body", [])) + (1 if l.get("handsOn") else 0)), f"{len((l.get('example') or {}).get('body', []))} example paragraphs{', real-Azure lab' if l.get('handsOn') else ''}"),
        "technicalDepth": (clamp(2 + len(l.get("engineer", [])) // 2 + len(cfg.get("limits", [])) // 2), f"{len(l.get('engineer', []))} engineer paragraphs, {len(cfg.get('limits', []))} limits"),
        "configurationInstructions": (clamp(2 * len(approaches) + (2 if l.get("lab") else 0)), f"approaches: {', '.join(approaches) or 'none'}{'; simulator lab' if l.get('lab') else ''}"),
        "limitationsExceptions": (clamp(2 + 2 * len(cfg.get("limits", []))), f"{len(cfg.get('limits', []))} limits listed"),
        "comparisons": (clamp(2 * len(l.get("comparisons", [])) + 2), f"{len(l.get('comparisons', []))} comparisons"),
        "troubleshooting": (clamp(2 * len(l.get("troubleshooting", [])) + (2 if tlabs and any(x.get("kind") == "troubleshoot" for x in labs if x["id"] in tlabs) else 0)), f"{len(l.get('troubleshooting', []))} troubleshooting cases; sandbox labs: {', '.join(tlabs) or 'none'}"),
        "questionQuality": (clamp((8 if min_q >= 6 else 5 if min_q >= 3 else 2) - (3 if qs and no_distractor / len(qs) > 0.5 else 0)), f"min {min_q} questions per objective; {no_distractor}/{len(qs)} lack wrong-answer explanations"),
        "documentationEvidence": (clamp(min(7, 2 + len(l.get("docs", [])))), f"{len(l.get('docs', []))} Microsoft Learn links; status '{(l.get('verification') or {}).get('status')}' (AI-reviewed, capped at 7)"),
    }
    return {k: {"score": v[0], "evidence": v[1]} for k, v in out.items()}


def classify(ratings: dict, review: dict | None) -> str:
    if review and review.get("classification"):
        return review["classification"]
    measured = [r["score"] for r in ratings.values()]
    if review and all(review.get(k, 0) >= 8 for k in EXPERT) and min(measured) >= 8:
        return "KEEP"
    return "IMPROVE" if review else "IMPROVE (expert review pending)"


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9 ]", "", s.lower())


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    reg = json.loads((CUR / "objectives.json").read_text())
    objectives = {o["id"]: o for d in reg["domains"] for s in d["skills"] for o in s["objectives"]}
    domain_of = {o: d["id"] for d in reg["domains"] for s in d["skills"] for o in [x["id"] for x in s["objectives"]]}
    qs = json.loads((CUR / "questions.json").read_text())
    labs = [json.loads(p.read_text()) for p in sorted((CUR / "labs").glob("*.json"))] if (CUR / "labs").exists() else []
    notes_path = OUT / "review-notes.json"
    notes = json.loads(notes_path.read_text()) if notes_path.exists() else {}

    by_obj = defaultdict(list)
    for q in qs:
        by_obj[q["objectiveId"]].append(q)

    # Question checks.
    q_issues: dict[str, list[str]] = defaultdict(list)
    for q in qs:
        if q["objectiveId"] not in objectives:
            q_issues[q["id"]].append("objective ID not in the registry")
        ids = {o["id"] for o in q["options"]}
        if not set(q["correct"]) <= ids and q["answerMode"] != "matching":
            q_issues[q["id"]].append("correct answer refers to a missing option")
        if q["answerMode"] in ("single", "multiple") and any(len(o.get("explanation", "")) < 20 for o in q["options"] if o["id"] not in q["correct"]):
            q_issues[q["id"]].append("a wrong answer isn't explained")
        if len(q["explanation"]) < 60:
            q_issues[q["id"]].append("overall explanation under 60 characters")
        if not q.get("docs"):
            q_issues[q["id"]].append("no documentation link")
        if q["answerMode"] == "multiple" and not re.search(r"\b(two|three|four|2|3|4)\b|each correct|select all", q["stem"], re.I):
            q_issues[q["id"]].append("multiple-answer stem doesn't say how many to pick")
    dupes = []
    # Compare what the learner actually sees and must pick: stem, code and the correct answer text.
    stems = [(q["id"], norm(" ".join([q["stem"], q.get("code") or "", *[o["text"] for o in q["options"] if o["id"] in q["correct"]]]))) for q in qs]
    for i, (a, sa) in enumerate(stems):
        for b, sb in stems[i + 1:]:
            if abs(len(sa) - len(sb)) < 80 and SequenceMatcher(None, sa, sb).ratio() > 0.82:
                dupes.append((a, b))

    # Lesson rows.
    rows = []
    for l in lessons():
        lang = language(text_of(l))
        sec = sections(l, labs)
        nq = sum(len(by_obj[o]) for o in l["objectiveIds"])
        sec["K mastery questions"] = all(len(by_obj[o]) >= 3 for o in l["objectiveIds"])
        thin_objs = [o for o in l["objectiveIds"] if len(by_obj[o]) < 6]
        ratings = rate(l, lang, sec, l["objectiveIds"], by_obj, labs)
        review = notes.get(l["id"])
        for k in EXPERT:
            ratings[k] = {"score": review.get(k) if review else None, "evidence": (review or {}).get("evidence", {}).get(k, "expert review pending")}
        rows.append({
            "id": l["id"], "title": l["title"], "objectives": l["objectiveIds"], "language": lang, "sections": sec,
            "missingSections": [k for k, v in sec.items() if not v], "questions": nq, "objectivesUnder6Questions": thin_objs,
            "docs": len(l.get("docs", [])), "labs": [x["id"] for x in labs if l["id"] in x["lessonIds"]],
            "handsOn": bool(l.get("handsOn")), "ratings": ratings, "classification": classify({k: v for k, v in ratings.items() if k not in EXPERT}, review),
        })

    per_obj = {o: len(by_obj[o]) for o in objectives}
    types = Counter(q["type"] for q in qs)
    diff = Counter(q["difficulty"] for q in qs)
    per_domain = Counter(domain_of.get(q["objectiveId"], "?") for q in qs)
    summary = {
        "date": date.today().isoformat(), "outline": reg.get("skillsMeasuredAsOf"), "objectives": len(objectives), "lessons": len(rows),
        "questions": len(qs), "questionsPerObjective": per_obj, "objectivesUnder6": sorted(o for o, n in per_obj.items() if n < 6),
        "types": types, "difficulty": diff, "perDomain": per_domain, "mockPool": sum(1 for q in qs if q.get("pool") == "mock"), "questionIssues": q_issues, "nearDuplicates": dupes, "labs": len(labs),
    }
    (OUT / "audit.json").write_text(json.dumps({"summary": summary, "lessons": rows}, indent=2, ensure_ascii=False, default=dict) + "\n")

    md = [f"# {EXAM.upper()} audit: automated measurements ({summary['date']})", "",
          f"Outline: skills measured as of {summary['outline']}. {len(objectives)} objectives, {len(rows)} lessons, {len(qs)} questions, {len(labs)} sandbox labs.",
          "", "These numbers come from `scripts/audit_az104.py`. They measure structure and language, not technical accuracy.", "",
          "## Lessons", "", "| Lesson | Avg words/sentence | Long sentences | Unexplained abbreviations | Missing sections | Questions | Objectives <6 Q |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        L = r["language"]
        md.append(f"| {r['id']} | {L['avgWords']} | {L['longSentencePct']}% | {', '.join(L['unexplainedAbbreviations']) or '–'} | {', '.join(r['missingSections']) or '–'} | {r['questions']} | {len(r['objectivesUnder6Questions'])} |")
    md += ["", "## Ratings (0–10) and classification", "", "Expert criteria (accuracy, sequence, visuals, exam relevance) show '–' until a lesson is expert-reviewed.", "",
           "| Lesson | Lang | Prereq | Examples | Depth | Config | Limits | Compare | Troubleshoot | Questions | Docs | Accuracy | Sequence | Visual | Exam | Class |", "|---|" + "---|" * 15]
    order = ["languageSimplicity", "prerequisites", "realWorldExamples", "technicalDepth", "configurationInstructions", "limitationsExceptions", "comparisons", "troubleshooting", "questionQuality", "documentationEvidence", *EXPERT]
    for r in rows:
        md.append(f"| {r['id']} | " + " | ".join("–" if r["ratings"][k]["score"] is None else str(r["ratings"][k]["score"]) for k in order) + f" | {r['classification']} |")
    md += ["", "## Question bank", "", f"- Types: {dict(types)}", f"- Difficulty (1–3): {dict(diff)}", f"- Per domain: {dict(per_domain)}",
           f"- Objectives with fewer than 6 questions: {len(summary['objectivesUnder6'])} of {len(objectives)}",
           f"- Questions with structural issues: {len(q_issues)}", f"- Near-duplicate stem pairs (similarity > 0.82): {len(dupes)}", ""]
    for qid, issues in sorted(q_issues.items()):
        md.append(f"- {qid}: {'; '.join(issues)}")
    if dupes:
        md += ["", "Near-duplicates:"] + [f"- {a} ~ {b}" for a, b in dupes]
    (OUT / "audit.md").write_text("\n".join(md) + "\n")
    print(f"lessons {len(rows)}, questions {len(qs)}, question issues {len(q_issues)}, near-duplicates {len(dupes)}, objectives <6 Q {len(summary['objectivesUnder6'])}")


if __name__ == "__main__":
    main()
