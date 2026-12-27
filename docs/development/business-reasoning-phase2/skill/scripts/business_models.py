#!/usr/bin/env python3
"""Build bounded, editable spreadsheet formula plans, not XLSX files or approvals."""
import hashlib
import json
import sys
from fractions import Fraction
from math import gcd
from decimal import Decimal
from calculate import Invalid, require, fields, number, row_id, label, unique_object, constant

LIMIT = 1024 * 1024
MAX_ROWS = 200
# All business inputs are declared per row and use the same period/scope/unit
# as confirmed by the caller; no arbitrary formulas or data-supplied commands.


def column(idx):
    s = ""
    while idx:
        idx, r = divmod(idx-1, 26)
        s = chr(65+r)+s
    return s


def checked(v, kind):
    x = number(v)
    if kind in ("count", "positive_count"):
        require(x.denominator == 1 and x >= (1 if kind=="positive_count" else 0) and x <= 10**6, "invalid count")
    elif kind == "rate":
        require(0<=x<=1,"invalid rate fraction")
    elif kind == "growth":
        require(x>=-1,"growth less than -100%")
    elif kind in ("nonnegative","money"):
        require(x>=0,"negative input")
        if kind=="money":
            require((x*100).denominator==1,"money input must have at most two decimal places")
    # Bound typed numeric inputs to <=14 significant decimal digits for spreadsheet export.
    require(len(Decimal(v).normalize().as_tuple().digits)<=14,"input exceeds spreadsheet precision")
    return x


def ratio(n,d):
    return n/d if d>0 else None


