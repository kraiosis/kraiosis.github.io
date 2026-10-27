#!/usr/bin/env python3
"""
Regenerates the per-section API endpoints from api/v1/portfolio.json.

Edit api/v1/portfolio.json (the single source of truth), then run:

    python tools/build_api.py

Every top-level key becomes api/v1/<key>.json, and api/v1/index.json
lists all endpoints. No dependencies beyond the Python standard library.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = ROOT / "api" / "v1"
SOURCE = API / "portfolio.json"
BASE = "https://fedeguzman.com/api/v1"

DESCRIPTIONS = {
    "profile": "Name, headline, summary, highlights and ventures",
    "experience": "Work history, newest first",
    "skills": "Technical skills grouped by area",
    "capabilities": "What I can do for a team or client",
    "projects": "Open-source projects on GitHub",
    "clientWork": "Websites and mobile apps I built",
    "design": "Design work on Behance",
    "education": "Degrees",
    "certifications": "Professional certifications",
    "goals": "What I'm looking for and growing into",
    "writing": "Newsletter",
    "contact": "How to reach me",
    "help": "How to use this API, step by step",
}


def write(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"  wrote {path.relative_to(ROOT)}")


def main() -> None:
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    meta = data.get("meta", {})
    endpoints = [{"name": "portfolio", "url": f"{BASE}/portfolio.json", "description": "Everything in one document"}]

    for key, value in data.items():
        if key == "meta":
            continue
        write(API / f"{key}.json", value)
        endpoints.append({"name": key, "url": f"{BASE}/{key}.json", "description": DESCRIPTIONS.get(key, key)})

    index = {
        "name": data["profile"]["shortName"],
        "apiVersion": meta.get("apiVersion"),
        "updated": meta.get("updated"),
        "console": meta.get("console"),
        "docs": meta.get("docs"),
        "usage": "irm " + BASE + "/<name>.json",
        "endpoints": endpoints,
    }
    write(API / "index.json", index)


if __name__ == "__main__":
    main()
