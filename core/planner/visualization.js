'use strict';
// Read-only, offline planning. Never open an asset or execute a supplied instruction.
const {resolveSlide}=require('../composition/resolver');
const root=require('path').resolve(__dirname,'../..');
const RULES=[
  [/截图|界面标注|操作入口|screenshot|annotat(e|ion)|screen capture/i,'document-evidence','process','每页一张原图，标注真实区域。无图只讲已核实步骤。'],
  [/分镜|图集|实拍|多张|照片|场景图|真实瞬间|storyboard|gallery|photos/i,'image-gallery','customer-journey','按经历顺序排列不同画面，注明实拍或示意。'],
  [/主视觉|全幅|hero image|full bleed/i,'image-hero','statement','选一张有标题安全区的授权图片。'],
  [/图像|图文|图片|门店体验|产品图|image|photograph|illustration/i,'image-insight','key-message','一张主图加一条可核实的说明。'],
  [/瀑布图|waterfall|费用变动|增减贡献|差额|较自报|明细|清单|exact|table|reconcil/i,'table','table','以指定基准核差，用带符号的明细表，注明替代形式。'],
  [/气泡图|散点图|热力图|组合图|scatter|bubble chart|heatmap|combo chart/i,'table','table','当前未实现该图形，保留原数据表并说明限制。'],
  [/访谈|原话|顾虑|voice of customer|interview|verbatim/i,'evidence-quote','key-message','引用原话并标明来源，另列解释。不能用个案估算频率。'],
  [/同比|环比|趋势|按月|trend|time series|year.over.year/i,'trend','table','统一时间窗，至少两个时点。单期横向比较用条形图。'],
  [/漏斗|转化|funnel|conversion/i,'funnel','process','同一批对象的递减计数才画漏斗，否则展示流程。'],
  [/前后|变化前|变化后|before|after/i,'before-after','comparison','前后用相同口径和顺序。'],
  [/占比|构成|组成|支出结构|composition|breakdown|share of/i,'column','table','互斥且穷尽的计数可配占比表，核对独立总数。'],
  [/驱动|原因|因果|driver|cause|why/i,'driver-tree','bar','区分假设和已验证机制，只有频次时用条形图。'],
  [/优先级|重要.*紧急|priority|impact.*effort/i,'priority','table','仅用已提供的坐标，缺坐标保留排序表。'],
  [/里程碑|时间线|节点日期|上线节奏|大事记|timeline|milestone|chronology/i,'timeline','process','标明日期，区别计划和实际。'],
  [/客户旅程|用户旅程|体验路径|journey/i,'customer-journey','process','按用户经历排序，标出关键转折。'],
  [/路径|规划|阶段|路线图|roadmap|phase/i,'roadmap','timeline','明确阶段、工作流及已知依赖。'],
  [/对标|竞品|比较|方案对比|benchmark|compare|alternatives/i,'benchmark','table','各方案按同一标准比较。多项查数用表。'],
  [/风险|risk/i,'risk','table','风险与应对逐项对应。'],
  [/流程|步骤|培训|操作指南|process|steps|training/i,'process','executive-summary','使用动作和对象描述每一步。'],
  [/架构|系统|连接|协同|组织关系|architecture|system|operating model/i,'architecture','table','按角色或层级归组，不虚构依赖或流量。'],
  [/产品发布|单一成果|product launch|reveal/i,'statement','key-message','聚焦一个有测试条件的结果。'],
  [/核心指标|达成率|\bkpi\b|scorecard/i,'kpi','table','突出一个主指标，列出分母和基准。'],
  [/排名|排行|分布|ranking|ranked/i,'bar','table','标出单位和类别，缺失值不记作零。']
];
const plain=['key-message','key-message','写出核心判断，证据不足时保留问题。'];
function match(intent){
  if(typeof intent!=='string'||!intent.trim()) throw Error('Expected a nonempty intent');
  return RULES.find(([re])=>re.test(intent))?.slice(1)||plain;
}
function recommendArchetype(intent=''){return intent.trim()?match(intent)[0]:plain[0];}
function plan(input){
  if(input.context||input.handoff)return require("./context").contextual(input);
  if(!Array.isArray(input.intents)||!input.intents.length)throw Error('Provide intents[]');
  if(input.images!==undefined && typeof input.images!=='boolean')throw Error('images must be boolean');
  return input.intents.map((intent,i)=>{
    const [preferred,fallback,check]=match(intent);
    const image=preferred.startsWith('image-')||preferred==='document-evidence';
    const type=image&&input.images!==true?fallback:preferred;
    return {page:i+1,type,composition:resolveSlide({type},root).slide.composition,
      preferred,fallback,check,...(image?{asset:preferred==='document-evidence'?'one verified screenshot per page':'licensed and attributed images'}:{})};
  });
}
function review(spec){
  if(!Array.isArray(spec.slides)||!spec.slides.length)throw Error('Provide slides[]');
  const warnings=[],used=new Map(),assets=new Map((spec.assets||[]).map(a=>[a.id,a]));
  let last='',run=0,graphics=0,body=0;
  spec.slides.forEach((raw,i)=>{
    const {slide:s,renderer:r}=resolveSlide(raw,root);
    const warn=(code,fix)=>warnings.push({page:i+1,code,fix});
    const repeated=s.analytical_series?.id;
    const key=s.composition;
    run=key===last?run+1:1;last=key;
    if(run>=4&&(!repeated||!spec.slides.slice(i-3,i+1).every(t=>t.analytical_series?.id===repeated)))
      warn('REPEATED_LAYOUT','连续四页同构。查数页可保留，其他页按关系换图或合并。');
    if(!['cover','section'].includes(r)){
      body++;
      if(['chart','multimodal','process','timeline','funnel','pyramid','hierarchy','matrix','architecture','roadmap'].includes(r)||s.dashboard)graphics++;
    }
    if(['chart','funnel','table','kpi'].includes(r)&&!s.source?.length&&!s.evidence?.length)
      warn('CHECK_SOURCE','核实并标注依据，模拟数据需明示。');
    if(r==='chart'&&!s.unit)warn('CHECK_UNIT','确认单位和分母。');
    const ids=s.panels?s.panels.filter(p=>p.kind==='image').map(p=>p.asset_id):s.asset_ids||[];
    for(const id of ids){
      const a=assets.get(id);
      if(!a||!(a.source||a.attribution)?.trim())warn('IMAGE_SOURCE','需要可追溯素材，缺图改用有依据的文字或流程。');
      if(!a)continue;
      const path=a.path||id;
      if(used.has(path))warn('REUSED_IMAGE','核对与第 '+used.get(path)+' 页重复的图片，确认是否需要对照。');
      else used.set(path,i+1);
      if(!a.caption?.trim())warn('IMAGE_CAPTION','补充图注，说明是实拍、原始证据还是示意。');
    }
  });
  if(body>=4&&!graphics)warnings.push({page:null,code:'TEXT_ONLY',fix:'检查是否可用图形解释过程、变化或结构。精确查数保留表格。'});
  return {pages:spec.slides.length,graphic_pages:graphics,warnings,scope:'Advisory only. Inspect the rendered pages separately.'};
}
module.exports={recommendArchetype,plan,review};
if(require.main===module){
  try{
    const action=process.argv[2];
    if(action==='--rules'){
      const {scenes,relations,purposes}=require('./context');
      console.log(JSON.stringify({scenes,relations,purposes},null,2));
      return;
    }
    if(!['--plan','--review'].includes(action))throw Error('Use --plan or --review with JSON on stdin');
    const input=JSON.parse(require('fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify(action==='--plan'?plan(input):review(input),null,2));
  }catch(e){console.error(e.message);process.exitCode=2;}
}
