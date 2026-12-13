#!/usr/bin/env python3
"""Rebuild data/index.json from the files in data/issues/.

Run after adding or editing an issue:
    python3 scripts/build_index.py

Optional: create today's issue from a template first:
    python3 scripts/build_index.py --new            # today
    python3 scripts/build_index.py --new 2026-12-14 # a given date
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ISSUES = ROOT / "data" / "issues"
INDEX = ROOT / "data" / "index.json"

def _item(category):
    return {
        "category": category,
        "title": "Headline",
        "what": "One sentence on what happened / what changed.",
        "why": "One sentence on why it matters / what it means.",
        "companies": ["Google"],
        "segments": ["everyone"],
        "url": "https://example.com/source",
        "source": "Source name",
    }


TEMPLATE = {
    "title": "Headline for the day",
    "intro": "One or two sentences on what's in this issue.",
    "items": [_item("focus"), _item("bigtech"), _item("policy")],
    "tasks": {
        "question": {"text": "Why would [company] do [this move] right now?", "hint": ""},
        "tryProduct": {"name": "Product name", "url": "https://example.com", "why": ""},
    },
}


def new_issue(day: str) -> None:
    date.fromisoformat(day)  # validates
    path = ISSUES / f"{day}.json"
    if path.exists():
        sys.exit(f"{path.relative_to(ROOT)} already exists")
    path.write_text(json.dumps({"date": day, **TEMPLATE}, indent=2, ensure_ascii=False) + "\n")
    print(f"created {path.relative_to(ROOT)}")


def build() -> None:
    issues = []
    for path in sorted(ISSUES.glob("*.json")):
        day = path.stem
        try:
            date.fromisoformat(day)
            data = json.loads(path.read_text())
        except (ValueError, json.JSONDecodeError) as e:
            sys.exit(f"{path.relative_to(ROOT)}: {e}")
        issues.append(
            {
                "date": day,
                "title": data.get("title", ""),
                "summary": data.get("intro", ""),
                "count": len(data.get("items", [])),
            }
        )
    issues.sort(key=lambda i: i["date"], reverse=True)
    INDEX.write_text(json.dumps({"issues": issues}, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {INDEX.relative_to(ROOT)} with {len(issues)} issues")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "--new":
        new_issue(args[1] if len(args) > 1 else date.today().isoformat())
    build()
