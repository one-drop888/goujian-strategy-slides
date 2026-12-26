import copy
import itertools
import json
import os
import random
import subprocess
import sys
import unittest
from decimal import Decimal
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "skill" / "scripts" / "calculate.py"
sys.path.insert(0, str(SCRIPT.parent))
from calculate import evaluate, parse, Invalid, LIMIT


def gap():
    return dict(operation="gap", metric="revenue", unit="USD", period="month", scope="all",
                target_total=100, actual_total=80,
                rows=[dict(id="A",target=60,actual=50),dict(id="B",target=40,actual=30)])


def allocation(total, weights, caps, mins=None, order=None):
    ids = [chr(65+i) for i in range(len(weights))]
    return dict(operation="allocate",total=total,unit="slots",period="month",scope="all",
                tie_order=order or ids, rows=[dict(id=i,weight=w,min=m,max=c)
                    for i,w,m,c in zip(ids,weights,mins or [0]*len(ids),caps)])


class CalcTests(unittest.TestCase):
    def test_c06(self):
        r = evaluate(gap())["output"]
        self.assertEqual(r["gap"], "20")
        self.assertEqual(r["attainment"], "4/5")
        self.assertEqual([x["gap"] for x in r["rows"]], ["10","10"])

    def test_decimal_zero(self):
        data = gap()
        data.update(target_total=Decimal("0.1"), actual_total=Decimal("0.2"),
                    rows=[dict(id="A",target=0,actual=Decimal("0.1")),
                          dict(id="B",target=Decimal("0.1"),actual=Decimal("0.1"))])
        result = evaluate(data)["output"]
        self.assertEqual(result["gap"], "-1/10")
        self.assertIsNone(result["rows"][0]["attainment"])

    def test_bad_gap(self):
        for change in [dict(target_total=99), dict(target_total=None), dict(actual_total=True),
                       dict(rows=[dict(id="X",target=100,actual=80,unit="other")]),
                       dict(rows=[dict(id="X",target=100,actual=80),dict(id="X",target=0,actual=0)]),
                       dict(rows=[dict(id="X",target=100,actual=None)])]:
            with self.subTest(change=change), self.assertRaises(Invalid):
                evaluate(gap() | change)

    def test_c21(self):
        out = evaluate(allocation(100,[55,45],[100,100]))["output"]
        self.assertEqual([r["amount"] for r in out["allocation"]],[55,45])

    def test_c22(self):
        r=evaluate(allocation(200,[1,1,1],[70,60,50]))
        self.assertEqual(r["status"],"BLOCKED")
        self.assertEqual(r["output"]["eligible_maximum"],180)

    def test_c25(self):
        out=evaluate(allocation(10,[33,33,34],[10,10,10]))["output"]
        self.assertEqual([r["amount"] for r in out["allocation"]],[3,3,4])
        out=evaluate(allocation(1,[1,1],[1,1],order=["B","A"]))["output"]
        self.assertEqual([r["amount"] for r in out["allocation"]],[0,1])

    def test_clipping_and_minimum(self):
        out=evaluate(allocation(100,[8,1,1],[30,100,100],[10,10,10]))["output"]
        self.assertEqual([r["amount"] for r in out["allocation"]],[30,35,35])

    def test_zero_weight(self):
        data=allocation(10,[0,1],[10,10],[3,0])
        self.assertEqual([r["amount"] for r in evaluate(data)["output"]["allocation"]],[3,7])
        self.assertEqual(evaluate(allocation(10,[0,1],[10,2]))["status"],"BLOCKED")

    def test_invalid_allocation(self):
        base=allocation(4,[1,1],[4,4])
        mods=[dict(total=4.0),dict(total=True),dict(total=-1),dict(tie_order=["A","A"]),
              dict(tie_order=["A"]),dict(rows=[dict(id="A",weight=-1,min=0,max=4)]),
              dict(rows=[dict(id="A",weight=0,min=0,max=4)]),
              dict(rows=[dict(id="A",weight=1,min=5,max=4)]),
              dict(total=10**9+1)]
        for mod in mods:
            with self.subTest(mod=mod),self.assertRaises(Invalid):
                evaluate(base | mod)

    def test_exhaustive_small_invariants(self):
        cases=0
        for caps in itertools.product(range(3),repeat=2):
            for mins in itertools.product(*(range(c+1) for c in caps)):
                for weights in [(1,1),(1,2),(0,1),(1,0)]:
                    for total in range(6):
                        result=evaluate(allocation(total,weights,caps,mins))
                        feasible=sum(mins)<=total<=sum(c if w else m for c,w,m in zip(caps,weights,mins))
                        self.assertEqual(result["status"],"OK" if feasible else "BLOCKED")
                        if feasible:
                            ans=[r["amount"] for r in result["output"]["allocation"]]
                            self.assertEqual(sum(ans),total)
                            self.assertTrue(all(m<=a<=c for m,a,c in zip(mins,ans,caps)))
                            self.assertTrue(all(w or a==m for w,a,m in zip(weights,ans,mins)))
                        cases+=1
        self.assertEqual(cases,864)

    def test_large_and_random_invariants(self):
        rng=random.Random(42)
        for _ in range(1000):
            n=rng.randrange(2,12)
            caps=[rng.randrange(100) for _ in range(n)]
            mins=[rng.randrange(c+1) for c in caps]
            weights=[rng.randrange(1,100) for _ in caps]
            total=rng.randrange(sum(mins),sum(caps)+1)
            out=evaluate(allocation(total,weights,caps,mins))["output"]["allocation"]
            ans=[r["amount"] for r in out]
            self.assertEqual(sum(ans),total)
            self.assertTrue(all(m<=a<=c for m,a,c in zip(mins,ans,caps)))
        out=evaluate(allocation(10**9,[1,1],[10**9,10**9]))["output"]
        self.assertEqual([r["amount"] for r in out["allocation"]],[500000000,500000000])

    def test_parse_negative(self):
        for raw in [b'{"operation":"gap","operation":"allocate"}',b'{"x":NaN}',b'{"x":Infinity}',b'x'*(LIMIT+1)]:
            with self.subTest(n=len(raw)),self.assertRaises(ValueError):
                parse(raw)

    def test_unicode_stdout_and_invalid_labels(self):
        for bad in ["\ud800","\u202e","\x7f"]:
            p=subprocess.run([sys.executable,str(SCRIPT)],input=json.dumps(gap() | {"scope":bad}),
                             text=True,capture_output=True,timeout=5)
            self.assertEqual(p.returncode,2)
            self.assertEqual(json.loads(p.stdout)["status"],"INVALID")
            self.assertNotIn("Traceback",p.stderr)
        p=subprocess.run([sys.executable,str(SCRIPT)],input=json.dumps(gap() | {"scope":"合成场景"}),
                         text=True,capture_output=True,timeout=5,env=os.environ | {"PYTHONIOENCODING":"ascii"})
        self.assertEqual(p.returncode,0)
        self.assertEqual(json.loads(p.stdout)["scope"],"合成场景")

    def test_negative_target_attainment(self):
        data=gap() | {"target_total":-10,"actual_total":-5,
                      "rows":[{"id":"A","target":-10,"actual":-5}]}
        self.assertIsNone(evaluate(data)["output"]["attainment"])

    def test_cli_exit_and_fail_closed(self):
        for data,expected in [(gap(),0),(allocation(200,[1,1],[1,1]),3),({"operation":"unknown"},2)]:
            p=subprocess.run([sys.executable,str(SCRIPT)],input=json.dumps(data),text=True,capture_output=True,timeout=5)
            self.assertEqual(p.returncode,expected)
            self.assertIn("status",json.loads(p.stdout))
        p=subprocess.run([sys.executable,str(SCRIPT)],input='{"operation":"gap","private":"DO NOT ECHO"}',
                         text=True,capture_output=True,timeout=5)
        self.assertNotIn("DO NOT ECHO",p.stdout+p.stderr)

if __name__ == "__main__":
    unittest.main()
