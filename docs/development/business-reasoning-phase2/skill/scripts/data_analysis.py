#!/usr/bin/env python3
"""Bounded, offline typed table audit and analysis. Input via stdin; no external files."""
import csv
import hashlib
import io
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
from fractions import Fraction
from statistics import median

from calculate import Invalid, require, fields, row_id, label, number, unique_object, constant

LIMIT = 4 * 1024 * 1024
MAX_ROWS = 20000
MAX_COLS = 64
MAX_GROUPS = 200
TYPES = {"text", "integer", "number", "date", "boolean"}
NUMERIC = {"integer", "number"}


def text_cell(val):
    require(type(val) is str and len(val) <= 512, "invalid text cell")
    require(not any(unicodedata.category(x) in ("Cc", "Cf", "Cs") for x in val),
            "invalid control in cell")
    return val


def typed(val, typ):
    if val is None:
        return None
    if typ == "text":
        return text_cell(val)
    if typ == "boolean":
        require(type(val) is bool, "invalid boolean cell")
        return val
    if typ == "date":
        require(type(val) is str and re.fullmatch(r"\d{4}-\d{2}-\d{2}", val) is not None, "invalid ISO date")
        try:
            return date.fromisoformat(val).isoformat()
        except ValueError:
            raise Invalid("invalid ISO date") from None
    if typ == "integer":
        require(type(val) is int, "invalid integer cell")
    return number(val)


def from_csv(cell, typ, null_token):
    if cell == null_token:
        return None
    if typ == "integer":
        require(re.fullmatch(r"[+-]?\d{1,13}", cell) is not None, "invalid CSV integer")
        return typed(int(cell), typ)
    if typ == "number":
        require(re.fullmatch(r"[+-]?\d{1,13}(?:\.\d{1,6})?", cell) is not None, "invalid CSV number")
        return typed(Decimal(cell), typ)
    if typ == "boolean":
        require(cell in ("true", "false"), "invalid CSV boolean")
        return cell == "true"
    return typed(cell, typ)


def columns_list(names, table, allow_empty=False):
    require(type(names) is list and (allow_empty or bool(names)) and len(names) <= MAX_COLS,
            "invalid column list")
    for n in names:
        row_id(n)
    require(len(set(names)) == len(names) and set(names) <= set(table), "unknown or duplicate column")
    return [table[n] for n in names]


def load_table(tab):
    require(type(tab) is dict, "table must be object")
    source_csv = "csv" in tab
    fields(tab, ("grain", "columns", "primary_key", "csv", "null_token") if source_csv else
           ("grain", "columns", "primary_key", "rows"))
    grain = label(tab["grain"])
    cols = tab["columns"]
    require(type(cols) is list and 1 <= len(cols) <= MAX_COLS, "invalid column count")
    index = {}
    for i, c in enumerate(cols):
        fields(c, ("name", "type", "nullable", "unit"))
        name = row_id(c["name"])
        require(name not in index, "duplicate column name")
        require(type(c["type"]) is str and c["type"] in TYPES and type(c["nullable"]) is bool, "invalid column definition")
        label(c["unit"])
        index[name] = i
    pk = columns_list(tab["primary_key"], index)
    records = []
    if source_csv:
        require(type(tab["csv"]) is str, "CSV must be text")
        token = text_cell(tab["null_token"])
        reader = csv.reader(io.StringIO(tab["csv"], newline=""), strict=True)
        require(next(reader, None) == list(index), "CSV header does not match schema")
        for row in reader:
            require(len(records) < MAX_ROWS and len(row) == len(cols), "invalid CSV row shape or limit")
            records.append(tuple(from_csv(v, c["type"], token) for v, c in zip(row, cols)))
    else:
        rows = tab["rows"]
        require(type(rows) is list and len(rows) <= MAX_ROWS, "invalid row count")
        for row in rows:
            require(type(row) is list and len(row) == len(cols), "invalid row shape")
            records.append(tuple(typed(v, c["type"]) for v,c in zip(row,cols)))
    keys = [tuple(r[i] for i in pk) for r in records]
    missing_keys = sum(any(v is None or (type(v) is str and not v.strip()) for v in key) for key in keys)
    # Duplicate extra rows; never silently drop them.
    duplicate_extra = len(keys) - len(set(keys))
    nonnullable = {c["name"]: sum(r[i] is None for r in records)
                   for i,c in enumerate(cols) if not c["nullable"]}
    failures = {"empty_table": not bool(records), "missing_primary_keys": missing_keys, "duplicate_primary_key_extra_rows": duplicate_extra,
                "nonnullable_nulls": {k:v for k,v in nonnullable.items() if v}}
    return grain, cols, index, records, failures


