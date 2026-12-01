"""Shared loader for stage 7 content (extra questions, case studies, reserved mock exams) of any exam.

Authored as JSON in scripts/content/data/<prefix>_s7_d<domain>.json:
  {"caseStudies": [{id, title, objectiveIds, overview, existing[], requirements[], constraints[]}],
   "questions": [{id, objectiveId, difficulty, type, answerMode, stem, code?, options[{id, text, explanation}],
                  correct[], pairs?, explanation, memory, docs[], caseStudy?, pool?: "mock", mockExam?: 1-5}]}
Case studies go to curriculum/<exam>/case-studies.json. Mock questions (pool "mock") never appear in lessons or
practice; each belongs to one of five fixed mock exams.
"""
import json
from pathlib import Path

import builder

DATA = Path(__file__).resolve().parent / "data"
TYPES = {"single", "multiple", "scenario", "configuration", "troubleshooting", "architecture", "command", "ordering", "matching"}


def load(E: str, prefix: str) -> None:
    """E: exam slug (az-104); prefix: id prefix and data file prefix (az104)."""
    CUR = builder.CUR / E
    OBJ = {o["id"] for d in json.loads((CUR / "objectives.json").read_text())["domains"] for s in d["skills"] for o in s["objectives"]}
    cases, seen = [], set()
    for path in sorted(DATA.glob(f"{prefix}_s7_d*.json")):
        data = json.loads(path.read_text())
        for cs in data.get("caseStudies", []):
            assert cs["id"].startswith(f"{prefix}-cs-") and cs["id"] not in seen, cs["id"]
            assert set(cs["objectiveIds"]) <= OBJ, cs["id"]
            assert cs["overview"] and cs["requirements"], cs["id"]
            seen.add(cs["id"]); cases.append(cs)
        for q in data["questions"]:
            qid = q["id"]
            assert qid.startswith(f"{prefix}-q-s7-") and qid not in seen, qid
            seen.add(qid)
            assert q["objectiveId"] in OBJ, qid
            assert q["difficulty"] in (1, 2, 3) and q["type"] in TYPES, qid
            ids = [o["id"] for o in q["options"]]
            assert len(ids) == len(set(ids)) >= 2, qid
            mode = q["answerMode"]
            if mode == "matching":
                assert q.get("pairs") and all(p["answer"] in ids for p in q["pairs"]), qid
            else:
                assert q["correct"] and set(q["correct"]) <= set(ids), qid
                if mode == "single":
                    assert len(q["correct"]) == 1, qid
                if mode == "ordering":
                    assert sorted(q["correct"]) == sorted(ids), qid
            if mode in ("single", "multiple"):
                for o in q["options"]:
                    if o["id"] not in q["correct"]:
                        assert len(o.get("explanation", "")) >= 20, f"{qid} option {o['id']}"
            assert len(q["explanation"]) >= 60 and q.get("memory"), qid
            assert q["docs"] and all(d.startswith("https://learn.microsoft.com/") for d in q["docs"]), qid
            if q.get("pool") == "mock":
                assert q.get("mockExam") in (1, 2, 3, 4, 5) and not q.get("caseStudy"), qid
            else:
                assert "mockExam" not in q, qid
            if q.get("caseStudy"):
                assert any(c["id"] == q["caseStudy"] for c in cases), qid
            builder._questions.append({"exam": E, **q})
    cases.sort(key=lambda c: c["id"])
    if cases or (CUR / "case-studies.json").exists():
        (CUR / "case-studies.json").write_text(json.dumps(cases, indent=2, ensure_ascii=False) + "\n")
