'use strict';
// Checks declared argument structure and retained evidence; meaning and source truth require review.
const crypto=require('crypto');
const {getPointer,allowedBindingPath,allowedTextPath}=require('./numeric');
const ROLES=new Set(['cover','transition','summary','detail','comparison','decision','appendix']);
const RELATIONS=new Set(['introduces','supports','expands','contrasts','leads_to','recaps']);
const list=value=>Array.isArray(value)?value:[];
const KINDS=new Set(['FACT','CALCULATION','INTERPRETATION','HYPOTHESIS','RECOMMENDATION']);
const norm=value=>String(value??'').replace(/\s+/g,' ').trim();
const fingerprint=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
function inspectNarrative(spec,{plan}={}) {
  const graph=spec.narrative;
  const titles=new Map(),redundancy=[],errors=[],notes=[];
  const issue=message=>errors.push(message);
  const slides=spec.slides||[];
  const nodes=graph?.nodes||[];
  const bySlide=new Map(Array.isArray(nodes)?nodes.map(node=>[node?.slide,node]):[]);
  for(const [index,slide] of slides.entries()) {
    const title=norm(slide.title_short||slide.title);
    if(!title)continue;
    if(titles.has(title)) {
      const prior=titles.get(title),a=bySlide.get(prior),b=bySlide.get(index+1);
      const expanded=a?.role==='summary'&&b?.role==='detail'&&norm(b.expansion_note);
      if(!expanded)redundancy.push({slides:[prior,index+1],kind:'exact_title',reason:'Exact title repeated; reviewer decides whether it adds information.'});
    } else titles.set(title,index+1);
  }
  if(graph==null)return {status:redundancy.length?'PASS_WITH_NOTES':'NOT_RUN',scope:'exact-title candidates only; no declared narrative graph',errors,notes,redundancy,review_required:true,checks:{NARRATIVE_COHERENCE:'NOT_RUN',CROSS_SLIDE_REDUNDANCY:redundancy.length?'PARTIAL':'NOT_RUN',CLAIM_COVERAGE:'NOT_RUN',EVIDENCE_PRESERVATION:'NOT_RUN',DECISION_RELEVANCE:'NOT_RUN',VISUALIZATION_OPPORTUNITY_REVIEW:'NOT_RUN'}};
  const array=(value,label)=>{
    if(!Array.isArray(value)||value.length>500){issue(`${label} must be an array with at most 500 entries`);return [];}
    return value;
  };
  const text=(value,label)=>{if(typeof value!=='string'||!value.trim())issue(`${label} requires nonempty text`);};
  const id=(value,label)=>{if(typeof value!=='string'||!value.trim()||value.length>100)issue(`${label} requires an ID of 1–100 characters`);};
  const catalogue=(rows,label)=>{
    const map=new Map();
    for(const row of array(rows,label)) {
      if(!row||typeof row!=='object'||Array.isArray(row)){issue(`${label} entries must be objects`);continue;}
      id(row.id,`${label}.id`);if(map.has(row.id))issue(`${label} duplicate ID ${row.id}`);map.set(row.id,row);
    }
    return map;
  };
  if(typeof graph!=='object'||Array.isArray(graph)){issue('narrative must be an object');return {status:'FAIL',errors,review_required:true};}
  text(graph.objective,'narrative.objective');
  const claims=catalogue(graph.claims??[],'narrative.claims');
  const evidence=catalogue(graph.evidence??[],'narrative.evidence');
  const decisions=catalogue(graph.decisions??[],'narrative.decisions');
  const pageNodes=array(graph.nodes,'narrative.nodes'),edges=array(graph.edges??[],'narrative.edges');
  const validNodes=new Map(),usedClaims=new Set(),usedEvidence=new Set(),usedDecisions=new Set(),bindings=[];
  for(const node of pageNodes) {
    if(!node||typeof node!=='object'||Array.isArray(node)){issue('narrative.nodes entries must be objects');continue;}
    if(!Number.isInteger(node.slide)||node.slide<1||node.slide>slides.length){issue(`narrative node references missing slide ${node.slide}`);continue;}
    if(validNodes.has(node.slide))issue(`narrative node repeats slide ${node.slide}`);validNodes.set(node.slide,node);
    if(!ROLES.has(node.role))issue(`slide ${node.slide}: unknown narrative role ${node.role}`);
    text(node.question,`slide ${node.slide}.question`);
    const refs=(field,map,used)=>{
      for(const ref of array(node[field]??[],`slide ${node.slide}.${field}`)) {
        if(!map.has(ref))issue(`slide ${node.slide}: unknown ${field} ${ref}`);else used.add(ref);
      }
    };
    refs('claim_ids',claims,usedClaims);refs('evidence_ids',evidence,usedEvidence);refs('decision_ids',decisions,usedDecisions);
    if(!['cover','transition'].includes(node.role)&&!(node.claim_ids||[]).length)issue(`slide ${node.slide}: content page requires a declared claim`);
    if(node.role==='decision'&&!(node.decision_ids||[]).length)issue(`slide ${node.slide}: decision page requires a declared decision`);
    if(node.slide>1)text(node.transition,`slide ${node.slide}.transition`);
  }
  for(let page=1;page<=slides.length;page++)if(!validNodes.has(page))issue(`narrative omits slide ${page}`);
  const planClaims=plan?new Map((plan.claims||[]).map(claim=>[claim.id,claim])):null;
  const planSourceIds=plan?new Set((plan.sources||[]).map(source=>source.id)):null;
  for(const [eid,item] of evidence) {
    const list=array(item.bindings,`evidence ${eid}.bindings`);
    if(!list.length)issue(`evidence ${eid} requires retained output bindings`);
    if(planSourceIds&&item.source_id&&!planSourceIds.has(item.source_id))issue(`evidence ${eid} references unknown plan source ${item.source_id}`);
    if(!item.source_id)notes.push(`evidence ${eid}: no source_id; output presence does not establish source truth`);
    for(const binding of list) {
      if(!binding||!Number.isInteger(binding.slide)||binding.slide<1||binding.slide>slides.length){issue(`evidence ${eid} has an invalid binding slide`);continue;}
      const pointer=binding.pointer;
      if(typeof pointer!=='string'||!(allowedBindingPath(pointer)||allowedTextPath(pointer)||/^\/(rows\/\d+|series\/\d+\/values|items\/\d+)$/u.test(pointer))){issue(`evidence ${eid}: unsupported evidence pointer ${pointer}`);continue;}
      try {
        const value=getPointer(slides[binding.slide-1],pointer);
        if(value==null||typeof value==='string'&&!value.trim()||Array.isArray(value)&&!value.length)throw Error('binding is missing or empty');
        const node=validNodes.get(binding.slide);
        if(!node?.evidence_ids?.includes(eid))throw Error('bound slide does not reference this evidence ID');
        bindings.push({evidence_id:eid,slide:binding.slide,pointer,content_sha256:fingerprint({value,unit:slides[binding.slide-1].unit??null,period:slides[binding.slide-1].period??spec.period??null}),disposition:node.role==='appendix'?'appendix':'retained'});
      } catch(error){issue(`evidence ${eid}: ${error.message}`);}
    }
    if(item.required!==false&&!usedEvidence.has(eid))issue(`required evidence ${eid} is not covered`);
  }
  for(const [cid,claim] of claims) {
    text(claim.text,`claim ${cid}.text`);
    if(claim.parent_id){
      const seen=new Set([cid]);
      let parent=claim.parent_id;
      while(parent){
        if(seen.has(parent)||!claims.has(parent)){issue('Invalid claim ancestry: '+cid);break;}
        seen.add(parent);
        parent=claims.get(parent).parent_id;
      }
    }
    if(claim.level==='project'&&claims.get(claim.parent_id)?.level!=='business')issue('Project requires business parent: '+cid);
    if(claim.level==='case'&&!['business','project'].includes(claims.get(claim.parent_id)?.level))issue('Case requires business or project: '+cid);
    if(claim.level==='result'&&claim.status!=='已验证')issue('Verified result requires validation: '+cid);
    if(claim.status){
      if(!claim.contributor)issue('Specify contributor: '+cid);
      if(['已验证','已完成'].includes(claim.status)&&!claim.evidence_ids?.length)issue('Bind result evidence: '+cid);
      if(claim.level==='experiment'&&['已完成','已验证'].includes(claim.status))issue('Separate experiment from outcome: '+cid);
      if(claim.level==='next'&&['已完成','已验证'].includes(claim.status))issue('Separate plan from outcome: '+cid);
      notes.push([cid,claim.status,claim.contributor,'核对标题、正文与来源，保留进度和实际分工'].join(' · '));
    }
    if(planClaims) {
      const source=planClaims.get(cid);
      if(!source||norm(source.text)!==norm(claim.text)||(claim.kind||claim.type||'FACT')!==source.type)issue(`claim ${cid} does not match the validated reasoning plan`);
    }
    if(!KINDS.has(claim.kind||claim.type||'FACT'))issue(`claim ${cid}: unknown claim kind`);
    const refs=claim.evidence_ids??[...evidence.values()].filter(item=>list(claim.source_ids).includes(item.source_id)).map(item=>item.id);
    if(!Array.isArray(refs))issue(`claim ${cid}.evidence_ids must be an array`);
    else {
      if(!refs.length&&!['HYPOTHESIS','RECOMMENDATION'].includes(claim.kind||claim.type))issue(`claim ${cid}: factual or interpretive claim requires supporting evidence`);
      for(const ref of refs)if(!evidence.has(ref))issue(`claim ${cid}: unknown evidence ${ref}`);
    }
    if(claim.required!==false&&!usedClaims.has(cid))issue(`required claim ${cid} is not covered`);
  }
  for(const node of validNodes.values()) for(const cid of list(node.claim_ids)) {
    const claim=claims.get(cid);
    for(const eid of list(claim?.evidence_ids)) if(!list(node.evidence_ids).includes(eid))issue(`slide ${node.slide}: claim ${cid} is missing evidence reference ${eid}`);
  }
  for(const [did,decision] of decisions) {
    text(decision.question,`decision ${did}.question`);
    if(!usedDecisions.has(did))issue(`decision ${did} is not linked to an output page`);
    for(const ref of array(decision.claim_ids??[],`decision ${did}.claim_ids`))if(!claims.has(ref))issue(`decision ${did}: unknown claim ${ref}`);
    if(!norm(decision.owner)||!norm(decision.timing))notes.push(`decision ${did}: owner/timing not supplied; do not invent them`);
  }
  const uniqueEdges=new Set();
  for(const edge of edges) {
    if(!edge||!validNodes.has(edge.from)||!validNodes.has(edge.to)||edge.from>=edge.to){issue('narrative edges must connect existing pages in presentation order');continue;}
    if(!RELATIONS.has(edge.relation))issue(`unknown narrative relation ${edge.relation}`);
    text(edge.explanation,`edge ${edge.from}->${edge.to}.explanation`);
    const key=`${edge.from}:${edge.to}:${edge.relation}`;if(uniqueEdges.has(key))issue(`duplicate narrative edge ${key}`);uniqueEdges.add(key);
  }
  for(let page=1;page<slides.length;page++)if(!edges.some(edge=>edge?.from===page&&edge?.to===page+1))notes.push(`slides ${page}->${page+1}: no explicit transition edge`);
  const signatures=new Map();
  for(const node of validNodes.values()) {
    const signature=JSON.stringify([[...list(node.claim_ids)].sort(),[...list(node.evidence_ids)].sort()]);
    if(!(node.claim_ids||[]).length)continue;
    const prior=signatures.get(signature);
    if(prior) {
      const expanded=prior.role==='summary'&&node.role==='detail'&&norm(node.expansion_note);
      if(!expanded)redundancy.push({slides:[prior.slide,node.slide],kind:'same_claims_and_evidence',reason:'No declared new evidence; review for useful recap versus redundancy.'});
    }else signatures.set(signature,node);
  }
  return {status:errors.length?'FAIL':'PASS_WITH_NOTES',scope:'declared graph, referenced output presence and exact duplicate candidates; not source authenticity or semantic inference',errors,notes,bindings,redundancy,review_required:true,coverage:{slides:validNodes.size,total_slides:slides.length,claims:usedClaims.size,total_claims:claims.size,evidence:usedEvidence.size,total_evidence:evidence.size,decisions:usedDecisions.size},checks:{NARRATIVE_COHERENCE:errors.length?'FAIL':'PASS_WITH_NOTES',CROSS_SLIDE_REDUNDANCY:redundancy.length?'PARTIAL':'PASS',CLAIM_COVERAGE:errors.some(x=>x.includes('claim'))?'FAIL':'PASS',EVIDENCE_PRESERVATION:errors.some(x=>x.includes('evidence'))?'FAIL':'PASS',DECISION_RELEVANCE:decisions.size?'PASS_WITH_NOTES':'PARTIAL',VISUALIZATION_OPPORTUNITY_REVIEW:'NOT_RUN'}};
}
module.exports={inspectNarrative,ROLES,RELATIONS};

