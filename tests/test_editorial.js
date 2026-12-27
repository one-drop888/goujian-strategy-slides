'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {variancePlan,shares,rowInk} = require('../core/renderer/editorial');
const {validateDeck} = require('../core/schema/validate');
const {contrastRatio} = require('../core/style/resolve-style');
const example = require('../skill/examples/ocean-review.json');
const table=example.slides.find(s=>s.row_variance), chart=example.slides[2];

test('signed change compares against the selected base, never prior period',()=>{
  assert.deepEqual(validateDeck(example),[]);
  assert.deepEqual(variancePlan(table),['up','up','review','down','level']);
  for(const bad of [{base:1},{base:3},{change:9},{review:[1]},{review:[5]}])
    assert.throws(()=>variancePlan({...table,row_variance:{...table.row_variance,...bad}}));
});
test('percentage points require exact decimal arithmetic and units',()=>{
  const check=(a,b,d)=>variancePlan({...table,rows:[['A','1',a,b,d,'']],row_variance:{base:2,actual:3,change:4}});
  assert.deepEqual(check('6.10%','6.30%','+0.20pp'),['up']);
  assert.deepEqual(check('7.40%','6.90%','−0.50个百分点'),['down']);
  for(const d of ['0.20pp','+0.20%','+0.21pp','+0.2000001pp',null])
    assert.throws(()=>check('6.10%','6.30%',d));
  assert.throws(()=>check('','4','+4'));
  assert.deepEqual(check('1,000','950','-50'),['down']);
});
test('row text has readable contrast on light and dark surfaces',()=>{
  for(const bg of ['FFFFFF','102D50']) for(const flag of ['up','down','review']) {
    const {color,fill}=rowInk(flag,bg);
    assert.ok(contrastRatio(color,fill)>=4.5);
  }
  assert.equal(rowInk('level','FFFFFF'),null);
});
test('an incomplete survey cannot silently rescale its denominator',()=>{
  const survey={...chart,unit:'人',share_total:100,labels:['a','b','c'],series:[{values:[62,26,12]}]};
  assert.deepEqual(shares(survey,survey.series).map(r=>r[1]),['62.0%','26.0%','12.0%']);
  assert.throws(()=>shares(survey,[{values:[62,26,11]}]),/share_total/);
  assert.throws(()=>shares({...survey,share_total:undefined},survey.series),/share_total/);
  assert.ok(validateDeck({title:'x',slides:[{...chart,share_total:3999}]}).length);
});
test('share table derives from chart data and refuses invalid denominators',()=>{
  assert.deepEqual(shares(chart,chart.series).map(r=>r[1]),['45.0%','25.0%','15.0%','10.0%','5.0%']);
  for(const values of [[0,0],[-1,3],[null,1],[2.1,3],[1,Number.MAX_SAFE_INTEGER]])
    assert.throws(()=>shares(chart,[{labels:['a','b'],values}]));
  assert.throws(()=>shares(chart,[{labels:['A','A'],values:[1,2]}]));
  assert.throws(()=>shares({...chart,unit:''},chart.series));
  assert.throws(()=>shares({...chart,unit:'%'},chart.series));
  assert.throws(()=>shares(chart,[...chart.series,...chart.series]));
  assert.ok(validateDeck({title:'x',slides:[{...table,share_table:['a','b']}]}).length);
});

const {plan,review}=require('../core/planner/visualization');
test('Chinese and English intents route to real renderers, with offline alternatives',()=>{
  const cases=[
    ['用三张实车照片讲清楚五个体验瞬间','image-gallery'],
    ['用两张系统截图标出操作入口和填报方式','document-evidence'],
    ['同一批线索各阶段的转化率同比变化','trend'],
    ['一张图说清数字化团队如何连接销售、运营和门店','architecture'],
    ['门店访谈原话和客户顾虑','evidence-quote'],
    ['品牌图像和门店体验有何关联','image-insight'],
    ['三档费用方案，解释费用增长由哪些项目构成','column'],
    ['用组成比例说明支出结构','column'],
    ['用节点日期展示产品上线节奏','timeline'],
    ['按月呈现销售趋势','trend'],
    ['Show the UI screenshot','document-evidence'],['Customer journey','customer-journey'],
    ['Training steps','process'],['Waterfall','table'],['Product launch','statement']
  ];
  const intents=cases.map(c=>c[0]);
  assert.deepEqual(plan({intents,images:true}).map(p=>p.type),cases.map(c=>c[1]));
  assert.deepEqual(plan({intents:intents.slice(0,2)}).map(p=>p.type),['customer-journey','process']);
  assert.throws(()=>plan({intents,images:'true'}));
  assert.throws(()=>plan({intents:['']}));
});
test('visual review flags repeated layouts, missing evidence and duplicated assets without mutating input',()=>{
  const slides=Array(4).fill({type:'table'});
  const flags=spec=>review(spec).warnings.map(w=>w.code);
  const before=JSON.stringify(slides);
  assert.deepEqual([...new Set(flags({slides}))],['CHECK_SOURCE','REPEATED_LAYOUT','TEXT_ONLY']);
  assert.equal(JSON.stringify(slides),before);
  assert.ok(!flags({slides:slides.map(s=>({...s,analytical_series:{id:'regional'}}))}).includes('REPEATED_LAYOUT'));
  assert.ok(flags({slides:[{type:'image-gallery',asset_ids:['a','b']}],
    assets:[{id:'a',path:'img.png'},{id:'b',path:'img.png'}]}).includes('REUSED_IMAGE'));
  assert.deepEqual(review(example).warnings,[]);
});