def make_plan(data, spec):
    fields(data,("recipe","period","scope","basis","currency","metric_unit","additive_rows","rows"))
    for k in ("period","scope","basis","currency","metric_unit"):
        label(data[k])
    require(type(data["additive_rows"]) is bool,"additive rows declaration required")
    headers=spec["inputs"]
    rows=data["rows"]
    require(type(rows) is list and 1<=len(rows)<=MAX_ROWS,"invalid row count")
    outputs=spec["outputs"]
    cols=["id","source"]+[x[0] for x in headers]+[x[0] for x in outputs]+["input_valid","input_and_constraint_status"]
    inputs_index={k:column(i+3) for i,(k,_) in enumerate(headers)}
    cells=[]
    values=[]
    input_values=[]
    row_statuses=[]
    seen=set()
    for pos,row in enumerate(rows,2):
        fields(row,("id","source",*[x[0] for x in headers]))
        rid=row_id(row["id"])
        require(rid not in seen,"duplicate row id")
        seen.add(rid)
        source=label(row["source"])
        require(source.lstrip()[0] not in "=+-@","source must be literal, not formula-like")
        v={k:checked(row[k],kind) for k,kind in headers}
        spec["validate"](v)
        refs={k:f"{c}{pos}" for k,c in inputs_index.items()}
        expected=spec["compute"](v)
        valid_col=column(len(headers)+len(outputs)+3)
        valid_ref=f"{valid_col}{pos}"
        conditions=[]
        for k,kind in headers:
            r=refs[k]
            conditions.extend([f"ISNUMBER({r})",f"ABS({r})<=1000000000000",f"ROUND({r},6)={r}"])
            if kind in ("count","positive_count"):
                conditions.extend([f"{r}>={1 if kind=='positive_count' else 0}",f"{r}<=1000000",f"MOD({r},1)=0"])
            elif kind=="rate":
                conditions.extend([f"{r}>=0",f"{r}<=1"])
            elif kind=="growth":
                conditions.append(f"{r}>=-1")
            elif kind in ("money","nonnegative"):
                conditions.append(f"{r}>=0")
                if kind=="money":
                    conditions.append(f"ROUND({r},2)={r}")
            # conservative scale bound for edits and spreadsheet precision
            # allows up to 14 significant decimal digits; zero handled separately.
            conditions.append(f"IF({r}=0,TRUE,ROUND({r},13-INT(LOG10(MAX(ABS({r}),0.000001))))={r})")
        if data["recipe"]=="funnel":
            l,e,o,f=(refs[k] for k in ("leads","engaged","orders","fulfilled"))
            conditions.extend([f"{l}>={e}",f"{e}>={o}",f"{o}>={f}"])
        if data["recipe"]=="channel":
            conditions.append(f"{refs['orders']}<={refs['leads']}")
        validity="=IFERROR(AND("+",".join(conditions)+"),FALSE)"

        formulas=spec["formulas"](refs)
        require(len(expected)==len(outputs)==len(formulas),"internal recipe mismatch")
        grid=[{"cell":f"A{pos}","kind":"text","value":rid},{"cell":f"B{pos}","kind":"text","value":source}]
        for j,(k,kind) in enumerate(headers,3):
            grid.append({"cell":f"{column(j)}{pos}","kind":"input","value":str(v[k]),"input_kind":kind})
        for j,((k,unit),formula,val) in enumerate(zip(outputs,formulas,expected),len(headers)+3):
            grid.append({"cell":f"{column(j)}{pos}","kind":"formula","formula":f'=IFERROR(IF({valid_ref},{formula},""),"")',
                         "expected":None if val is None else str(val),"unit":unit})
        grid.append({"cell":valid_ref,"kind":"formula","formula":validity,"expected":True})
        result_ref=f"{column(len(headers)+len(outputs)+4)}{pos}"
        if data["recipe"]=="policy":
            headroom_ref=f"{column(len(headers)+len(outputs)+2)}{pos}"
            costref=f"{column(len(headers)+3)}{pos}"
            budgetref=refs["budget"]
            tolerance=max(Fraction(1,1000000),max(abs(v["budget"]),abs(expected[0]))*Fraction(1,10**12))
            eps=f"MAX(0.000001,MAX(ABS({budgetref}),ABS({costref}))*0.000000000001)"
            output_range=f"{column(len(headers)+3)}{pos}:{column(len(headers)+len(outputs)+2)}{pos}"
            check=f'=IF({valid_ref},IF({headroom_ref}<-{eps},"BLOCKED",IF(OR(ABS({headroom_ref})<={eps},COUNT({output_range})<{len(outputs)}),"NEEDS_REVIEW","OK")),"BLOCKED")'
            check_value="BLOCKED" if expected[-1]<-tolerance else "NEEDS_REVIEW" if abs(expected[-1])<=tolerance or any(x is None for x in expected) else "OK"
        else:
            output_range=f"{column(len(headers)+3)}{pos}:{column(len(headers)+len(outputs)+2)}{pos}"
            check=f'=IF({valid_ref},IF(COUNT({output_range})={len(outputs)},"OK","NEEDS_REVIEW"),"BLOCKED")'
            check_value="NEEDS_REVIEW" if any(x is None for x in expected) else "OK"
        row_statuses.append(check_value)
        grid.append({"cell":result_ref,"kind":"formula","formula":check,"expected":check_value})
        cells.extend(grid)
        values.append(expected)
        input_values.append(v)
    if data["additive_rows"]:
        # One terminal formula row, explicitly authorized disjoint additive groups.
        end=len(rows)+1
        t=end+1
        all_valid=f"COUNTIF({valid_col}2:{valid_col}{end},TRUE)={len(rows)}"
        totals={}
        inputs_add={
            "performance":["actual","target","prior"],"market_forecast":["prior_market","capacity"],
            "funnel":["leads","engaged","orders","fulfilled"],"channel":["units","store_months","staff_months","orders","leads"],
            "economics":["volume","fixed_cost","one_off_cost"],"policy":["incremental_units","eligible","fixed_cost","budget"]
        }[data["recipe"]]
        cells.append({"cell":f"A{t}","kind":"text","value":"Total"})
        for k in inputs_add:
            c=inputs_index[k]
            val=sum(v[k] for v in input_values)
            totals[k]=(f"{c}{t}",val)
            cells.append({"cell":f"{c}{t}","kind":"formula","formula":f'=IF({all_valid},SUM({c}2:{c}{end}),"")',"expected":str(val)})
        outcols={k:column(j) for j,(k,_) in enumerate(outputs,len(headers)+3)}
        additive_output={
            "performance":["variance","change"],"market_forecast":[k for k,_ in outputs],"funnel":[],
            "channel":[],"economics":["revenue","expected_benefit_expense","variable_expense","fixed_and_one_off","modeled_contribution"],
            "policy":["expected_program_cost","incremental_net_contribution","budget_headroom"]
        }[data["recipe"]]
        for k in additive_output:
            j=[n for n,_ in outputs].index(k)
            c=outcols[k]; val=sum(v[j] for v in values)
            totals[k]=(f"{c}{t}",val)
            cells.append({"cell":f"{c}{t}","kind":"formula","formula":f'=IF({all_valid},SUM({c}2:{c}{end}),"")',"expected":str(val)})
        ratios={
            "performance":[("attainment","actual","target"),("relative_change","change","prior")],
            "market_forecast":[], "funnel":[("engagement_rate","engaged","leads"),("order_rate","orders","engaged"),("fulfillment_rate","fulfilled","orders"),("overall_rate","fulfilled","leads")],
            "channel":[("units_per_store_month","units","store_months"),("units_per_staff_month","units","staff_months"),("order_rate","orders","leads")],
            "economics":[("contribution_rate","modeled_contribution","revenue")],"policy":[]
        }[data["recipe"]]
        for k,n,d in ratios:
            nr,nv=totals[n]; dr,dv=totals[d]; val=ratio(nv,dv)
            cells.append({"cell":f"{outcols[k]}{t}","kind":"formula","formula":f'=IF(AND({all_valid},{dr}>0),{nr}/{dr},"")',"expected":None if val is None else str(val)})
    end=len(rows)+1
    t=end+1
    checkcol=column(len(headers)+len(outputs)+4)
    cells.append({"cell":f"{checkcol}{t}","kind":"formula","formula":f'=IF(COUNTIF({checkcol}2:{checkcol}{end},"OK")={len(rows)},"OK","BLOCKED")',
                  "expected":"OK" if all(x=="OK" for x in row_statuses) else "BLOCKED"})
    return {"sheet":"Model","headers":cols,"cells":cells,"rows":len(rows),"recipe":data["recipe"],
            "period":data["period"],"scope":data["scope"],"basis":data["basis"],"currency":data["currency"],"metric_unit":data["metric_unit"],"additive_rows":data["additive_rows"],
            "limitations":spec["limits"],"status":"OK" if all(x=="OK" for x in row_statuses) else "BLOCKED"}