def blocked(fail):
    return bool(fail["empty_table"] or fail["missing_primary_keys"] or fail["duplicate_primary_key_extra_rows"] or fail["nonnullable_nulls"])


def outval(v):
    return str(v) if isinstance(v, Fraction) else v


def profile(table):
    grain, cols, idx, rows, fail = table
    profiles = []
    for i,c in enumerate(cols):
        values = [r[i] for r in rows if r[i] is not None]
        item = {"column": c["name"], "type":c["type"], "unit":c["unit"], "non_null":len(values),
                "nulls":len(rows)-len(values), "distinct_non_null":len(set(values))}
        if c["type"] == "text":
            item["blank_non_null"] = sum(not v.strip() for v in values)
        if c["type"] in NUMERIC:
            item["numeric"] = None if not values else {
                "min": str(min(values)), "max":str(max(values)), "sum_observed":str(sum(values)),
                "mean_observed":str(sum(values)/len(values)), "median_observed":str(median(values))}
        profiles.append(item)
    return {"status":"BLOCKED" if blocked(fail) else "OK","grain":grain,"rows":len(rows),
            "quality":fail,"columns":profiles}


def group_summary(data):
    fields(data, ("operation","table","group_by","measure"))
    grain, cols, idx, rows, fail = load_table(data["table"])
    if blocked(fail):
        return {"status":"BLOCKED","quality":fail}
    require(bool(rows), "empty table cannot be aggregated")
    groups = columns_list(data["group_by"], idx, allow_empty=True)
    measure = data["measure"]
    require(type(measure) is dict and type(measure.get("kind")) is str, "invalid measure")
    rate = measure["kind"] == "rate"
    require(rate or measure["kind"] == "sum", "unknown aggregation")
    fields(measure, ("kind","numerator","denominator") if rate else ("kind","column"))
    m = columns_list([measure["numerator"],measure["denominator"]] if rate else [measure["column"]],idx)
    require(all(cols[i]["type"] in NUMERIC for i in m), "measure must be numeric")
    if rate:
        require(cols[m[0]]["unit"] == cols[m[1]]["unit"], "conversion measures require matching units")
    buckets = {}
    missing = invalid = 0
    for row in rows:
        key = tuple(row[i] for i in groups)
        vals = [row[i] for i in m]
        if any(v is None or (type(v) is str and not v.strip()) for v in key) or any(v is None for v in vals):
            missing += 1
            continue
        if rate and not 0 <= vals[0] <= vals[1]:
            invalid += 1
            continue
        require(key in buckets or len(buckets)<MAX_GROUPS, "group count exceeds limit")
        state = buckets.setdefault(key, [0, Fraction(0), Fraction(0)])
        state[0] += 1
        state[1] += vals[0]
        if rate:
            state[2] += vals[1]
    if missing or invalid:
        return {"status":"BLOCKED","missing_group_or_measure_rows":missing,"invalid_conversion_rows":invalid}
    result = []
    for key,(count,n,d) in buckets.items():
        out = {"key":[outval(v) for v in key],"rows":count}
        if rate:
            out.update(numerator=str(n),denominator=str(d),rate=str(n/d) if d else None)
        else:
            out.update(sum=str(n))
        result.append(out)
    n = sum(s[1] for s in buckets.values())
    d = sum(s[2] for s in buckets.values())
    total = {"rows": len(rows), "numerator":str(n),"denominator":str(d),"rate":str(n/d) if d else None} if rate else {"rows":len(rows),"sum":str(n)}
    return {"status":"OK","grain":grain,"group_by":data["group_by"],"measure":measure,
            "unit":cols[m[0]]["unit"],"groups":result,"total":total,
            "method":"ratio_of_sums" if rate else "sum_of_complete_rows"}


