"""Swaps in plain-wording versions of lesson text (scripts/content/simple/<exam>/<lesson>.json).

Runs after every other module (zzz_ prefix). Each simple file replaces whole fields and records a hash of the text it was
written from ("from"). If the source text changes later, the build fails so the plain version is rewritten, not lost.
Refresh hashes and see what to rewrite with scripts/simplify_tool.py.
"""
import json

from _simple import FIELDS, SIMPLE, digest, get, patches, put
from builder import CUR

stale: list[str] = []
applied = 0
for path in sorted(p for p in SIMPLE.glob("*/*.json") if p.name != "questions.json"):
    simple = json.loads(path.read_text())
    target = CUR / path.parent.name / "lessons" / path.name
    assert target.exists(), f"{path}: no lesson {target.name}"
    lesson = json.loads(target.read_text())
    for field, value in simple.items():
        if field in ("from", "absorbs", "previous"):
            continue
        assert field in FIELDS, f"{path}: unknown field {field}"
        current = get(lesson, field)
        if field == "engineer" and isinstance(current, list):
            # Drop late fixes (zz_az104_overlay PATCH) that the plain text already covers.
            while current and digest(current[-1]) in simple.get("absorbs", []):
                current = current[:-1]
            put(lesson, field, current)
        if current == value:
            continue  # already plain (hand-written lesson files keep the swapped text)
        # Accept the original source text, or an earlier plain version this file replaced (lessons kept only as JSON).
        if digest(current) != simple.get("from", {}).get(field) and digest(current) not in simple.get("previous", {}).get(field, []):
            stale.append(f"{path.parent.name}/{path.stem} {field}")
            continue
        put(lesson, field, value)
        applied += 1
    target.write_text(json.dumps(lesson, indent=2, ensure_ascii=False) + "\n")

# Questions: simple/<exam>/questions.json maps a question ID to better explanations (plus an optional memory rule).
# "from" is a hash of the generated question it was written for, so an edited source question is caught too.
for path in sorted(SIMPLE.glob("*/questions.json")):
    fixes = json.loads(path.read_text())
    qpath = CUR / path.parent.name / "questions.json"
    qs = json.loads(qpath.read_text())
    by_id = {q["id"]: q for q in qs}
    for qid, fix in fixes.items():
        q = by_id.get(qid)
        assert q is not None, f"{path}: no question {qid}"
        if q.get("simplified") == fix["from"]:
            continue
        if digest(q) != fix["from"]:
            stale.append(f"{path.parent.name}/questions {qid}")
            continue
        for oid, text in fix.get("options", {}).items():
            opt = next((o for o in q["options"] if o["id"] == oid), None)
            assert opt is not None, f"{path}: {qid} has no option {oid}"
            opt["explanation"] = text
        for oid, text in fix.get("optionText", {}).items():  # corrected option wording (review fixes)
            opt = next((o for o in q["options"] if o["id"] == oid), None)
            assert opt is not None, f"{path}: {qid} has no option {oid}"
            opt["text"] = text
        if "correct" in fix:  # corrected answer key (review fixes)
            assert set(fix["correct"]) <= {o["id"] for o in q["options"]}, f"{path}: {qid} bad correct"
            q["correct"] = fix["correct"]
        for key in ("explanation", "memory", "stem", "code", "docs"):
            if key in fix:
                q[key] = fix[key]
        q["simplified"] = fix["from"]
        applied += 1
    qpath.write_text(json.dumps(qs, indent=2, ensure_ascii=False) + "\n")

assert not stale, "Source text changed after it was simplified; rewrite these (scripts/simplify_tool.py show):\n" + "\n".join(stale)
print(f"zzz_simplify: {applied} fields swapped for plain wording")