def no_check(_):
    pass


def f_ratio(n,d):
    return f'IF(AND(ISNUMBER({n}),ISNUMBER({d}),{d}>0),{n}/{d},"")'


def f_val(refs,expression,extra=""):
    conditions=",".join(f"ISNUMBER({r})" for r in refs)
    if extra:
        conditions+=","+extra
    return f'IF(AND({conditions}),{expression},"")'


def performance(v):
    a,t,p=v["actual"],v["target"],v["prior"]
    return [a-t,ratio(a,t),a-p,ratio(a-p,p)]


def performance_form(r):
    a,t,p=(r[k] for k in ("actual","target","prior"))
    return [f_val([a,t],f"{a}-{t}"),f_ratio(a,t),f_val([a,p],f"{a}-{p}"),
            f_val([a,p],f"({a}-{p})/{p}",f"{p}>0")]


def market(v):
    m=v["prior_market"]*(1+v["market_growth"])
    demand=m*v["target_share"]
    return [m,demand,min(demand,v["capacity"]),max(demand-v["capacity"],0)]


def market_form(r):
    m,g,s,c=(r[k] for k in ("prior_market","market_growth","target_share","capacity"))
    expr=f"{m}*(1+{g})"
    return [f_val([m,g],expr,f"{m}>=0,{g}>=-1"),f_val([m,g,s],f"{expr}*{s}",f"{m}>=0,{g}>=-1,{s}>=0,{s}<=1"),
            f_val([m,g,s,c],f"MIN({expr}*{s},{c})",f"{m}>=0,{g}>=-1,{s}>=0,{s}<=1,{c}>=0"),
            f_val([m,g,s,c],f"MAX({expr}*{s}-{c},0)",f"{m}>=0,{g}>=-1,{s}>=0,{s}<=1,{c}>=0")]