test('the operating spec is a named benchmark with an editable journey',()=>{
  assert.ok(require('../skill/storylines/registry.json').storylines.some(x=>x.id===example.storyline));
  assert.ok(example.slides.some(x=>x.type==='customer-journey'));
  assert.equal(plan({intents:['按同比绘制瀑布图']})[0].type,'table');
});

const annual=require('../skill/examples/annual-compound.json');
const {review:reviewBrief}=require('../core/semantics/narrative');
test('short annual report preserves uncertainty and returns a usable panel allocation',()=>{
  const context={purpose:'年度述职',pages:2,minutes:3};
  const {storyline,decision,plan:pages}=plan({context,intents:[
    {relation:'cause'},{relation:'time',basis:'schedule',panels:annual.slides[1].panels}]});
  assert.equal(storyline,'annual-review');
  assert.equal(decision,false);
  assert.equal(pages[0].type,'table');
  assert.equal(pages[1].compound.primary,'phases');
  assert.throws(()=>plan({context,intents:[{panels:annual.slides[1].panels}]}),/basis/);
  assert.throws(()=>plan({handoff:{question:'Q'}}),/facts/);
  assert.deepEqual(validateDeck(annual),[]);
  for(const mutate of [
    s=>s.narrative.claims[0].parent_id='sample',
    s=>s.narrative.claims[2].status='已验证',
    s=>s.slides[0].compound.primary='missing',
    s=>s.slides[1].panels[0].basis=''
  ]){
    const s=structuredClone(annual);mutate(s);
    assert.ok(validateDeck(s).length);
  }
});
test('compound capacity fails closed and preserves panel order',()=>{
  const {layoutCompound}=require('../core/renderer/compositions/compound');
  const slide=structuredClone(annual.slides[1]);
  const boxes=()=>layoutCompound(slide,{x:0,y:0,w:12,h:5},{bodySize:16,tableSize:14,cjk:'Noto Sans CJK SC'},.25);
  const [primary,table,note]=boxes();
  assert.ok(primary.y+primary.h<table.y&&table.x+table.w<note.x);
  slide.panels[0].steps[0]='x'.repeat(150);
  assert.throws(boxes,/capacity/);
});
test('local edits retain chart, wording, scope and locks',()=>{
  const current=structuredClone(annual);
  const brief={audience:'A',mode:'analysis',pages:annual.narrative.nodes.map(n=>({
    slide:n.slide,topic:n.question,adds:n.role})),edit:{allow:['/slides/1/takeaway']}};
  current.slides[1].takeaway+=' ';
  assert.equal(reviewBrief(current,brief,annual).status,'CHECKED');
  assert.equal(reviewBrief(current,{...brief,memory:{locked:brief.edit.allow}},annual).status,'FAIL');
  current.slides[0].panels[0].series[0].values[0]++;
  assert.equal(reviewBrief(current,brief,annual).status,'FAIL');
});
test('external recommendations and independent wording review stay private',()=>{
  const handoff={question:'Q',facts:['a'],evidence:['e'],definitions:[],estimates:['b'],options:[],risks:[],actions:['c']};
  const result=plan({handoff});
  assert.equal(result.review.estimates[0].status,'正在研究测算');
  assert.ok(result.plan.at(-1).sources.includes('actions'));
  assert.ok(validateDeck({...annual,handoff}).length);
  const readings=annual.narrative.claims.map(c=>{
    const {slide,pointer}=annual.narrative.evidence.find(e=>e.id===c.evidence_ids[0]).bindings[0];
    const text=pointer.slice(1).split('/').reduce((v,k)=>v[k],annual.slides[slide-1]);
    return {claim_id:c.id,slide,pointer,text,status:c.status,contributor:c.contributor};
  });
  const brief={audience:'A',mode:'analysis',readings,pages:annual.narrative.nodes.map(n=>({
    slide:n.slide,topic:n.question,adds:n.role}))};
  assert.equal(reviewBrief(annual,brief).status,'CHECKED');
  readings[0].contributor='个人';
  readings.at(-1).status='已完成';
  assert.equal(reviewBrief(annual,brief).errors.length,2);
});
