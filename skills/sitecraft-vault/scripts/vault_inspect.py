#!/usr/bin/env python3
"""Inspect, filter, and mine patterns & taste preferences from ~/.sitecraft/vault/."""
import argparse
import json
import os
import sys
from collections import Counter

VAULT_ROOT = os.path.expanduser("~/.sitecraft/vault")
INDEX_PATH = os.path.join(VAULT_ROOT, "index.json")
PREFS_PATH = os.path.join(VAULT_ROOT, "preferences.json")
ENTRIES_DIR = os.path.join(VAULT_ROOT, "entries")


def load_json(path: str):
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def main() -> None:
    parser = argparse.ArgumentParser(description="Inspect ~/.sitecraft/vault/")
    parser.add_argument("query", nargs="*", help="Optional search keywords")
    parser.add_argument("--slug", help="Show full dossier JSON for one slug")
    parser.add_argument("--stats", action="store_true", help="Show Vault coverage statistics")
    parser.add_argument("--preferences", action="store_true", help="Show category-scoped user taste preferences")
    parser.add_argument("--category", help="Filter entries or preferences by native category")
    parser.add_argument("--favorites", action="store_true", help="Filter to favorite references only")
    parser.add_argument("--mode", choices=["dark", "light"], help="Filter by dark or light mode")
    args = parser.parse_args()

    if args.slug:
        safe = os.path.basename(args.slug)
        entry_path = os.path.join(ENTRIES_DIR, f"{safe}.json")
        if not os.path.exists(entry_path):
            print(json.dumps({"error": f"Vault entry '{safe}' not found"}), file=sys.stderr)
            sys.exit(1)
        with open(entry_path, "r", encoding="utf-8") as ef:
            print(ef.read())
        return

    if args.preferences:
        prefs = load_json(PREFS_PATH)
        if args.category:
            cat = args.category.strip().lower()
            prefs = [p for p in prefs if cat in (p.get("categories") or []) or "global" in (p.get("categories") or [])]
        print(json.dumps({"totalPreferences": len(prefs), "preferences": prefs}, indent=2))
        return

    index = load_json(INDEX_PATH)
    prefs = load_json(PREFS_PATH)
    if args.stats:
        print(
            json.dumps(
                {
                    "vaultRoot": VAULT_ROOT,
                    "totalSites": len(index),
                    "totalPreferences": len(prefs),
                    "favorites": sum(1 for x in index if x.get("favorite")),
                    "modes": Counter(x.get("mode", "unknown") for x in index),
                    "categories": Counter(x.get("category", "general") for x in index),
                    "withWebgl": sum(1 for x in index if x.get("hasWebgl")),
                    "withGsap": sum(1 for x in index if x.get("hasGsap")),
                    "withLenis": sum(1 for x in index if x.get("hasLenis")),
                    "topTags": Counter(t for x in index for t in x.get("tags", [])).most_common(12),
                },
                indent=2,
            )
        )
        return

    if args.category:
        cat = args.category.strip().lower()
        index = [
            x
            for x in index
            if (x.get("category") or "").lower() == cat
            or cat in [s.lower() for s in (x.get("subcategories") or [])]
        ]
    if args.favorites:
        index = [x for x in index if x.get("favorite")]
    if args.mode:
        index = [x for x in index if x.get("mode") == args.mode]
    q = " ".join(args.query).strip().lower()
    if q:
        index = [x for x in index if q in json.dumps(x).lower()]

    print(json.dumps({"total": len(index), "vaultRoot": VAULT_ROOT, "entries": index}, indent=2))


if __name__ == "__main__":
    main()
