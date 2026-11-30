#!/usr/bin/env python3
"""Helper for the plain-wording swaps in scripts/content/simple/ (applied by scripts/content/zzz_simplify.py).

  simplify_tool.py show <exam> <lesson-id>...   print the text to rewrite, as it is in the lesson now
  simplify_tool.py stamp <exam> <lesson-id>...  record which source text each simple file was written from
  simplify_tool.py missing <exam>               list lessons without a simple file
  simplify_tool.py stamp-questions <exam>       record which generated questions simple/<exam>/questions.json improves

Write simple/<exam>/<lesson>.json with only the rewritten fields, run stamp before the next build, then build.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "content"))
from builder import CUR  # noqa: E402
from _simple import FIELDS, SIMPLE, digest, get, patches  # noqa: E402


def show(exam: str, lid: str) -> None:
    lesson = json.loads((CUR / exam / "lessons" / f"{lid}.json").read_text())
    print(f"=== {lid}")
    print(json.dumps({f: get(lesson, f) for f in FIELDS if f != "foundation" and get(lesson, f) is not None}, ensure_ascii=False, indent=1))


def stamp(exam: str, lid: str) -> None:
    path = SIMPLE / exam / f"{lid}.json"
    simple = json.loads(path.read_text())
    lesson = json.loads((CUR / exam / "lessons" / f"{lid}.json").read_text())
    old = simple.get("from", {})
    frm = {}
    for field, value in list(simple.items()):
        if field in ("from", "absorbs", "previous"):
            continue
        current = get(lesson, field)
        if field in old and digest(current) != old[field] and current != value:
            # The lesson file holds an earlier plain version (lessons kept only as JSON): accept it as a base.
            prev = simple.setdefault("previous", {}).setdefault(field, [])
            if digest(current) not in prev:
                prev.append(digest(current))
        frm[field] = old[field] if field in old else digest(current)
    simple["from"] = frm
    covered = [digest(x) for x in patches(lid) if x in (get(lesson, "engineer") or [])]
    if "engineer" in simple and covered:
        simple["absorbs"] = sorted(set(simple.get("absorbs", [])) | set(covered))  # late fixes the plain text includes
    path.write_text(json.dumps(simple, indent=2, ensure_ascii=False) + "\n")
    print(f"stamped {lid}: {', '.join(frm)}")


def stamp_questions(exam: str) -> None:
    """Records the hash of each generated question that simple/<exam>/questions.json improves (run on a fresh build)."""
    path = SIMPLE / exam / "questions.json"
    fixes = json.loads(path.read_text())
    qs = {q["id"]: q for q in json.loads((CUR / exam / "questions.json").read_text())}
    for qid, fix in fixes.items():
        q = dict(qs[qid])
        if q.pop("simplified", None) is not None and "from" in fix:
            continue  # already applied in this build; keep the original hash
        fix["from"] = digest(q)
    path.write_text(json.dumps(fixes, indent=2, ensure_ascii=False) + "\n")
    print(f"stamped {len(fixes)} questions")


if __name__ == "__main__":
    cmd, exam, *ids = sys.argv[1:]
    if cmd == "stamp-questions":
        stamp_questions(exam)
    if cmd == "missing":
        have = {p.stem for p in (SIMPLE / exam).glob("*.json") if p.name != "questions.json"}
        print("\n".join(sorted(p.stem for p in (CUR / exam / "lessons").glob("*.json") if p.stem not in have)))
    for lid in ids:
        {"show": show, "stamp": stamp}[cmd](exam, lid)
