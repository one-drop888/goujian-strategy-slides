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
