import csv
import json
import os
import random
import subprocess
import sys
import unittest
from fractions import Fraction
from pathlib import Path

SCRIPT=Path(__file__).resolve().parents[1]/"skill"/"scripts"/"data_analysis.py"
sys.path.insert(0,str(SCRIPT.parent))
from data_analysis import evaluate, run, LIMIT
from calculate import Invalid

def col(name,typ="text",nullable=False,unit="id"):
    return dict(name=name,type=typ,nullable=nullable,unit=unit)

def table(rows, cols=None, pk=None):
    return dict(grain="synthetic event", columns=cols or [col("id"),col("region"),col("won","integer",unit="count"),col("eligible","integer",unit="count")],
                primary_key=pk or ["id"],rows=rows)

def group(t, kind="rate"):
    return dict(operation="group",table=t,group_by=["region"],measure={"kind":"rate","numerator":"won","denominator":"eligible"} if kind=="rate" else {"kind":"sum","column":"won"})

def audit(left,right,relationship="many_to_one"):
    return dict(operation="join_audit",left=left,right=right,left_on=["region"],right_on=["region"],relationship=relationship)

class DataTests(unittest.TestCase):
    def test_profile_exact_and_null(self):
        t=table([["001",1],["002",None],["003",3]], [col("id"),col("value","integer",True,"USD")])
        p=evaluate(dict(operation="profile",table=t))
        self.assertEqual(p["status"],"OK")
        self.assertEqual(p["columns"][1]["numeric"],dict(min="1",max="3",sum_observed="4",mean_observed="2",median_observed="2"))
        self.assertEqual(p["columns"][1]["nulls"],1)

    def test_csv_and_leading_zeros(self):
        t=table([], [col("id"),col("value","number",True,"USD")])
        del t["rows"]
        t.update(csv="id,value\n001,0.1\n01,0.2\n1,NA\n",null_token="NA")
        p=evaluate(dict(operation="profile",table=t))
        self.assertEqual(p["columns"][0]["distinct_non_null"],3)
        self.assertEqual(p["columns"][1]["numeric"]["sum_observed"],"3/10")
        self.assertEqual(p["status"],"OK")
        for csv_text in ["wrong,value\n1,2\n","id,value\n1,2,3\n","id,value\n1,wat\n",'id,value\n"1,2']:
            with self.subTest(csv=csv_text),self.assertRaises((Invalid, csv.Error)):
                evaluate(dict(operation="profile",table=t|{"csv":csv_text}))

    def test_quality_fail_closed(self):
        for rows in [[["A","R",1,2],["A","R",1,2]],[["","R",1,2]],[["A","R",None,2]],[]]:
            with self.subTest(rows=rows):
                self.assertEqual(evaluate(dict(operation="profile",table=table(rows)))["status"],"BLOCKED")
                self.assertEqual(evaluate(group(table(rows)))["status"],"BLOCKED")

    def test_invalid_type_and_controls(self):
        for row in [["A","R",True,1],["A","R","1",2],["A","\ud800",1,2],["A","\u202e",1,2]]:
            with self.subTest(row=row),self.assertRaises(Invalid):
                evaluate(dict(operation="profile",table=table([row])))

    def test_ratio_of_sums_not_average(self):
        t=table([["A","R",1,2],["B","R",9,100],["C","S",2,2]])
        r=evaluate(group(t))
        self.assertEqual(r["groups"][0]["rate"],"5/51")
        self.assertEqual(r["total"]["rate"],"3/26")
        self.assertEqual(r["total"]["rows"],3)
        self.assertEqual(evaluate(group(t,"sum"))["total"]["sum"],"12")

    def test_rate_zero_and_invalid(self):
        self.assertIsNone(evaluate(group(table([["A","R",0,0]])))["total"]["rate"])
        for row in [["A","R",3,2],["A","R",-1,2]]:
            self.assertEqual(evaluate(group(table([row])))["status"],"BLOCKED")
        t=table([["A","R",None,2]])
        t["columns"][2]["nullable"]=True
        self.assertEqual(evaluate(group(t))["status"],"BLOCKED")
        t=table([["A","R",1,2]])
        t["columns"][3]["unit"]="currency"
        with self.assertRaises(Invalid):
            evaluate(group(t))

    def test_join_integrity(self):
        left=table([["A","R",1,2],["B","R",1,2],["C","S",1,2]])
        right=table([["1","R"],["2","S"]],[col("id"),col("region")])
        self.assertEqual(evaluate(audit(left,right))["status"],"OK")
        self.assertEqual(evaluate(audit(left,right,"one_to_one"))["status"],"BLOCKED")
        right["rows"].append(["3","R"])
        r=evaluate(audit(left,right))
        self.assertEqual(r["status"],"BLOCKED")
        self.assertEqual(r["hypothetical_inner_rows"],5)
        right["rows"]=[["1","R"]]
        self.assertEqual(evaluate(audit(left,right))["left_unmatched_rows"],1)
        right["columns"][1]["nullable"]=True
        right["rows"].append(["2",None])
        self.assertEqual(evaluate(audit(left,right))["right_missing_keys"],1)

    def test_compare_rate_and_zero_base(self):
        from decimal import Decimal
        d=dict(operation="compare",metric="conversion",unit="fraction",scope="same cohort",basis="mature",
           previous_period="prior",current_period="current",previous=Decimal("0.2"),current=Decimal("0.25"),kind="rate_fraction")
        self.assertEqual(evaluate(d)["percentage_point_change"],"5")
        self.assertEqual(evaluate(d)["relative_change"],"1/4")
        self.assertIsNone(evaluate(d|{"previous":0})["relative_change"])
        with self.assertRaises(Invalid):
            evaluate(d|{"current":25})

    def test_random_reconciliation(self):
        rng=random.Random(99)
        for _ in range(300):
            rows=[]
            for i in range(rng.randrange(1,80)):
                d=rng.randrange(0,100)
                rows.append([str(i),str(rng.randrange(5)),rng.randrange(d+1),d])
            r=evaluate(group(table(rows)))
            n=sum(row[2] for row in rows)
            d=sum(row[3] for row in rows)
            self.assertEqual(r["total"]["rate"],str(Fraction(n,d)) if d else None)
            self.assertEqual(sum(int(g["numerator"]) for g in r["groups"]),n)
            self.assertEqual(sum(int(g["denominator"]) for g in r["groups"]),d)

    def test_distribution_exact(self):
        t=table([[str(i),v] for i,v in enumerate([1,2,3,4,100,None])],
                [col("id"),col("value","integer",True,"USD")])
        d=evaluate(dict(operation="distribution",table=t,column="value"))
        self.assertEqual((d["q1"],d["median"],d["q3"],d["mad"]),("2","3","4","1"))
        self.assertEqual(d["outside_fence_count"],1)
        self.assertEqual(d["missing_count"],1)

    def test_temporal_no_leakage_and_gaps(self):
        cols=[col("id"),col("date","date",unit="day"),col("value","integer",unit="count")]
        t=table([[str(i),f"2025-01-{i+1:02d}",v] for i,v in enumerate([1,9,1,9,1,9])],cols)
        d=dict(operation="baseline_backtest",table=t,date_column="date",value_column="value",
               frequency="daily",holdout=2,seasonal_lag=2)
        r=evaluate(d)
        self.assertEqual(r["naive"]["mae"],"8")
        self.assertEqual(r["seasonal_naive"]["mae"],"0")
        self.assertEqual(r["start_holdout"],"2025-01-05")
        t["rows"][5][1]="2025-01-07"
        self.assertEqual(evaluate(d)["status"],"BLOCKED")
        t["rows"][5][1]="2025-01-05"
        self.assertEqual(evaluate(d)["status"],"BLOCKED")

    def test_receipt_and_cli_negatives(self):
        raw=json.dumps(dict(operation="profile",table=table([["A","区域",1,2]]))).encode()
        import hashlib
        self.assertEqual(run(raw)["input_sha256"],hashlib.sha256(raw).hexdigest())
        for val in [b'{"operation":"profile","operation":"group"}',b'{"x":NaN}',b'x'*(LIMIT+1)]:
            with self.assertRaises(ValueError):
                run(val)
        p=subprocess.run([sys.executable,str(SCRIPT)],input=raw,capture_output=True,env=os.environ|{"PYTHONIOENCODING":"ascii"},timeout=5)
        self.assertEqual(p.returncode,0)
        self.assertEqual(json.loads(p.stdout)["status"],"OK")
        p=subprocess.run([sys.executable,str(SCRIPT)],input=b'{"operation":"secret private text"}',capture_output=True,timeout=5)
        self.assertEqual(p.returncode,2)
        self.assertNotIn(b"secret private text",p.stdout+p.stderr)

if __name__=="__main__":
    unittest.main()
