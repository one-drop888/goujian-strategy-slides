const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),os=require('os');
const {inspectNarrative}=require('../core/semantics/narrative'),{resolveTitle,wrap,measure}=require('../core/planner/title');
const font={cjk:'Noto Sans CJK SC',titleSize:28,bodySize:16};
const deck=()=>({title:'经营审阅',slides:[{type:'table',title:'收入仍差目标40万元',headers:['实际','目标'],rows:[[960,1000]]},{type:'table',title:'收入仍差目标40万元',headers:['实际','目标'],rows:[[960,1000]]}],narrative:{objective:'决定如何验证收入差距的原因',claims:[{id:'gap',text:'收入仍差目标40万元',kind:'FACT',evidence_ids:['revenue']}],evidence:[{id:'revenue',source_id:'synthetic-revenue',bindings:[{slide:1,pointer:'/rows/0'},{slide:2,pointer:'/rows/0'}]}],decisions:[],nodes:[{slide:1,role:'summary',question:'结果是什么？',claim_ids:['gap'],evidence_ids:['revenue'],decision_ids:[]},{slide:2,role:'detail',question:'具体差异是什么？',claim_ids:['gap'],evidence_ids:['revenue'],decision_ids:[],expansion_note:'展开原始实际与目标数据，保留精确数字',transition:'从摘要展开原始证据'}],edges:[{from:1,to:2,relation:'expands',explanation:'摘要之后展示可核对的明细'}]}});
test('summary and declared detail retain both pages and exact evidence fingerprints',()=>{
 const d=deck(),before=JSON.stringify(d),r=inspectNarrative(d);
 assert.equal(r.errors.length,0);assert.equal(r.redundancy.length,0);assert.equal(r.bindings.length,2);assert.equal(r.bindings[0].content_sha256,r.bindings[1].content_sha256);assert.equal(JSON.stringify(d),before);assert(r.review_required);
});
test('duplicate claims without expansion flag review, without deleting evidence',()=>{
 const d=deck();delete d.narrative.nodes[1].expansion_note;const r=inspectNarrative(d);assert(r.redundancy.length);assert.equal(d.slides.length,2);assert.equal(r.bindings.length,2);
});
test('missing required evidence, dangling claims, omitted pages and backwards edges fail',()=>{
 for(const mutate of [d=>d.narrative.evidence[0].bindings[0].pointer='/rows/9/0',d=>d.narrative.nodes[0].claim_ids=['unknown'],d=>d.narrative.claims[0].evidence_ids=[],d=>d.narrative.nodes.pop(),d=>d.narrative.edges[0]={from:2,to:1,relation:'expands',explanation:'invalid'}]) {
  const d=deck();mutate(d);assert.equal(inspectNarrative(d).status,'FAIL');
 }
});
test('appendix preserves evidence and owner/timing remain unknown',()=>{
 const d=deck();d.narrative.nodes[1].role='appendix';d.narrative.decisions=[{id:'review',question:'是否批准进一步验证？',claim_ids:['gap']}];d.narrative.nodes[0].decision_ids=['review'];const r=inspectNarrative(d);assert.equal(r.errors.length,0);assert(r.bindings.some(b=>b.disposition==='appendix'));assert(r.notes.some(s=>s.includes('owner/timing')));assert.equal(d.narrative.decisions[0].owner,undefined);
});
test('legacy input stays supported without claiming narrative review',()=>{
 const d=deck();delete d.narrative;const r=inspectNarrative(d);assert.equal(r.checks.NARRATIVE_COHERENCE,'NOT_RUN');assert.equal(d.slides.length,2);assert(r.redundancy.length);
});
test('title chooses readable one line beyond former92percent limit and records alternatives',()=>{
 const title='经营差距仍需按区域和渠道进一步核对';const rawWidth=measure(title,font.cjk,28).width;const width=rawWidth*24/28+.01;
 const r=resolveTitle({title},font,width);assert.equal(r.lines.length,1);assert(r.size<=24&&r.size>=22);assert(r.candidates.length>1);assert.equal(r.title,title);assert.equal(r.minimum_size,22);
});
test('balanced wraps keep number/unit atoms and original information',()=>{
 const title='转化率达到96%，仍比目标低1.2pp，下一阶段需要核对样本成熟度';
 const r=resolveTitle({title},font,9);assert.equal(r.lines.join(''),title);assert(r.size>=22);assert(!r.lines.some(l=>/^(%|％|pp)/.test(l)));assert(r.lines.some(l=>l.includes('96%')));assert(r.lines.some(l=>l.includes('1.2pp')));assert(r.dividerY>r.titleY+r.h);
 const narrow=wrap('结果为96%，样本待核对',font.cjk,28,2.2);assert(!narrow.some(l=>/^(%|％|pp)/.test(l)));
 const dated=wrap('统计窗口2026-09-01至2026-09-30',font.cjk,28,4);assert(dated.some(l=>l.includes('2026-09-01')));assert(dated.some(l=>l.includes('2026-09-30')));
});
test('native PPTX build records graph and refuses omitted evidence before writing',async()=>{
 const {buildDeck}=require('../core/renderer'),JSZip=require('jszip');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gj-narrative-'));
 try {
  const d=deck(),out=path.join(dir,'deck.pptx');const result=await buildDeck(d,out);assert.equal(result.slides,2);const scene=JSON.parse(fs.readFileSync(out+'.scene.json'));assert.equal(scene.narrative.bindings.length,2);const z=await JSZip.loadAsync(fs.readFileSync(out));const notes=await z.file('ppt/notesSlides/notesSlide1.xml').async('string');assert(notes.includes('[narrative]'));
  const bad=deck();bad.narrative.evidence[0].bindings[0].pointer='/rows/9/0';const rejected=path.join(dir,'bad.pptx');await assert.rejects(()=>buildDeck(bad,rejected),/[Nn]arrative/);assert(!fs.existsSync(rejected));assert(!fs.existsSync(rejected+'.scene.json'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('reviewed build protects private inputs and omits private notes from output',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brief-output-'));
 try {
  const {runBrief}=require('../core/semantics/narrative'), JSZip=require('jszip');
  const spec=deck(), brief={mode:'analysis',audience:'PRIVATE_TEST_AUDIENCE',
    pages:[{slide:1,topic:'收入',adds:'摘要'},{slide:2,topic:'收入',adds:'原始明细'}]};
  const src=path.join(dir,'spec.json'),out=path.join(dir,'deck.pptx'),secret=out+'.scene.json';
  fs.writeFileSync(src,JSON.stringify(spec));
  fs.writeFileSync(secret,JSON.stringify(brief));
  await assert.rejects(()=>runBrief([src,secret,'--out',out]),/overwrite input/);
  assert.equal(fs.readFileSync(secret,'utf8'),JSON.stringify(brief));
  const privateFile=path.join(dir,'brief.json');
  fs.renameSync(secret,privateFile);
  const report=await runBrief([src,privateFile,'--out',out]);
  assert.equal(report.status,'CHECKED');
  assert(!fs.readFileSync(out+'.scene.json','utf8').includes(brief.audience));
  const zip=await JSZip.loadAsync(fs.readFileSync(out));
  for (const part of zip.file(/\.xml$/)) assert(!(await part.async('string')).includes(brief.audience));
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

// Independent synthetic cases. Check the actual slide XML as well as the input graph.
const briefingCases=[
 ['目标分配','请确认按同期交付分配','城市','同期交付','建议目标',[['甲市',60,66],['乙市',40,44]]],
 ['预算申请','请审议增量预算','费用项','上期实际','本期申请',[['服务',12,13],['推广',8,9]]],
 ['展车门槛','请确认两万元准入门槛','组合','选装金额（万元）','是否适用',[['基础',1,'否'],['增强',2,'是']]],
 ['客群整合','按采购数量确定适用范围','客群','最低数量','适用规则',[['重点单位',1,'单台'],['普通企业',2,'批量']]],
 ['权益调整','请审议置换补贴调整','类别','现行补贴','建议补贴',[['同品牌',8,9],['其他品牌',5,5]]],
 ['竞品变化','价格下调与交付增长同期出现','月份','价格指数','交付量',[['上月',100,55],['本月',97,60]]],
 ['区域预测','北区预计低于自报两台','区域','自报','预测',[['北区',42,40],['南区',38,39]]],
 ['专项审批','请批准四台设备专项额度','批次','数量','单台上限',[['第一批',3,2],['第二批',1,1]]],
 ['经营成果','交付和复购均有改善','指标','上年同期','本期',[['交付',120,130],['复购',20,23]]],
 ['局部修改','仅更新甲市预测','城市','上期实际','本期预测',[['甲市',50,53],['乙市',45,48]]]
];
for (const [title,headline,category,basis,measure,rows] of briefingCases) {
 test('native business fixture: '+title,async()=>{
  const {runBrief}=require('../core/semantics/narrative'), JSZip=require('jszip');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gj-business-'));
  try {
   const slide={type:'table',title:headline,headers:[category,basis,measure],rows};
   const decision=headline.startsWith('请');
   const spec={title,slides:[slide],narrative:{
    objective:headline,claims:[{id:'c',kind:decision?'RECOMMENDATION':'FACT',text:headline,evidence_ids:['e']}],
    evidence:[{id:'e',source_id:'synthetic',bindings:rows.map((_,i)=>({slide:1,pointer:'/rows/'+i}))}],
    nodes:[{slide:1,role:'summary',question:title,claim_ids:['c'],evidence_ids:['e'],decision_ids:decision?['d']:[]}],
    decisions:decision?[{id:'d',question:headline,claim_ids:['c']}]:[],edges:[]}};
   const brief={mode:decision?'decision':title==='客群整合'?'execution':'analysis',audience:'业务负责人',
    max_pages:1,pages:[{slide:1,topic:title,adds:headline}],
    constraints:[{label:'基准',pointer:'/slides/0/headers/1',expected:basis}]};
   if(decision) Object.assign(brief,{ask:headline,ask_pointer:'/title',decision_id:'d'});
   const argv=['spec.json','brief.json'].map(name=>path.join(dir,name));
   if(title==='局部修改'){
    const old=structuredClone(spec);
    old.slides[0].rows[0][2]=51;
    argv.push(path.join(dir,'old.json'));
    fs.writeFileSync(argv[2],JSON.stringify(old));
    brief.edit={allow:['/slides/0/rows/0/2']};
   }
   fs.writeFileSync(argv[0],JSON.stringify(spec));
   fs.writeFileSync(argv[1],JSON.stringify(brief));
   const out=path.join(dir,'result.pptx');
   const reviewed=await runBrief([...argv,'--out',out]);
   assert.equal(reviewed.status,'CHECKED');
   const zip=await JSZip.loadAsync(fs.readFileSync(out));
   const xml=await zip.file('ppt/slides/slide1.xml').async('string');
   assert(xml.includes('<a:tbl>'));
   for(const value of [...slide.headers,...rows.flat()]) assert(xml.includes('>'+value+'<'),String(value));
   assert.equal(zip.file(/^ppt\/slides\/slide\d+\.xml$/).length,1);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
 });
}

test('allocation walkthrough builds ordered native tables without private source decisions',async()=>{
 const {runBrief}=require('../core/semantics/narrative'), JSZip=require('jszip');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gj-allocation-'));
 try {
  const files=['allocation.json','brief.json'].map(name=>path.resolve(__dirname,'../docs/examples/decision',name));
  const out=path.join(dir,'allocation.pptx');
  const report=await runBrief([...files,'--out',out]);
  assert.equal(report.status,'CHECKED');
  const zip=await JSZip.loadAsync(fs.readFileSync(out));
  assert.equal(zip.file(/^ppt\/slides\/slide\d+\.xml$/).length,3);
  for (const [i,slide] of require(files[0]).slides.entries()) {
   const xml=await zip.file('ppt/slides/slide'+(i+1)+'.xml').async('string');
   const cells=[...xml.matchAll(/<a:tc(?: [^>]*)?>([\s\S]*?)<\/a:tc>/g)].map(m=>
    [...m[1].matchAll(/<a:t(?: [^>]*)?>([^<]*)<\/a:t>/g)].map(t=>t[1]).join(''));
   assert.deepEqual(cells,[...slide.headers,...slide.rows.flat()].map(String));
  }
  const reason=require(files[1]).sources[0].reason;
  for(const part of zip.file(/\.xml$/)) assert(!(await part.async('string')).includes(reason));
  assert(!fs.readFileSync(out+'.scene.json','utf8').includes(reason));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
