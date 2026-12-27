// Selection is advisory. Only a supplied basis can authorize a directed reading.
const scenes={
  executive:['executive-business-review','决策事项','依据与风险','方案取舍','table'],
  operations:['operating-review','经营表现','差异与口径','改善措施','chart'],
  annual:['annual-review','年度业务与个人职责','团队成果与探索边界','下一年计划','table'],
  strategy:['strategy-proposal','战略目标','能力缺口','阶段安排','architecture'],
  retrospective:['project-retrospective','目标与结果','偏差和复盘','后续改进','table'],
  organization:['organization-design','组织职责','支撑能力','协作方式','architecture'],
  research:['research-insight','研究问题','样本与观察','局限与启示','table'],
  innovation:['ai-agent-proposal','待验证假设','试验与反馈','下一步验证','table'],
  approval:['budget-review','审批范围','测算与备选方案','风险与条件','table'],
  execution:['training','执行目标','操作与分工','验收标准','process']
};
const relations={
  parallel:['table','同类同层，分类不表示顺序','key-message'],
  hierarchy:['architecture','明确上下级，不推断依赖','table'],
  time:['timeline','有日期或阶段先后，不推断因果','table'],
  process:['process','已知步骤和依赖，分支改用路线图','roadmap'],
  cause:['process','有方向和机制证据，相关性不足','table'],
  comparison:['table','统一维度、时间窗和分母','key-message'],
  distribution:['bar','明确单位和总体，重叠分类不可加总','table'],
  evolution:['timeline','有阶段记录及累积内容，不外推成熟度','table'],
  feedback:['image-evidence','有返回对象和反馈路径，缺失时只画正向步骤','process'],
  support:['architecture','明确支撑对象，不推断汇报线','table']
};
const purposes=['高管决策汇报','经营分析','年度述职','战略规划','项目复盘','组织建设','市场与用户研究','创新探索','政策及预算审批','一线业务执行'];
const directed={stages:['evolution','process','time','cause'],layers:['support','hierarchy'],loop:['feedback']};
function compose(panels,relation,supported,visual){
  if(!Array.isArray(panels)||panels.length<2||panels.length>4||
    new Set(panels.map(p=>p.id)).size!==panels.length)throw Error('Provide 2–4 distinct panels');
  for(const p of panels){
    if(!filled(p.id)||!['table','chart','metric','text','image','stages','layers','loop'].includes(p.kind))
      throw Error('Unknown panel or missing ID');
    if(Object.hasOwn(directed,p.kind)&&(!supported||!directed[p.kind].includes(relation)))
      throw Error('Supply matching relation and basis or use a neutral table');
  }
  const priority=[...Object.keys(directed),visual,'chart','table','metric','image','text'];
  const main=priority.map(kind=>panels.find(p=>p.kind===kind)).find(Boolean);
  return {primary:main.id,axis:['stages','loop'].includes(main.kind)?'rows':'columns'};
}
const filled=x=>typeof x==='string'&&x.trim();
function contextual({context:c={},intents=[],handoff}) {
  if(handoff){
    if(!filled(handoff.question))throw Error('Expected research question');
    for(const field of ['facts','evidence','definitions','estimates','options','risks','actions']){
      if(!Array.isArray(handoff[field])||!handoff[field].every(filled))throw Error('Expected string[] '+field);
    }
    if(handoff.facts.length&&!handoff.evidence.length)throw Error('Provide evidence for facts');
  }
  const purpose=Object.keys(scenes)[purposes.indexOf(c.purpose)]??c.purpose;
  const scene=purpose??(c.decision?'executive':c.audience==='frontline'?'execution':handoff?'research':'operations');
  if(!Object.hasOwn(scenes,scene)||!Array.isArray(intents)||typeof c.decision!=='undefined'&&typeof c.decision!=='boolean')
    throw Error('Invalid context or intents');
  const [storyline,first,middle,last,visual]=scenes[scene];
  const decision=c.decision??['executive','approval'].includes(scene);
  const pages=c.pages??(intents.length||3);
  if(!Number.isInteger(pages)||pages<1||pages>100||intents.length>pages||
     c.minutes!=null&&(!Number.isFinite(c.minutes)||c.minutes<=0))throw Error('Check page/time budget');
  const compact=pages<=2||c.minutes/pages<1||c.setting==='briefing';
  const opening=decision?'待决事项与依据':scene==='executive'||scene==='approval'?'进展与范围':first;
  const focus=c.audience==='frontline'?'操作与验收':c.audience==='executive'?'影响与风险':c.setting==='pre_read'?'口径与证据明细':middle;
  const jobs=pages===1?[[opening,middle,last]]:pages===2?[[opening,middle],[last]]:
    Array.from({length:pages},(_,i)=>[i===0?opening:i===pages-1?last:middle]);
  const plan=Array.from({length:pages},(_,i)=>{
    const item=intents[i]??{};
    const rule=Object.hasOwn(relations,item.relation)&&relations[item.relation];
    if(item.relation&&!rule)throw Error('Unknown relation');
    const supported=rule&&filled(item.basis);
    const task=jobs[i];
    const sources=[];
    if(handoff){
      if(i===0)sources.push('question');
      if(i===0||pages>2&&i<pages-1)sources.push('facts','evidence','definitions','estimates');
      if(i===pages-1||i===0&&decision)sources.push('options','risks','actions');
    }
    const compound=item.panels&&compose(item.panels,item.relation,supported,visual);
    return {page:i+1,...(compound?{compound}:{}),task,...(handoff?{sources:sources.filter(k=>handoff[k].length)}:{}),weight:i===0&&(decision||compact)?'primary':'detail',
      type:compound?'image-evidence':supported?rule[0]:rule?'table':'key-message',fallback:rule?rule[2]:'table',
      check:supported?rule[1]:'未确认关系，保留事实并核对依据',intent:typeof item==='string'?item:item.intent};
  });
  return {storyline,decision,focus,visual,compact,plan,...(handoff?{review:{question:handoff.question,
    estimates:handoff.estimates.map((_,i)=>({index:i,status:'正在研究测算'})),
    actions:handoff.actions.map((_,i)=>({index:i,kind:'RECOMMENDATION'})),
    check:'逐项绑定证据及口径。测算保留假设，备选与行动不代表批准。'}}:{})};
}
module.exports={contextual,scenes,relations,purposes};