// Read-only decision review. Keep private meeting constraints outside the deck.
const fs = require('node:fs');
const {isDeepStrictEqual: equal} = require('node:util');

const {close,compensatedSum} = require('../reasoning/calculations');

function requireThat(ok, message) {
  if (!ok) throw new Error(message);
}
const filled = value => typeof value === 'string' && value.trim().length > 0;
const clean = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');

function changedPaths(a, b, path = '') {
  if (equal(a, b)) return [];
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length))
    return [path];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(key =>
    changedPaths(a[key], b[key], path + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1')));
}

// A claim may have several source values. Never silently choose a conflicting one.
function checkSources(spec, sources, errors) {
  requireThat(Array.isArray(sources), 'Expected sources');
  const targets = new Set();
  for (const rule of sources) {
    const {pointer, metric, period, unit, observations, selected, reason} = rule;
    requireThat(filled(pointer) && !targets.has(pointer) && [metric,period,unit].every(filled) &&
      Array.isArray(observations) && observations.length, 'Invalid source binding');
    targets.add(pointer);
    const ids = new Set();
    for (const item of observations) {
      requireThat(filled(item.id) && !ids.has(item.id) &&
        (filled(item.value) || Number.isFinite(item.value)), 'Invalid source observation');
      ids.add(item.id);
    }
    const conflict = observations.some(item => item.value !== observations[0].value);
    if (conflict && (!selected || !filled(reason))) {
      errors.push('Resolve source conflict: ' + pointer);
      continue;
    }
    const chosen = selected === undefined ? observations[0] : observations.find(item => item.id === selected);
    requireThat(chosen, 'Unknown selected source');
    if (getPointer(spec,pointer) !== chosen.value) errors.push('Source mismatch: ' + pointer);
  }
}

// Bind comparison options to real pages and evidence-bearing claims.
function checkOptions(spec, options, errors) {
  if (options === undefined) return;
  const {alternatives, recommended, rationale, baseline, sample} = options;
  requireThat(Array.isArray(alternatives) && alternatives.length >= 2 &&
    [recommended,rationale,baseline].every(filled) && Array.isArray(sample) &&
    sample.length > 0 && sample.every(filled) && new Set(sample).size === sample.length,
    'Specify a comparison basis, fixed sample and justified recommendation');
  const ids = new Set(), paths = new Set();
  for (const option of alternatives) {
    const {id,benefit,risk,basis,labels,benchmark,claim_id} = option;
    requireThat([id,benefit,risk,basis,labels,benchmark,claim_id].every(filled) &&
      !ids.has(id) && !paths.has(labels), 'Require distinct options and sample bindings');
    ids.add(id);
    paths.add(labels);
    const claim = spec.narrative.claims.find(c => c.id === claim_id);
    const node = spec.narrative.nodes.find(n => n.slide === option.slide);
    requireThat(claim?.evidence_ids?.length && node?.claim_ids?.includes(claim_id) &&
      [labels,benchmark].every(p => p.startsWith('/slides/' + (option.slide-1) + '/')),
      'Bind options to evidence and content on their declared page');
    if (!equal(getPointer(spec,labels),sample) || getPointer(spec,benchmark) !== baseline)
      errors.push('Different sample or benchmark: ' + id);
  }
  requireThat(ids.has(recommended), 'Recommendation must name an existing option');
}

function checkDisposition(candidates, keep) {
  requireThat(Array.isArray(keep), 'Expected keep list');
  const handled = new Set();
  for (const {slides,reason} of keep) {
    requireThat(filled(reason) && candidates.some(item => equal(item.slides,slides)),
      'State why both flagged pages are needed');
    handled.add(JSON.stringify(slides));
  }
  return candidates.filter(item => !handled.has(JSON.stringify(item.slides)));
}

function review(spec, brief, previous) {
  requireThat(spec.slides?.length && spec.narrative, 'Expected slides and narrative');
  const graph = inspectNarrative(spec);
  requireThat(!graph.errors.length, graph.errors.join('\n'));
  const {nodes, decisions = []} = spec.narrative;
  const {audience, mode, pages, constraints = [], edit, max_body, comparisons = []} = brief;
  requireThat(filled(audience) && ['decision','analysis','execution'].includes(mode), 'Missing audience or mode');
  requireThat(Array.isArray(pages) && pages.length === nodes.length, 'Describe every page');
  requireThat(Array.isArray(constraints) && Array.isArray(comparisons), 'Expected lists');
  const errors = [], candidates = [...graph.redundancy], changes = [];
  const ordered = [...nodes].sort((a,b) => a.slide - b.slide);
  const body = ordered.filter(n => !['cover','transition','appendix'].includes(n.role));
  requireThat(body.length, 'No substantive pages');
  if (brief.max_pages !== undefined) {
    requireThat(Number.isInteger(brief.max_pages) && brief.max_pages > 0, 'Invalid total page limit');
    if (ordered.length > brief.max_pages) errors.push('Total page limit exceeded including appendix');
  }
  checkSources(spec,brief.sources ?? [],errors);
  checkOptions(spec,brief.options,errors);
  if (max_body !== undefined) {
    requireThat(Number.isInteger(max_body) && max_body > 0, 'Invalid body limit');
    if (body.length > max_body) errors.push('Body exceeds agreed limit');
  }
  if (mode === 'decision') {
    requireThat(decisions.some(d => d.id === brief.decision_id), 'Unknown primary decision');
    if (!body[0].decision_ids?.includes(brief.decision_id)) errors.push('Bring decision forward');
    requireThat(allowedTextPath(brief.ask_pointer), 'Bind request to slide content');
    const ask = getPointer(spec.slides[body[0].slide - 1], brief.ask_pointer);
    if (!filled(ask) || !filled(brief.ask) || !ask.includes(brief.ask))
      errors.push('Opening request missing from bound text');
  }
  const retained = new Map(ordered.map(n => [n.slide,new Set()]));
  for (const binding of graph.bindings) retained.get(binding.slide).add(binding.content_sha256);
  for (const node of ordered) {
    const page = pages[node.slide - 1];
    requireThat(page.slide === node.slide && filled(page.adds) && filled(page.topic),
      'Missing topic or contribution on slide ' + node.slide);
    if (!body.includes(node)) continue;
    for (const prior of body.filter(p => p.slide < node.slide)) {
      const before = pages[prior.slide - 1];
      const repeats = clean(before.adds) === clean(page.adds);
      const sameQuestion = clean(prior.question) === clean(node.question);
      const sameTopic = clean(before.topic) === clean(page.topic);
      const subset = (field) => (node[field] || []).every(id => prior[field]?.includes(id));
      const evidence = retained.get(node.slide);
      const recycled = evidence.size > 0 && [...evidence].every(hash => retained.get(prior.slide).has(hash));
      const expanded = prior.role === 'summary' && node.role === 'detail' && filled(node.expansion_note);
      if (repeats || sameQuestion || (!expanded && sameTopic && (recycled || subset('evidence_ids')) && subset('decision_ids'))) {
        candidates.push({slides:[prior.slide,node.slide], kind:repeats ? 'same_contribution' :
          sameQuestion ? 'same_question' : 'topic_without_new_evidence', reason:node.expansion_note || null});
      }
    }
  }
  for (const rule of constraints) {
    requireThat(filled(rule.label) && Object.hasOwn(rule,'expected'), 'Invalid constraint');
    if (!equal(getPointer(spec,rule.pointer),rule.expected)) errors.push('Constraint changed: ' + rule.label);
  }
  // Compare actual header/sample cells, not the author's free-text description.
  for (const group of comparisons) {
    requireThat(Array.isArray(group) && group.length >= 2 && new Set(group).size === group.length,
      'Bind at least two distinct comparison paths');
    const values = group.map(p => getPointer(spec,p));
    if (values.slice(1).some(v => !equal(v,values[0]))) errors.push('Inconsistent comparison: ' + group.join(', '));
  }
  const totals = brief.totals ?? [];
  requireThat(Array.isArray(totals), 'Invalid totals');
  for (const {parts,total,unit,period} of totals) {
    requireThat(filled(unit) && filled(period) && Array.isArray(parts) && parts.length >= 2 &&
      new Set([...parts,total]).size === parts.length + 1, 'Expected distinct same-scope amount paths');
    const values = parts.map(path => getPointer(spec,path));
    const reported = getPointer(spec,total);
    requireThat([...values,reported].every(Number.isFinite), 'Use raw numeric amounts');
    if (!close(compensatedSum(values),reported)) errors.push('Reconcile total: ' + total);
  }
  if (edit !== undefined || previous !== undefined) {
    requireThat(previous && Array.isArray(edit?.allow) && edit.allow.length, 'Supply baseline and edit.allow');
    for (const p of edit.allow) {
      const value = getPointer(previous,p);
      requireThat(value === null || typeof value !== 'object', 'Only existing leaf edits allowed');
      const next = getPointer(spec,p);
      requireThat(next === null || typeof next !== 'object', 'Expected leaf value');
    }
    changes.push(...changedPaths(previous,spec));
    for (const p of changes) if (!edit.allow.includes(p)) errors.push('Unexpected edit: ' + p);
  }
  // Compare the reviewed reading of the actual wording with the evidence state.
  if(brief.readings!==undefined){
    requireThat(Array.isArray(brief.readings),'Expected readings');
    const reviewed=new Set();
    for(const reading of brief.readings){
      const claim=spec.narrative.claims.find(c=>c.id===reading.claim_id);
      const node=nodes.find(n=>n.slide===reading.slide);
      requireThat(claim?.status&&node?.claim_ids.includes(claim.id)&&allowedTextPath(reading.pointer),'Invalid reading');
      const actual=getPointer(spec.slides[reading.slide-1],reading.pointer);
      if(!filled(actual)||actual!==reading.text||claim.status!==reading.status||claim.contributor!==reading.contributor)
        errors.push('Review wording and ownership: '+claim.id);
      reviewed.add(claim.id);
    }
    for(const claim of spec.narrative.claims)
      if(claim.status&&!reviewed.has(claim.id))errors.push('Missing reading: '+claim.id);
  }
  if(brief.memory){
    const {locked=[],confirmed=[],choices=[],preferences=[],forbidden=[],requests=[]}=brief.memory;
    for(const group of [locked,confirmed,choices,preferences,forbidden,requests])
      requireThat(Array.isArray(group)&&group.every(filled),'Expected private string lists');
    for(const path of locked){
      requireThat(previous,'Locked paths require a baseline');
      if(!equal(getPointer(spec,path),getPointer(previous,path)))errors.push('Locked content changed: '+path);
    }
    for(const [i,slide] of spec.slides.entries()){
      const content=JSON.stringify(slide);
      if(forbidden.some(term=>content.includes(term)))errors.push('Private exclusion on slide '+(i+1));
    }
  }
  const pending = checkDisposition(candidates,brief.keep ?? []);
  return {status:errors.length ? 'FAIL' : pending.length ? 'REVIEW' : 'CHECKED',
    pending,
    audience, mode, body_pages:body.length, errors, candidates, changes, notes:graph.notes,
    human_review_required:true};
}

function read(file) {
  return JSON.parse(fs.readFileSync(file,'utf8'));
}
async function runBrief(args) {
  const output = args.indexOf('--out');
  let out;
  if (output >= 0) {
    requireThat(output === args.length - 2 && filled(args[output+1]), 'Expected --out deck.pptx at end');
    out = args[output+1];
    args = args.slice(0,output);
    requireThat(/\.pptx$/i.test(out), 'Output must be a PPTX');
  }
  requireThat([2,3].includes(args.length), 'Usage: node narrative.js spec.json brief.json [previous.json] [--out deck.pptx]');
  const [specPath,briefPath,previousPath] = args;
  const spec = read(specPath);
  const result = review(spec, read(briefPath), previousPath ? read(previousPath) : undefined);
  if (out && result.status === 'CHECKED') {
    const path = require('node:path');
    const {buildDeck} = require('../renderer');
    await buildDeck(spec,out,{specPath,specDir:path.dirname(path.resolve(specPath)),inputPaths:args});
    result.output = out;
  }
  return result;
}
if (require.main === module) {
  runBrief(process.argv.slice(2)).then(result => {
    console.log(JSON.stringify(result,null,2));
    process.exitCode = result.status === 'FAIL' ? 2 : result.status === 'REVIEW' ? 1 : 0;
  }).catch(error => {
    console.error(JSON.stringify({status:'FAIL',errors:[error.message]}));
    process.exitCode = 2;
  });
}
module.exports.review = review;
module.exports.runBrief = runBrief;
