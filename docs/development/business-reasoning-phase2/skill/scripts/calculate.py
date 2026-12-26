#!/usr/bin/env python3
"""Bounded deterministic arithmetic for the development candidate; stdin only."""
import json
import re
import sys
import unicodedata
from decimal import Decimal
from fractions import Fraction

LIMIT = 65536
MAX_ROWS = 200
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,79}\Z")
MAX_NUMBER = 10**12
MAX_TOTAL = 10**9


class Invalid(ValueError):
    pass


def require(condition, message):
    if not condition:
        raise Invalid(message)


def unique_object(pairs):
    obj = {}
    for key, val in pairs:
        require(key not in obj, "duplicate JSON key")
        obj[key] = val
    return obj


def constant(_):
    raise Invalid("nonfinite JSON number")


def number(value):
    require(type(value) in (int, Decimal), "expected finite JSON number")
    if type(value) is Decimal:
        require(value.is_finite(), "nonfinite JSON number")
        require(-6 <= value.as_tuple().exponent <= 12, "number scale outside supported range")
    require(abs(value) <= MAX_NUMBER, "number outside supported range")
    return Fraction(value)


def integer(value):
    require(type(value) is int and 0 <= value <= MAX_TOTAL, "expected bounded nonnegative integer")
    return value


def fields(obj, expected):
    require(type(obj) is dict and set(obj) == set(expected), "unexpected or missing object field")


def label(value):
    require(type(value) is str and 0 < len(value.strip()) <= 200 and len(value) <= 200,
            "missing or oversized label")
    require(not any(unicodedata.category(ch) in ("Cc", "Cf", "Cs") for ch in value),
            "invalid control or Unicode scalar in label")
    return value


def row_id(value):
    require(type(value) is str and ID.fullmatch(value) is not None, "invalid row id")
    return value


def get_rows(data, expected):
    rows = data["rows"]
    require(type(rows) is list and 1 <= len(rows) <= MAX_ROWS, "invalid row count")
    for row in rows:
        fields(row, expected)
        row_id(row["id"])
    require(len({r["id"] for r in rows}) == len(rows), "duplicate row id")
    return rows


def exact(value):
    return str(value)


def receipt(data, method, status, **output):
    return {
        "operation": data["operation"], "method": method, "status": status,
        "unit": label(data["unit"]), "period": label(data["period"]), "scope": label(data["scope"]),
        "output": output,
        "limitations": ["arithmetic only", "source authenticity and semantic scope not independently verified",
                        "not an independent review or action authorization"],
    }


def gap(data):
    fields(data, ("operation", "metric", "unit", "period", "scope", "rows", "target_total", "actual_total"))
    label(data["metric"])
    rows = get_rows(data, ("id", "target", "actual"))
    amounts = [(r["id"], number(r["target"]), number(r["actual"])) for r in rows]
    target, actual = number(data["target_total"]), number(data["actual_total"])
    require(sum(t for _, t, _ in amounts) == target and sum(a for _, _, a in amounts) == actual,
            "supplied totals do not reconcile")
    return receipt(data, "signed-target-minus-actual-v1", "OK", metric=data["metric"],
                   target_total=exact(target), actual_total=exact(actual), gap=exact(target-actual),
                   attainment=exact(actual/target) if target > 0 else None,
                   rows=[{"id": i, "gap": exact(t-a), "attainment": exact(a/t) if t > 0 else None}
                         for i, t, a in amounts])


def allocate(data):
    fields(data, ("operation", "total", "unit", "period", "scope", "rows", "tie_order"))
    rows = get_rows(data, ("id", "weight", "min", "max"))
    total = integer(data["total"])
    ids = [r["id"] for r in rows]
    order = data["tie_order"]
    require(type(order) is list and len(order) == len(ids), "invalid tie order length")
    for i in order:
        row_id(i)
    require(len(set(order)) == len(ids) and set(order) == set(ids), "tie order must cover each id once")
    rank = {i: n for n, i in enumerate(order)}
    weight = {r["id"]: number(r["weight"]) for r in rows}
    lower = {r["id"]: integer(r["min"]) for r in rows}
    upper = {r["id"]: integer(r["max"]) for r in rows}
    require(all(weight[i] >= 0 and lower[i] <= upper[i] for i in ids), "invalid weight or bounds")
    require(any(weight.values()), "all weights zero")
    method = "minima-capped-proportional-largest-remainder-v1"
    min_total = sum(lower.values())
    eligible_max = sum(upper[i] if weight[i] > 0 else lower[i] for i in ids)
    if not min_total <= total <= eligible_max:
        return receipt(data, method, "BLOCKED", reason="total outside eligible bounds",
                       requested=total, minimum=min_total, eligible_maximum=eligible_max)
    assigned = dict(lower)
    remainder = total-min_total
    # Each clipping iteration removes at least one participant. One last round
    # distributes remainders exactly; no loop proportional to the total.
    while remainder:
        active = [i for i in ids if weight[i] > 0 and assigned[i] < upper[i]]
        require(bool(active), "no eligible residual capacity")
        denominator = sum(weight[i] for i in active)
        quota = {i: remainder * weight[i] / denominator for i in active}
        capped = [i for i in active if quota[i] >= upper[i]-assigned[i]]
        if capped:
            for i in capped:
                n = upper[i]-assigned[i]
                assigned[i] += n
                remainder -= n
            continue
        floors = {i: quota[i].numerator // quota[i].denominator for i in active}
        for i in active:
            assigned[i] += floors[i]
            remainder -= floors[i]
        priorities = sorted(active, key=lambda i: (-(quota[i]-floors[i]), rank[i]))
        require(0 <= remainder <= len(priorities), "internal remainder invariant")
        for i in priorities[:remainder]:
            assigned[i] += 1
        remainder = 0
    require(sum(assigned.values()) == total and all(lower[i] <= assigned[i] <= upper[i] for i in ids),
            "internal reconciliation invariant")
    return receipt(data, method, "OK", total=total, allocation=[{"id": i, "amount": assigned[i]} for i in ids])


def evaluate(data):
    require(type(data) is dict and type(data.get("operation")) is str, "operation required")
    if data["operation"] == "gap":
        return gap(data)
    if data["operation"] == "allocate":
        return allocate(data)
    raise Invalid("unsupported operation")


def parse(raw):
    require(len(raw) <= LIMIT, "input exceeds byte limit")
    return json.loads(raw.decode("utf-8"), parse_float=Decimal,
                      parse_constant=constant, object_pairs_hook=unique_object)


def main():
    try:
        result = evaluate(parse(sys.stdin.buffer.read(LIMIT+1)))
    except (ValueError, ArithmeticError, RecursionError) as err:
        # Do not echo user data or exception representations.
        print(json.dumps({"status": "INVALID", "error": str(err) if isinstance(err, Invalid) else "malformed input"}))
        return 2
    print(json.dumps(result, ensure_ascii=True))
    return 0 if result["status"] == "OK" else 3


if __name__ == "__main__":
    sys.exit(main())
