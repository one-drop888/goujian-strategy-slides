import json, random, sys, unittest, re
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"skill"/"scripts"))
from business_models import evaluate, run
from calculate import Invalid

def req(recipe,rows,additive=True):
    return dict(recipe=recipe,period="synthetic month",scope="synthetic regions",basis="comparable",currency="USD",
                metric_unit="count",additive_rows=additive,rows=rows)
def row(id,**kw):
    return dict(id=id,source="synthetic source",**kw)
def expected(plan,cell):
    return next(c["expected"] for c in plan["cells"] if c["cell"]==cell)
def allocation(rows,total=100,w=6000):
    return dict(recipe="target_allocation",period="synthetic month",scope="all",basis="validated synthetic",currency="none",
                total=total,market_weight_bp=w,rows=rows)

class ModelTests(unittest.TestCase):
    def test_performance(self):
        p=evaluate(req("performance",[row("A",actual=80,target=100,prior=50),row("B",actual=20,target=100,prior=50)]))
        self.assertEqual(expected(p,"F2"),"-20")
        self.assertEqual(expected(p,"G2"),"4/5")
        self.assertEqual(expected(p,"G4"),"1/2")
        self.assertEqual(expected(p,"I4"),"0")
        self.assertIn("SUM",next(c["formula"] for c in p["cells"] if c["cell"]=="C4"))

    def test_market(self):
        p=evaluate(req("market_forecast",[row("A",prior_market=1000,market_growth=Decimal(".1"),target_share=Decimal(".2"),capacity=200)]))
        self.assertEqual(expected(p,"G2"),"1100")
        self.assertEqual(expected(p,"H2"),"220")
        self.assertEqual(expected(p,"I2"),"200")
        self.assertEqual(expected(p,"J2"),"20")

    def test_funnel_weighted(self):
        p=evaluate(req("funnel",[row("A",leads=100,engaged=20,orders=10,fulfilled=5),row("B",leads=10,engaged=10,orders=9,fulfilled=9)]))
        self.assertEqual(expected(p,"J4"),"7/55")
        p=evaluate(req("funnel",[row("A",leads=0,engaged=0,orders=0,fulfilled=0)]))
        self.assertIsNone(expected(p,"J2"))
        with self.assertRaises(Invalid):
            evaluate(req("funnel",[row("A",leads=100,engaged=20,orders=21,fulfilled=5)]))

    def test_channel(self):
        p=evaluate(req("channel",[row("A",units=50,store_months=2,staff_months=10,orders=40,leads=100)]))
        self.assertEqual(expected(p,"H2"),"25")
        self.assertEqual(expected(p,"I2"),"5")
        self.assertEqual(expected(p,"J2"),"2/5")

    def test_economics(self):
        p=evaluate(req("economics",[row("A",volume=100,price=50,variable_cost=30,benefit_rate=Decimal(".25"),benefit_cost=8,fixed_cost=100,one_off_cost=50)]))
        self.assertEqual(expected(p,"J2"),"5000")
        self.assertEqual(expected(p,"K2"),"200")
        self.assertEqual(expected(p,"N2"),"1650")
        self.assertEqual(expected(p,"O2"),"33/100")
        self.assertEqual(expected(p,"O3"),"33/100")

    def test_policy_budget(self):
        p=evaluate(req("policy",[row("A",incremental_units=10,incremental_margin=50,eligible=100,takeup=Decimal(".2"),subsidy=10,fixed_cost=50,budget=200)]))
        self.assertEqual(expected(p,"J2"),"250")
        self.assertEqual(expected(p,"K2"),"250")
        self.assertEqual(expected(p,"L2"),"5")
        self.assertEqual(expected(p,"M2"),"-50")
        self.assertEqual(expected(p,"O2"),"BLOCKED")
        self.assertEqual(p["status"],"BLOCKED")

    def test_policy_near_boundary(self):
        v=row("A",incremental_units=1,incremental_margin=1,eligible=3,takeup=Decimal(".1"),subsidy=1,fixed_cost=0,budget=Decimal(".3"))
        p=evaluate(req("policy",[v]))
        self.assertEqual(p["status"],"BLOCKED")
        self.assertEqual(expected(p,"O2"),"NEEDS_REVIEW")
        with self.assertRaises(Invalid):
            evaluate(req("policy",[v|{"budget":Decimal("100000000000.000001")}]))
        with self.assertRaises(Invalid):
            evaluate(req("policy",[v|{"source":" =evil()"}]))

    def test_blocked_summary_and_no_exposure(self):
        p=evaluate(req("policy",[
            row("A",incremental_units=10,incremental_margin=50,eligible=100,takeup=Decimal(".2"),subsidy=10,fixed_cost=50,budget=150),
            row("B",incremental_units=10,incremental_margin=50,eligible=100,takeup=Decimal(".2"),subsidy=10,fixed_cost=50,budget=350)]))
        self.assertEqual(expected(p,"M4"),"0")
        self.assertEqual(expected(p,"O4"),"BLOCKED")
        p=evaluate(req("channel",[row("A",units=50,store_months=0,staff_months=0,orders=0,leads=0)]))
        self.assertIsNone(expected(p,"H2"))
        self.assertEqual(p["status"],"BLOCKED")
        self.assertEqual(expected(p,"L2"),"NEEDS_REVIEW")

    def test_allocation_exact(self):
        p=evaluate(allocation([row("A",market=70,history=40,capacity=100),row("B",market=30,history=60,capacity=100)]))
        self.assertEqual([expected(p,"K2"),expected(p,"K3")],["58","42"])
        self.assertEqual(expected(p,"O8"),"0")
        p=evaluate(allocation([row("A",market=33,history=0,capacity=0),row("B",market=33,history=0,capacity=10),row("C",market=34,history=0,capacity=10)],10,10000))
        self.assertEqual([expected(p,f"K{i}") for i in (2,3,4)],["3","3","4"])
        self.assertEqual(p["status"],"BLOCKED")
        self.assertEqual(expected(p,"O9"),"BLOCKED")
        self.assertIsNone(expected(p,"G2"))

    def test_random_target_oracle(self):
        rng=random.Random(8)
        for _ in range(500):
            n=rng.randrange(1,20)
            m=[rng.randrange(1,1000) for _ in range(n)]
            h=[rng.randrange(1,1000) for _ in range(n)]
            t=rng.randrange(0,10000); w=rng.choice([0,2000,5000,7000,10000])
            p=evaluate(allocation([row(str(i),market=a,history=b,capacity=10000) for i,(a,b) in enumerate(zip(m,h))],t,w))
            q=[t*(Fraction(w,10000)*Fraction(a,sum(m))+Fraction(10000-w,10000)*Fraction(b,sum(h))) for a,b in zip(m,h)]
            floors=[int(x) for x in q]
            rem=t-sum(floors)
            for i in sorted(range(n),key=lambda i:(-(q[i]-floors[i]),i))[:rem]:
                floors[i]+=1
            self.assertEqual([int(expected(p,f"K{i+2}")) for i in range(n)],floors)

    def test_fail_closed_and_formula_plan(self):
        good=req("performance",[row("A",actual=1,target=2,prior=0)],False)
        p=evaluate(good)
        self.assertIsNone(expected(p,"I2"))
        self.assertEqual(len(set(c["cell"] for c in p["cells"])),len(p["cells"]))
        for bad in [good|{"additive_rows":"true"},good|{"rows":[row("A",actual=True,target=2,prior=0)]},
                    good|{"rows":[row("A",actual=1,target=2,prior=None)]},good|{"rows":[row("A",actual=1,target=2,prior=0)|{"source":"=evil()"}]}]:
            with self.assertRaises(Invalid):
                evaluate(bad)
        raw=json.dumps(good).encode()
        self.assertEqual(run(raw)["status"],"BLOCKED")
        for c in p["cells"]:
            if c["kind"]=="formula":
                self.assertTrue(c["formula"].startswith("="))
                self.assertNotIn("[",c["formula"])
        with self.assertRaises(Invalid):
            evaluate(allocation([row("A",market=0,history=1,capacity=10)],10,5000))

if __name__=="__main__":unittest.main()
