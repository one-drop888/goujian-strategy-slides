'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {review} = require('../core/semantics/narrative');

function example() {
  const spec = {
    title:'预算审议', slides:['请确认预算调整','北区样本核验'].map((title,i) => ({
      type:'table',title,headers:['区域','上期','本期'],rows:[['北区',8,9+i]]
    })),
    narrative:{
      objective:'决定是否调整预算',
      decisions:[{id:'d',question:'是否调整预算？',claim_ids:['a']}],
      claims:['a','b'].map((id,i) => ({id,kind:'FACT',text:['预算增加','样本增长'][i],evidence_ids:['e'+i]})),
      evidence:[0,1].map(i => ({id:'e'+i,source_id:'synthetic',bindings:[{slide:i+1,pointer:'/rows/0'}]})),
      nodes:[0,1].map(i => ({slide:i+1,role:i?'comparison':'summary',question:i?'样本表现如何？':'需要决定什么？',
        claim_ids:[i?'b':'a'],evidence_ids:['e'+i],decision_ids:i?[]:['d'],transition:'核对样本'})),
      edges:[{from:1,to:2,relation:'supports',explanation:'用同口径样本检查可行性'}]
    }
  };
  spec.slides[0].rows[0] = ['全国',80,90];
  const brief = {audience:'经营决策层',mode:'decision',decision_id:'d',ask:'请确认预算调整',ask_pointer:'/title',
    pages:[{slide:1,topic:'预算',adds:'调整金额'},{slide:2,topic:'预算',adds:'样本依据'}],
    comparisons:[['/slides/0/headers','/slides/1/headers']],max_body:2};
  return {spec,brief};
}
test('decision example is read-only',()=>{
  const {spec,brief}=example(), before=structuredClone(spec);
  assert.equal(review(spec,brief).status,'CHECKED');
  assert.deepEqual(spec,before);
});
test('request missing from visible content',()=>{
  const {spec,brief}=example();
  spec.slides[0].title='背景';
  assert.equal(review(spec,brief).status,'FAIL');
  brief.ask_pointer='/private';
  assert.throws(()=>review(spec,brief),/slide content/);
});
test('no forced decision in analysis',()=>{
  const {spec,brief}=example();
  brief.mode='analysis'; delete brief.ask_pointer;
  assert.equal(review(spec,brief).status,'CHECKED');
});
test('same evidence under different IDs surfaces a candidate',()=>{
  const {spec,brief}=example();
  spec.slides[1].rows=structuredClone(spec.slides[0].rows);
  assert.equal(review(spec,brief).status,'REVIEW');
  spec.narrative.nodes[1].role='detail';
  spec.narrative.nodes[1].expansion_note='明细留作核对';
  assert.equal(review(spec,brief).status,'CHECKED');
});
test('duplicate contribution despite punctuation',()=>{
  const {spec,brief}=example();
  brief.pages[1].adds='调整金额。';
  assert.equal(review(spec,brief).status,'REVIEW');
});
test('historical benchmark changed',()=>{
  const {spec,brief}=example();
  spec.slides[1].headers[1]='目标';
  assert.equal(review(spec,brief).status,'FAIL');
});
test('keep confirmed time window',()=>{
  const {spec,brief}=example();
  brief.constraints=[{label:'上半年',pointer:'/slides/0/headers/1',expected:'上半年'}];
  assert.equal(review(spec,brief).status,'FAIL');
});
test('appendix preserves evidence outside main page budget',()=>{
  const {spec,brief}=example();
  brief.max_body=1;
  assert.equal(review(spec,brief).status,'FAIL');
  spec.narrative.nodes[1].role='appendix';
  assert.equal(review(spec,brief).status,'CHECKED');
  delete spec.slides[1].rows;
  assert.throws(()=>review(spec,brief),/evidence/);
});
test('isolated leaf edits and unintended changes',()=>{
  const {spec,brief}=example(), previous=structuredClone(spec);
  brief.edit={allow:['/slides/1/rows/0/2']};
  spec.slides[1].rows[0][2]=11;
  assert.deepEqual(review(spec,brief,previous).changes,brief.edit.allow);
  spec.slides[0].rows[0][1]=77;
  assert.equal(review(spec,brief,previous).status,'FAIL');
  brief.edit.allow=['/slides'];
  assert.throws(()=>review(spec,brief,previous),/leaf/);
});
test('missing baseline and unsafe pointers rejected',()=>{
  const {spec,brief}=example();
  brief.edit={allow:['/__proto__']};
  assert.throws(()=>review(spec,brief),/baseline/);
  assert.throws(()=>review(spec,brief,spec),/unsafe/);
});

test('a revised region requires the matching national total',()=>{
  const {spec,brief}=example();
  spec.slides[1].rows.push(['南区',72,80]);
  brief.totals=[{unit:'台',period:'本期',parts:['/slides/1/rows/0/2','/slides/1/rows/1/2'],total:'/slides/0/rows/0/2'}];
  assert.equal(review(spec,brief).status,'CHECKED');
  spec.slides[1].rows[0][2]++;
  assert.equal(review(spec,brief).status,'FAIL');
  spec.slides[0].rows[0][2]++;
  assert.equal(review(spec,brief).status,'CHECKED');
});

