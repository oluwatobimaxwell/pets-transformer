"""Record real runs from a local PETs Transformer for the read-only demo on GitHub Pages.

The demo can't run the engine: it replays what this script saves. Start the app (`docker compose up`), then:

    python web/frontend/scripts/record_demo.py c167bc644734 8863f15f601d ad0f8d8b452c 2a6cf510ec24

It saves each run, its evidence, its dataset's columns and the technique rules to src/demo/recording.json.
No data rows are saved: the demo shows evidence only, so neither the preview nor the Records tab is recorded.
Scenario titles aren't in a run's evidence, so the demo titles each scenario with its recipient.
"""

import argparse
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "demo" / "recording.json"


def get(api: str, path: str):
    with urllib.request.urlopen(f"{api}{path}") as response:
        return json.load(response)


def tables_from(columns: list) -> list:
    """A dataset's tables and their columns, in the order Detect read them."""
    tables: dict = {}
    for column in columns:
        tables.setdefault(column["table"], []).append(column["column"])
    return [{"name": name, "columns": names} for name, names in tables.items()]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("runs", nargs="+", help="ids of finished runs to include")
    parser.add_argument("--api", default="http://localhost:8080", help="where the app answers (default: %(default)s)")
    args = parser.parse_args()

    runs, datasets, columns, scenarios, samples = [], {}, {}, {}, {}
    for run_id in args.runs:
        run = get(args.api, f"/api/runs/{run_id}/")
        evidence = get(args.api, f"/api/runs/{run_id}/evidence/")
        dataset = get(args.api, f"/api/datasets/{run['dataset_id']}/")
        dataset_columns = get(args.api, f"/api/datasets/{dataset['id']}/columns/")
        dataset["tables"] = tables_from(dataset_columns)
        datasets[dataset["id"]] = dataset
        columns[dataset["id"]] = dataset_columns
        # One dataset per sample: the first run's. Later runs on the same sample keep their own dataset for their pages.
        samples.setdefault(dataset["name"], {"name": dataset["name"], "tables": [t["name"] for t in dataset["tables"]], "size_mb": 0, "dataset": dataset["id"]})
        scenario = evidence["scenario"]
        scenarios[scenario["id"]] = {
            "id": scenario["id"],
            "dataset": dataset["name"],
            "title": scenario.get("recipient") or scenario["id"],
            "recipient": scenario.get("recipient") or "",
            "purpose": scenario.get("purpose") or "",
            "trust_level": scenario["trust_level"],
            "k": scenario.get("k_required") or 0,
            "task_ids": [task["id"] for task in evidence["tasks"]],
            "public_output": "blocked" if scenario["trust_level"] == "public" and run["status"] == "block" else None,
        }
        runs.append({"run": run, "evidence": evidence})

    recording = {
        "recorded_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "techniques": get(args.api, "/api/policy/techniques/"),
        "samples": list(samples.values()),
        "datasets": list(datasets.values()),
        "columns": columns,
        "scenarios": list(scenarios.values()),
        "runs": runs,
    }
    OUT.write_text(json.dumps(recording, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Saved {len(runs)} runs to {OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