def funnel_check(v):
    require(v["leads"]>=v["engaged"]>=v["orders"]>=v["fulfilled"],"funnel not nested or inconsistent cohorts")


def funnel(v):
    return [ratio(v["engaged"],v["leads"]),ratio(v["orders"],v["engaged"]),ratio(v["fulfilled"],v["orders"]),ratio(v["fulfilled"],v["leads"])]


def funnel_form(r):
    l,e,o,f=(r[k] for k in ("leads","engaged","orders","fulfilled"))
    guard=f"{l}>={e},{e}>={o},{o}>={f},{f}>=0"
    return [f_val([l,e,o,f],f"{n}/{d}",f"{guard},{d}>0") for n,d in ((e,l),(o,e),(f,o),(f,l))]


def channel(v):
    return [ratio(v["units"],v["store_months"]),ratio(v["units"],v["staff_months"]),ratio(v["orders"],v["leads"])]


def channel_check(v):
    require(v["orders"]<=v["leads"],"orders exceed comparable leads")


def channel_form(r):
    u,s,h,o,l=(r[k] for k in ("units","store_months","staff_months","orders","leads"))
    return [f_val([u,s],f"{u}/{s}",f"{u}>=0,{s}>0"),f_val([u,h],f"{u}/{h}",f"{u}>=0,{h}>0"),
            f_val([o,l],f"{o}/{l}",f"{o}>=0,{l}>0,{o}<={l}")]


def economics(v):
    q,p,c,r,b,f,x=(v[k] for k in ("volume","price","variable_cost","benefit_rate","benefit_cost","fixed_cost","one_off_cost"))
    revenue=q*p
    benefit=q*r*b
    contribution=revenue-q*c-benefit-f-x
    return [revenue,benefit,q*c,f+x,contribution,ratio(contribution,revenue)]


def economics_form(r):
    q,p,c,a,b,f,x=(r[k] for k in ("volume","price","variable_cost","benefit_rate","benefit_cost","fixed_cost","one_off_cost"))
    guard=f"{q}>=0,{p}>=0,{c}>=0,{a}>=0,{a}<=1,{b}>=0,{f}>=0,{x}>=0"
    allrefs=[q,p,c,a,b,f,x]
    net=f"{q}*{p}-{q}*{c}-{q}*{a}*{b}-{f}-{x}"
    return [f_val(allrefs,z,guard) for z in (f"{q}*{p}",f"{q}*{a}*{b}",f"{q}*{c}",f"{f}+{x}",net)]+[f_val(allrefs,f"({net})/({q}*{p})",guard+f",{q}*{p}>0")]


def policy(v):
    u,m,n,r,c,f,b=(v[k] for k in ("incremental_units","incremental_margin","eligible","takeup","subsidy","fixed_cost","budget"))
    cost=n*r*c+f
    return [cost,u*m-cost,ratio(cost,m),b-cost]


def policy_form(r):
    u,m,n,a,c,f,b=(r[k] for k in ("incremental_units","incremental_margin","eligible","takeup","subsidy","fixed_cost","budget"))
    guard=f"{u}>=0,{m}>=0,{n}>=0,{a}>=0,{a}<=1,{c}>=0,{f}>=0,{b}>=0"
    allrefs=list(r.values())
    cost=f"{n}*{a}*{c}+{f}"
    return [f_val(allrefs,cost,guard),f_val(allrefs,f"{u}*{m}-({cost})",guard),
            f_val(allrefs,f"({cost})/{m}",guard+f",{m}>0"),f_val(allrefs,f"{b}-({cost})",guard)]