test('source conflicts require a reason and the actual chosen value',()=>{
  const {spec,brief}=example();
  const rule={metric:'销量',period:'上半年',unit:'台',pointer:'/slides/0/rows/0/2',
    observations:[{id:'draft',value:88},{id:'confirmed',value:90}]};
  brief.sources=[rule];
  assert.equal(review(spec,brief).status,'FAIL');
  rule.selected='confirmed';
  assert.equal(review(spec,brief).status,'FAIL');
  rule.reason='复核后的月报替代初稿';
  assert.equal(review(spec,brief).status,'CHECKED');
  rule.selected='draft';
  assert.equal(review(spec,brief).status,'FAIL');
});
test('page cap includes appendices and covers',()=>{
  const {spec,brief}=example();
  spec.narrative.nodes[1].role='appendix';
  brief.max_pages=1;
  assert.equal(review(spec,brief).status,'FAIL');
});
test('retention requires a reason for the actual candidate pair',()=>{
  const {spec,brief}=example();
  brief.pages[1].adds=brief.pages[0].adds;
  brief.keep=[{slides:[1,3],reason:'独立追问'}];
  assert.throws(()=>review(spec,brief),/flagged/);
  brief.keep[0].slides=[1,2];
  const r=review(spec,brief);
  assert.equal(r.status,'CHECKED');
  assert.ok(r.candidates.length);
  assert.deepEqual(r.pending,[]);
});
test('options bind the same ordered sample and benchmark to evidence',()=>{
  const {spec,brief}=example();
  const sample=['甲市','乙市'];
  for (const slide of spec.slides) slide.labels=sample.slice();
  brief.options={sample,baseline:'上期',recommended:'A',rationale:'波动较小',
    alternatives:['A','B'].map((id,i)=>({id,slide:i+1,claim_id:['a','b'][i],
      benefit:'便于核对',risk:'样本有限',basis:'同期交付',
      labels:'/slides/'+i+'/labels',benchmark:'/slides/'+i+'/headers/1'}))};
  assert.equal(review(spec,brief).status,'CHECKED');
  spec.slides[1].labels.reverse();
  assert.equal(review(spec,brief).status,'FAIL');
  brief.options.recommended='C';
  assert.throws(()=>review(spec,brief),/Recommendation/);
});
test('review blocks duplicate pages before loading the renderer',async()=>{
  const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'brief-block-'));
  try {
    const {spec,brief}=example();
    brief.pages[1].adds=brief.pages[0].adds;
    const args=['spec.json','brief.json'].map(name=>path.join(root,name));
    [spec,brief].forEach((doc,i)=>fs.writeFileSync(args[i],JSON.stringify(doc)));
    const out=path.join(root,'deck.pptx');
    const result=await require('../core/semantics/narrative').runBrief([...args,'--out',out]);
    assert.equal(result.status,'REVIEW');
    assert.equal(fs.existsSync(out),false);
    assert.equal(fs.existsSync(out+'.scene.json'),false);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
});

test('two allocation methods use the same cities, history, total and summary',()=>{
  const spec=require('../docs/examples/decision/allocation.json');
  const brief=require('../docs/examples/decision/brief.json');
  assert.equal(review(spec,brief).status,'CHECKED');
  for (const [change,expected] of [
    [(s)=>s.slides[2].headers.splice(1,2,'乙市','甲市'),/Different sample/],
    [(s)=>s.slides[1].rows[0][0]='战区自报',/Different sample or benchmark/],
    [(s)=>s.slides[2].rows[0][1]++,/Inconsistent comparison/],
    [(s)=>s.slides[1].rows[1][1]++,/Reconcile total/],
    [(s)=>s.slides[0].rows[1][2]=5,/Inconsistent comparison/],
    [(s,b)=>delete b.sources[0].reason,/Resolve source conflict/],
    [(s)=>s.slides[0].title='分配背景',/Opening request missing/],
    [(s)=>s.slides[0].title=s.slides[0].title.replace('10%','20%'),/Constraint changed/],
    [(s)=>s.slides[1].title=s.slides[1].title.replace('10%','20%'),/Constraint changed/],
    [(s)=>s.slides[2].title=s.slides[2].title.replace('15 台','25 台'),/Constraint changed/],
    [(s)=>s.slides[2].rows[1].splice(1,2,600,400),/Constraint changed/],
    [(s)=>s.slides[1].rows[2][3]++,/Constraint changed/]
  ]) {
    const s=structuredClone(spec), b=structuredClone(brief);
    change(s,b);
    const result=review(s,b);
    assert.equal(result.status,'FAIL');
    assert.match(result.errors.join('\n'),expected);
  }
});
