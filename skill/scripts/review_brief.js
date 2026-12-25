'use strict';
// Read-only decision review. Keep private meeting constraints outside the deck.
const fs = require('node:fs');
const {isDeepStrictEqual: equal} = require('node:util');
const {inspectNarrative} = require('../../core/semantics/narrative');
const {getPointer,allowedTextPath} = require('../../core/semantics/numeric');

const {close,compensatedSum} = require('../../core/reasoning/calculations');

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
  return {status:errors.length ? 'FAIL' : candidates.length ? 'REVIEW' : 'CHECKED',
    audience, mode, body_pages:body.length, errors, candidates, changes, notes:graph.notes,
    human_review_required:true};
}

function read(file) {
  return JSON.parse(fs.readFileSync(file,'utf8'));
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    requireThat([2,3].includes(args.length), 'Usage: node review_brief.js spec.json brief.json [previous.json]');
    const result = review(read(args[0]),read(args[1]),args.length === 3 ? read(args[2]) : undefined);
    console.log(JSON.stringify(result,null,2));
    process.exitCode = result.errors.length ? 2 : result.candidates.length ? 1 : 0;
  } catch (error) {
    console.error(JSON.stringify({status:'FAIL',errors:[error.message]}));
    process.exitCode = 2;
  }
}
module.exports = {review};