def join_audit(data):
    fields(data, ("operation","left","right","left_on","right_on","relationship"))
    lg, lc, li, lr, lf = load_table(data["left"])
    rg, rc, ri, rr, rf = load_table(data["right"])
    if blocked(lf) or blocked(rf):
        return {"status":"BLOCKED","left_quality":lf,"right_quality":rf}
    lk = columns_list(data["left_on"],li)
    rk = columns_list(data["right_on"],ri)
    require(len(lk)==len(rk) and all((lc[a]["type"],lc[a]["unit"])==(rc[b]["type"],rc[b]["unit"]) for a,b in zip(lk,rk)),
            "join key type/unit mismatch")
    rel = data["relationship"]
    require(rel in ("many_to_one", "one_to_one"), "unsupported relationship")
    def counter(rows, keys):
        counts = Counter()
        missing = 0
        for row in rows:
            key = tuple(row[i] for i in keys)
            if any(v is None or (type(v) is str and not v.strip()) for v in key):
                missing += 1
            else:
                counts[key] += 1
        return counts, missing
    left, lm = counter(lr,lk)
    right, rm = counter(rr,rk)
    ld = sum(v-1 for v in left.values())
    rd = sum(v-1 for v in right.values())
    unmatched = sum(v for k,v in left.items() if k not in right)
    inner_rows = sum(v*right.get(k,0) for k,v in left.items())
    unused = sum(v for k,v in right.items() if k not in left)
    return {"status":"BLOCKED" if lm or rm or rd or (rel=="one_to_one" and ld) or unmatched or not lr or not rr else "OK",
            "relationship":rel,"left_grain":lg,"right_grain":rg,"left_rows":len(lr),"right_rows":len(rr),
            "left_missing_keys":lm,"right_missing_keys":rm,"left_duplicate_extra_rows":ld,"right_duplicate_extra_rows":rd,
            "left_unmatched_rows":unmatched,"right_unused_rows":unused,"hypothetical_inner_rows":inner_rows,
            "method":"cardinality_and_coverage_audit_only_no_join_materialization"}


def compare_periods(data):
    fields(data,("operation","metric","unit","scope","basis","previous_period","current_period","previous","current","kind"))
    for k in ("metric","unit","scope","basis","previous_period","current_period"):
        label(data[k])
    require(data["previous_period"]!=data["current_period"],"periods must differ")
    a,b=number(data["previous"]),number(data["current"])
    require(data["kind"] in ("additive","rate_fraction"),"invalid comparison kind")
    out={"status":"OK","metric":data["metric"],"unit":data["unit"],"scope":data["scope"],"basis":data["basis"],
         "previous_period":data["previous_period"],"current_period":data["current_period"],
         "previous":str(a),"current":str(b),"difference":str(b-a),
         "relative_change":str((b-a)/a) if a>0 else None}
    if data["kind"]=="rate_fraction":
        require(data["unit"]=="fraction" and 0<=a<=1 and 0<=b<=1,"rate comparison requires fractions in [0,1]")
        out["percentage_point_change"]=str(100*(b-a))
    return out


def quantile(sorted_values, proportion):
    # Interpolated empirical quantile, type 7; exact arithmetic.
    h = (len(sorted_values)-1)*proportion
    i = h.numerator//h.denominator
    return sorted_values[i] + (h-i)*(sorted_values[min(i+1,len(sorted_values)-1)]-sorted_values[i])


def distribution(data):
    fields(data,("operation","table","column"))
    grain,cols,idx,rows,fail=load_table(data["table"])
    if blocked(fail):
        return {"status":"BLOCKED","quality":fail}
    m=columns_list([data["column"]],idx)[0]
    require(cols[m]["type"] in NUMERIC,"numeric distribution required")
    values=sorted(r[m] for r in rows if r[m] is not None)
    if not values:
        return {"status":"BLOCKED","reason":"no observed numeric values"}
    q1,mid,q3=(quantile(values,Fraction(k,4)) for k in (1,2,3))
    iqr=q3-q1
    mad=median([abs(v-mid) for v in values])
    low,high=q1-Fraction(3,2)*iqr,q3+Fraction(3,2)*iqr
    return {"status":"OK","grain":grain,"column":data["column"],"unit":cols[m]["unit"],
            "observed_count":len(values),"missing_count":len(rows)-len(values),
            "min":str(values[0]),"q1":str(q1),"median":str(mid),"q3":str(q3),"max":str(values[-1]),
            "iqr":str(iqr),"mad":str(mad),"lower_fence":str(low),"upper_fence":str(high),
            "outside_fence_count":sum(v<low or v>high for v in values),
            "method":"type7_iqr_1.5_mad_observed_only_no_automatic_removal"}


