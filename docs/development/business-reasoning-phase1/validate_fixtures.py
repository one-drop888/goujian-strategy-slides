#!/usr/bin/env python3
"""Phase-1 review-only check. Not a production validator or security scanner."""
import json
from collections import Counter
from pathlib import Path
import math

ROOT = Path(__file__).resolve().parent
def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))

def require(ok, message):
    if not ok:
        raise ValueError(message)

def unique(rows, key):
    vals = [r[key] for r in rows]
    require(len(set(vals)) == len(vals), "duplicate " + key)
    return set(vals)

def inspect(cases, rubrics, record):
    case_ids = unique(cases, "id")
    require(case_ids == {f"C{i:02d}" for i in range(1, 31)}, "30 expected IDs")
    groups = Counter(c["group"] for c in cases)
    require(len(groups) == 6 and all(n == 5 for n in groups.values()), "six families of five")
    require(Counter(c["split"] for c in cases) == {"development":24,"public-review":6}, "split counts")
    require(Counter(c["group"] for c in cases if c["split"] == "public-review") == dict.fromkeys(groups, 1), "one public review per group")
    require({m for c in cases for m in c["models"]} == {f"M{i:02d}" for i in range(1, 13)}, "model coverage")
    require(unique(rubrics, "id") == case_ids, "rubric coverage")
    for c in cases:
        require(c["synthetic"] is True and c["question"].strip() and c["models"], "case declaration")
        require(c["evidence"] and all(e["text"].strip() for e in c["evidence"]), "empty evidence")
        unique(c["evidence"],"id")
    for r in rubrics:
        require(len(r["must"]) >= 2 and r["hard_fail"], "case-specific criteria")
        unique(r["numeric"],"metric")
        for n in r["numeric"]:
            require(math.isfinite(n["value"]) and math.isfinite(n["tolerance"]) and n["tolerance"] >= 0 and n["unit"].strip(), "numeric anchor")
    require(record["synthetic"] and record["case_id"] in case_ids, "example must be synthetic")
    evidence = unique(record["evidence"],"id")
    metrics = unique(record["metrics"],"id")
    claims = unique(record["claims"],"id")
    options = unique(record["options"],"id")
    constraints = unique(record["frame"]["constraints"],"id")
    unique(record["calculations"],"id")
    for row in [*record["metrics"],*record["claims"],*record["challenge"]]:
        require(set(row["evidence_ids"]) <= evidence, "dangling evidence")
    for row in record["claims"]:
        require(set(row["depends_on"]) <= claims, "dangling claim")
        if row["type"] == "FACT":
            require(bool(row["evidence_ids"]), "fact without evidence")
    edges = {r["id"]:r["depends_on"] for r in record["claims"]}
    def visit(node, trail):
        require(node not in trail, "claim cycle")
        for target in edges[node]:
            visit(target, trail | {node})
    for n in claims:
        visit(n,set())
    for row in record["calculations"]:
        require(set(row["inputs"]) <= metrics and row["result_metric_id"] in metrics, "dangling metric")
    for row in record["challenge"]:
        require(row["claim_id"] in claims, "dangling challenge")
    for row in record["options"]:
        require(set(row["claim_ids"]) <= claims, "dangling option claims")
        require(unique(row["constraints"],"constraint_id") == constraints, "option constraint coverage")
        if row["feasibility"] == "FEASIBLE":
            require(all(x["state"] == "PASS" for x in row["constraints"]), "contradictory feasibility")
    decision = record["decision"]
    if decision["state"] == "RECOMMEND":
        require(decision["option_id"] in options, "recommendation lacks option")
        require(next(x for x in record["options"] if x["id"] == decision["option_id"])["feasibility"] == "FEASIBLE", "infeasible recommendation")
    else:
        require(decision["option_id"] is None, "nonrecommendation must not select")
    require(all(x["state"] == "NOT_RUN" for x in record["reviews"]), "example cannot attest review")
    return {"status":"PASS","scope":"fixture integrity and example cross-references only","case_count":len(cases),"groups":dict(groups),"model_count":12,"numeric_anchor_count":sum(len(r["numeric"]) for r in rubrics),"model_evaluation":"NOT_RUN","independent_review":"NOT_RUN"}

if __name__ == "__main__":
    import copy
    cs, rs, rec = read("cases.json")["cases"], read("rubrics.json")["rubrics"], read("example.decision.json")
    result = inspect(cs,rs,rec)
    # Negative controls exercise fixture checks, not the product security gate.
    mutants = []
    mutants.append((cs[:-1],rs,rec))
    bad = copy.deepcopy(rec); bad["claims"][0]["evidence_ids"]=["UNKNOWN"]; mutants.append((cs,rs,bad))
    bad = copy.deepcopy(rec); bad["claims"][0]["depends_on"]=["c2"]; mutants.append((cs,rs,bad))
    bad = copy.deepcopy(rec); bad["decision"]["state"]="RECOMMEND"; mutants.append((cs,rs,bad))
    bad = copy.deepcopy(rec); bad["reviews"][0]["state"]="PASS"; mutants.append((cs,rs,bad))
    for args in mutants:
        try:
            inspect(*args)
        except ValueError:
            continue
        raise RuntimeError("negative control accepted")
    result["negative_controls_rejected"] = len(mutants)
    print(json.dumps(result,ensure_ascii=False,indent=2))