SPECS={
 "performance":{"inputs":[("actual","nonnegative"),("target","nonnegative"),("prior","nonnegative")],
  "outputs":[("variance","source_unit"),("attainment","fraction"),("change","source_unit"),("relative_change","fraction")],
  "validate":no_check,"compute":performance,"formulas":performance_form,
  "limits":["actual / target / prior must be comparable; variance = actual minus target (not target minus actual); variance is not causation"]},
 "market_forecast":{"inputs":[("prior_market","count"),("market_growth","growth"),("target_share","rate"),("capacity","count")],
  "outputs":[("projected_market","count_expectation"),("unconstrained_demand","count_expectation"),("capacity_limited_volume","count_expectation"),("capacity_gap","count_expectation")],
  "validate":no_check,"compute":market,"formulas":market_form,
  "limits":["scenario, not validated forecast; confirm segment, price band, timing, internal substitution and independent top-down/bottom-up checks"]},
 "funnel":{"inputs":[("leads","count"),("engaged","count"),("orders","count"),("fulfilled","count")],
  "outputs":[("engagement_rate","fraction"),("order_rate","fraction"),("fulfillment_rate","fraction"),("overall_rate","fraction")],
  "validate":funnel_check,"compute":funnel,"formulas":funnel_form,
  "limits":["same deduplicated mature cohort, nesting and stage order must be verified; do not average group rates"]},
 "channel":{"inputs":[("units","count"),("store_months","nonnegative"),("staff_months","nonnegative"),("orders","count"),("leads","count")],
  "outputs":[("units_per_store_month","count_per_store_month"),("units_per_staff_month","count_per_staff_month"),("order_rate","fraction")],
  "validate":channel_check,"compute":channel,"formulas":channel_form,
  "limits":["use active exposure, not end-period store count; same mature cohort for conversion; productivity not capacity proof"]},
 "economics":{"inputs":[("volume","count"),("price","money"),("variable_cost","money"),("benefit_rate","rate"),("benefit_cost","money"),("fixed_cost","money"),("one_off_cost","money")],
  "outputs":[("revenue","currency"),("expected_benefit_expense","currency"),("variable_expense","currency"),("fixed_and_one_off","currency"),("modeled_contribution","currency"),("contribution_rate","fraction")],
  "validate":no_check,"compute":economics,"formulas":economics_form,
  "limits":["net price and variable cost basis must be consistent; do not double count benefit costs; contribution is not statutory profit or cash flow; forecast spend is not actual"]},
 "policy":{"inputs":[("incremental_units","count"),("incremental_margin","money"),("eligible","count"),("takeup","rate"),("subsidy","money"),("fixed_cost","money"),("budget","money")],
  "outputs":[("expected_program_cost","currency"),("incremental_net_contribution","currency"),("break_even_units_continuous","count_expectation"),("budget_headroom","currency")],
  "validate":no_check,"compute":policy,"formulas":policy_form,
  "limits":["incremental units are a scenario assumption, not identified effect; use no-policy counterfactual; eligibility includes nonincremental recipients; negative headroom blocks recommendation; actual cash timing separate"]},
}