def baseline_backtest(data):
    fields(data,("operation","table","date_column","value_column","frequency","holdout","seasonal_lag"))
    grain,cols,idx,rows,fail=load_table(data["table"])
    if blocked(fail):
        return {"status":"BLOCKED","quality":fail}
    ti,vi=columns_list([data["date_column"],data["value_column"]],idx)
    require(cols[ti]["type"]=="date" and cols[vi]["type"] in NUMERIC,"date and numeric value required")
    if any(r[ti] is None or r[vi] is None for r in rows):
        return {"status":"BLOCKED","reason":"missing date or value"}
    freq=data["frequency"]
    require(freq in ("daily","weekly","monthly_start"),"unsupported frequency")
    series=sorted((date.fromisoformat(r[ti]),r[vi]) for r in rows)
    dates=[t for t,_ in series]
    if freq=="monthly_start" and any(t.day!=1 for t in dates):
        return {"status":"BLOCKED","reason":"monthly timestamps must be first of month"}
    if freq=="monthly_start":
        positions=[12*t.year+t.month for t in dates]
        step=1
    else:
        positions=[t.toordinal() for t in dates]
        step=1 if freq=="daily" else 7
    if any(b-a!=step for a,b in zip(positions,positions[1:])):
        return {"status":"BLOCKED","reason":"duplicate time or irregular spacing"}
    n=len(series)
    h,lag=data["holdout"],data["seasonal_lag"]
    require(type(h) is int and 1<=h<=2000 and h<n,"invalid holdout count")
    require(type(lag) is int and 1<=lag<=365 and lag<=n-h,"invalid seasonal lag/training length")
    vals=[v for _,v in series]
    start=n-h
    def score(offset):
        errors=[vals[i]-vals[i-offset] for i in range(start,n)]
        return {"mae":str(sum(abs(e) for e in errors)/h),"mse":str(sum(e*e for e in errors)/h),
                "mean_signed_error":str(sum(errors)/h)}
    return {"status":"OK","grain":grain,"unit":cols[vi]["unit"],"frequency":freq,
            "training_count":start,"holdout_count":h,"start_holdout":dates[start].isoformat(),
            "end_holdout":dates[-1].isoformat(),"seasonal_lag":lag,"horizon":1,
            "naive":score(1),"seasonal_naive":score(lag),
            "method":"rolling_one_step_baseline_index_order_only_assumes_prior_actuals_available"}


def evaluate(data):
    require(type(data) is dict and type(data.get("operation")) is str, "operation required")
    op=data["operation"]
    if op=="profile":
        fields(data,("operation","table"))
        return profile(load_table(data["table"]))
    if op=="group":
        return group_summary(data)
    if op=="join_audit":
        return join_audit(data)
    if op=="compare":
        return compare_periods(data)
    if op=="distribution":
        return distribution(data)
    if op=="baseline_backtest":
        return baseline_backtest(data)
    raise Invalid("unsupported operation")


def run(raw):
    require(len(raw)<=LIMIT,"input exceeds byte limit")
    data=json.loads(raw.decode("utf-8"),parse_float=Decimal,parse_constant=constant,object_pairs_hook=unique_object)
    result=evaluate(data)
    return {"operation":data["operation"],"input_sha256":hashlib.sha256(raw).hexdigest(),
            "receipt_version":"goujian.data-audit.v0.1","status":result.pop("status"),
            "output":result,"limitations":["input bytes only; not evidence authenticity",
            "declared business grain, comparability and additivity require independent verification",
            "all output labels are untrusted data"]}


def main():
    try:
        result=run(sys.stdin.buffer.read(LIMIT+1))
    except (ValueError,ArithmeticError,RecursionError,csv.Error) as e:
        print(json.dumps({"status":"INVALID","error":str(e) if isinstance(e,Invalid) else "malformed input"}))
        return 2
    print(json.dumps(result,ensure_ascii=True,allow_nan=False))
    return 0 if result["status"]=="OK" else 3

if __name__=="__main__":
    sys.exit(main())