def target_plan(data):
    fields(data,("recipe","period","scope","basis","currency","total","market_weight_bp","rows"))
    for k in ("period","scope","basis","currency"):
        label(data[k])
    total=checked(data["total"],"count")
    w=checked(data["market_weight_bp"],"count")
    require(w<=10000,"weight outside basis-point range")
    rows=data["rows"]
    require(type(rows) is list and 1<=len(rows)<=MAX_ROWS,"invalid row count")
    ids=set()
    vals=[]
    for r in rows:
        fields(r,("id","source","market","history","capacity"))
        i=row_id(r["id"]); source=label(r["source"])
        require(i not in ids and source.lstrip()[0] not in "=+-@","duplicate id or formula-like source")
        ids.add(i)
        vals.append((i,source,*[checked(r[k],"count") for k in ("market","history","capacity")]))
    mt=sum(v[2] for v in vals); ht=sum(v[3] for v in vals)
    require((w==0 or mt>0) and (w==10000 or ht>0),"missing weighted denominator")
    # Explicit integer products remain exactly representable in spreadsheet doubles.
    # Reduce weights and denominator with GCD; bound to 10^14 for exact integer arithmetic.
    md=mt or 1; hd=ht or 1
    wg=gcd(int(w),10000)
    mg=gcd(int(md),int(hd))
    den=(10000//wg)*(md//mg)*hd
    require(den*max(total,1)<=10**14,"integer formula precision bound exceeded")
    nums=[total*((w//wg)*v[2]*(hd//mg)+((10000-w)//wg)*v[3]*(md//mg)) for v in vals]
    floors=[n//den for n in nums]
    rems=[n%den for n in nums]
    left=int(total-sum(floors))
    ranks={i:rank+1 for rank,i in enumerate(sorted(range(len(vals)),key=lambda i:(-rems[i],i)))}
    final=[int(floors[i])+(1 if ranks[i]<=left else 0) for i in range(len(vals))]
    require(sum(final)==total,"allocation reconciliation failure")
    ok=all(f<=v[4] for f,v in zip(final,vals))
    # Control cells at O2:O7; formulas reference original rows and explicit user inputs.
    last=len(rows)+1
    cells=[{"cell":"O1","kind":"text","value":"Controls"},
           {"cell":"O2","kind":"input","value":str(total),"input_kind":"count"},
           {"cell":"O3","kind":"input","value":str(w),"input_kind":"basis_points"},
           {"cell":"O4","kind":"formula","formula":f"=SUM(C2:C{last})","expected":str(mt)},
           {"cell":"O5","kind":"formula","formula":f"=SUM(D2:D{last})","expected":str(ht)},
           {"cell":"O6","kind":"formula","formula":"=(10000/O11)*(MAX(O4,1)/O12)*MAX(O5,1)","expected":str(den)},
           {"cell":"O7","kind":"formula","formula":f"=O2-SUM(H2:H{last})","expected":str(left)},
           {"cell":"O8","kind":"formula","formula":f"=SUM(K2:K{last})-O2","expected":"0"},
           {"cell":"O9","kind":"formula","formula":f'=IF(COUNTIF(L2:L{last},"BLOCKED")>0,"BLOCKED",IF(SUM(K2:K{last})=O2,"OK","BLOCKED"))',"expected":"OK" if ok else "BLOCKED"}]
    # O10 validates globally edited input domain, denominator, and precision before using derived rows.
    cols=["id","source","market","history","capacity","market_share","history_share","floor","remainder_num","tie_rank","allocation","capacity_check","quota_num"]
    # SUMPRODUCT/COUNT checks forbid blanks/negative/fractional or above limit inputs.
    domain=[]
    for c in ("C","D","E"):
        rg=f"{c}2:{c}{last}"
        domain.extend([f"COUNT({rg})={len(rows)}",f"MIN({rg})>=0",f"MAX({rg})<=1000000",f"SUMPRODUCT(--(MOD({rg},1)<>0))=0"])
    domain.extend(["ISNUMBER(O2)","O2>=0","O2<=1000000","MOD(O2,1)=0","ISNUMBER(O3)","O3>=0","O3<=10000","MOD(O3,1)=0","OR(O3=0,O4>0)","OR(O3=10000,O5>0)","O6*MAX(O2,1)<=100000000000000"])
    cells.append({"cell":"O10","kind":"formula","formula":"=IFERROR(AND("+",".join(domain)+"),FALSE)","expected":True})
    # Gate all row arithmetic on control validity; no output is a recommendation if capacity fails.
    cells[-2]["formula"]=f'=IF(NOT(O10),"BLOCKED",IF(COUNTIF(L2:L{last},"BLOCKED")>0,"BLOCKED",IF(SUM(K2:K{last})=O2,"OK","BLOCKED")))'
    for i,name in enumerate(["total_target","market_weight_bp","market_total","history_total","common_denominator","remaining_slots","total_check","capacity_and_total_status","numeric_inputs_valid","weight_gcd","denominator_gcd"],2):
        cells.append({"cell":f"N{i}","kind":"text","value":name})
    cells.extend([{"cell":"O11","kind":"formula","formula":"=GCD(O3,10000)","expected":str(wg)},
                  {"cell":"O12","kind":"formula","formula":"=GCD(MAX(O4,1),MAX(O5,1))","expected":str(mg)}])
    for i,(rid,src,m,h,cap) in enumerate(vals):
        r=i+2
        for c,k,v in (("A","text",rid),("B","text",src),("C","input",str(m)),("D","input",str(h)),("E","input",str(cap))):
            cells.append({"cell":f"{c}{r}","kind":k,"value":v})
        specs=[("F",f'=IF($O$10,IF($O$4>0,C{r}/$O$4,""),"")',ratio(m,mt)),
               ("G",f'=IF($O$10,IF($O$5>0,D{r}/$O$5,""),"")',ratio(h,ht)),
               ("M",f'=IF($O$10,$O$2*(($O$3/$O$11)*C{r}*(MAX($O$5,1)/$O$12)+((10000-$O$3)/$O$11)*D{r}*(MAX($O$4,1)/$O$12)),"")',nums[i]),
               ("H",f'=IF($O$10,QUOTIENT(M{r},$O$6),"")',floors[i]),
               ("I",f'=IF($O$10,MOD(M{r},$O$6),"")',rems[i]),
               ("J",f'=IF($O$10,COUNTIF($I$2:$I${last},">"&I{r})+COUNTIF($I$2:I{r},I{r}),"")',ranks[i]),
               ("K",f'=IF($O$10,H{r}+IF(J{r}<=$O$7,1,0),"")',final[i]),
               ("L",f'=IF($O$10,IF(K{r}<=E{r},"OK","BLOCKED"),"BLOCKED")',"OK" if final[i]<=cap else "BLOCKED")]
        for c,f,v in specs:
            cells.append({"cell":f"{c}{r}","kind":"formula","formula":f,"expected":None if v is None else str(v)})
    return {"sheet":"Model","headers":cols,"cells":cells,"rows":len(rows),"recipe":data["recipe"],"period":data["period"],
            "scope":data["scope"],"basis":data["basis"],"currency":data["currency"],"status":"OK" if ok else "BLOCKED",
            "limitations":["integer quota apportionment, exact bounded common-denominator arithmetic; tie priority is original row order, confirm before use",
                           "capacity is a blocking check, not a capacity-constrained reoptimization; use separate allocator for capped residual rule and record methodology",
                           "weights must be owner-specified; new vs existing products and geographic mappings require separate runs and independently reconciled parent totals"]}


def evaluate(data):
    require(type(data) is dict and type(data.get("recipe")) is str,"recipe required")
    recipe=data["recipe"]
    if recipe=="target_allocation":
        return target_plan(data)
    require(recipe in SPECS,"unsupported recipe")
    return make_plan(data,SPECS[recipe])


def run(raw):
    require(len(raw)<=LIMIT,"input byte limit")
    d=json.loads(raw.decode("utf8"),parse_float=Decimal,parse_constant=constant,object_pairs_hook=unique_object)
    plan=evaluate(d)
    return {"receipt_version":"goujian.formula-plan.v0.1","input_sha256":hashlib.sha256(raw).hexdigest(),
            "status":plan.pop("status","OK"),"plan":plan,
            "limits":["formula plan only; NOT an XLSX or native spreadsheet recalculation result",
                      "expected values calculated independently of spreadsheet engine; rational input strings must be typed numeric on export",
                      "text cells must remain literal; no arbitrary source-supplied formulas, external links or macros",
                      "edit, recalculate, independently compare and inspect actual workbook before claiming verified; invalid edits must block use"]}


def main():
    try:
        r=run(sys.stdin.buffer.read(LIMIT+1))
    except (ValueError,ArithmeticError,RecursionError) as e:
        print(json.dumps({"status":"INVALID","error":str(e) if isinstance(e,Invalid) else "malformed input"}))
        return 2
    print(json.dumps(r,ensure_ascii=True))
    return 0 if r["status"]=="OK" else 3

if __name__=="__main__":
    sys.exit(main())
