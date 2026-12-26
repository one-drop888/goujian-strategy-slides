'use strict';
const { measure, balancedWrap, resolveTitle } = require('../planner/title');
const { ensureContrast, mix } = require('../style/resolve-style');

// Keep a signed change distinct from a judgment of business performance.
// Read signed values only in a column explicitly bound to a named baseline.
function variancePlan(s) {
  const v = s.row_variance;
  if (v === undefined) return null;
  if (s.type !== 'table' || s.composition && s.composition !== 'table-detail')
    throw Error('row_variance requires a native table');
  const {base, actual, change, review = []} = v;
  const indices = [base, actual, change];
  if (new Set(indices).size !== 3 || !indices.every(i => Number.isInteger(i) && i > 0 && i < s.headers.length && String(s.headers[i]??'').trim()))
    throw Error('row_variance needs three distinct named measure columns after the row label');
  if (review.some(i => !Number.isInteger(i) || i < 0 || i >= s.rows.length))
    throw Error('row_variance review row outside table');
  function decimal(input, index) {
    const raw = String(input??'').trim().replace(/^−/, '-');
    const match = /^([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,6}))?(%|pp|个百分点)?$/.exec(raw);
    if (!match || raw.length>48) throw Error('row_variance requires explicit decimal values in row '+(index+1));
    const n = BigInt(match[2].replace(/,/g,'') + (match[3]||'').padEnd(6,'0'));
    return {n:match[1] === '-' ? -n : n, unit:match[4]||'', sign:match[1]};
  }
  return s.rows.map((row,i) => {
    if (!Array.isArray(row)||row.length!==s.headers.length) throw Error('row_variance requires rectangular data');
    const [a,b,d] = indices.map(j => decimal(row[j],i));
    if (a.unit !== b.unit || !['','%'].includes(a.unit) ||
        !(a.unit === '%' ? ['pp','个百分点'].includes(d.unit) : d.unit === ''))
      throw Error('row_variance unit mismatch in row '+(i+1));
    if (b.n - a.n !== d.n || (d.n !== 0n && !d.sign))
      throw Error('row_variance requires exact signed actual minus base in row '+(i+1));
    if (review.includes(i)) {
      if (!row.some((c,j)=>!indices.includes(j) && /待核|待确认|复核|review|verify/i.test(String(c))))
        throw Error('review row needs a visible review label');
      return 'review';
    }
    return d.n > 0n ? 'up' : d.n < 0n ? 'down' : 'level';
  });
}

function rowInk(direction, background) {
  const tone = {up:'AF2434',down:'00684A',review:'924400'}[direction];
  if (!tone) return null;
  const fill = mix(background,direction==='review'?'FFAA39':tone,direction==='review' ? .21 : .085);
  return {fill, color:ensureContrast(tone,fill,4.5)};
}

function fitLine(value, family, max, min, width) {
  const str = String(value??'');
  if (!str.trim() || /[\r\n]/.test(str)) throw Error('Provide a nonempty one-line value');
  for (let size=max;size>=min;size--)
    if (measure(str,family,size).width <= width) return size;
  throw Error('Shorten the display value or choose a full-width exhibit');
}

function shares(s,series) {
  const values=series[0]?.values, labels=series[0]?.labels||s.labels;
  if (!['bar','column'].includes(s.chartType||s.type) || !s.insight?.trim() ||
      series.length!==1 || !Array.isArray(values) || !values.length || values.length>6 ||
      !labels || labels.length!==values.length || labels.some(t=>typeof t!=='string'||!t.trim()) ||
      new Set(labels).size!==labels.length || values.some(v=>!Number.isSafeInteger(v)||v<0))
    throw Error('share_table requires a bar/column chart, insight and 1–6 unique categories of nonnegative integer counts');
  if (!s.unit?.trim() || /[%％]|百分点|\bpp\b/i.test(s.unit||'') || /%/.test(s.numberFormat||''))
    throw Error('share_table requires counts, not a percentage scale');
  const total=values.reduce((a,b)=>a+b,0);
  if(!Number.isSafeInteger(total)||total<=0) throw Error('share_table needs a positive safe total');
  if (total!==s.share_total) throw Error('share_table counts must sum to the declared share_total');
  return labels.map((label,i)=>[label,(values[i]*100/total).toFixed(1)+'%']);
}

function editorial(primitives, style) {
  const {text,line,C,F,left,width,notes,finish} = primitives;
  const scene = {space:'slide',role:'evidence'};
  function put(slide,value,x,y,w,h,fontSize,bold=false,color=C.text,extra={}) {
    if (value == null || value === '') return;
    const lines=balancedWrap(String(value),F.cjk,fontSize,w);
    if (lines.length*fontSize*1.34/72 > h+.015 ||
      lines.some(t=>measure(t,F.cjk,fontSize,bold).width>w+.001))
      throw Error('Editorial text exceeds its frame. Shorten the text or split the page: '+String(value).slice(0,24));
    text(slide,lines.join('\n'),x,y,w,h,{fontSize,bold,color,scene,...extra});
  }

  function cover(slide,s,spec) {
    const bg=C.text, ink=ensureContrast(style.background,bg,4.5);
    const soft=ensureContrast(mix(C.accent,ink,.68),bg,4.5);
    slide.background={color:bg};
    const flow=resolveTitle({...s,title:s.title||spec.title},{...F,titleSize:48},width);
    const y=3.45-flow.h/2;
    slide._scene.title={...flow,titleY:y,subtitleY:y+flow.h+.26};
    put(slide,s.kicker||spec.brand,left,.6,width,.45,15,true,soft,{scene:{role:'decoration',space:'slide'}});
    text(slide,flow.lines.join('\n'),left,y,width,flow.h,{fontSize:flow.size,bold:true,color:ink,valign:'top',scene:{id:'claim',role:'claim',space:'slide'}});
    if(flow.subtitleH) text(slide,flow.subtitleLines.join('\n'),left,y+flow.h+.26,width,flow.subtitleH,
      {fontSize:Math.min(F.bodySize,17),color:soft,valign:'top',scene:{id:'subtitle',role:'subtitle',space:'slide'}});
    put(slide,s.footer||spec.footer,left,6.6,width,.4,12,false,soft,{scene:{role:'source',space:'slide'}});
    notes(slide,s);
  }

  function focus(slide,s,b) {
    const main=s.items.find(i=>i.highlight===true);
    const peers=s.items.filter(i=>i!==main);
    const split=b.w*.49, w=peers.length?split:b.w, mid=b.y+b.h*.48;
    const annotation=i=>[i.note,i.delta].filter(v=>v!=null&&v!=='').join('  ');
    const size=fitLine(main.value,F.cjk,Math.min(85,Math.floor(b.h*17)),34,w);
    put(slide,main.label||main.title,b.x,mid-1.24,w,.44,18,true);
    put(slide,main.value,b.x,mid-.8,w,1.6,size,true,C.accent);
    put(slide,annotation(main),b.x,mid+.92,w,.75,16,false,C.muted,{valign:'top'});
    const x=b.x+split+.38, rw=b.w-split-.38, rh=Math.min(1.55,b.h/peers.length);
    peers.forEach((item,i)=>{
      const y=b.y+(b.h-rh*peers.length)/2+rh*i;
      const vw=rw*.47;
      const size=fitLine(item.value,F.cjk,26,17,vw);
      put(slide,item.value,x,y+.13,vw,rh-.26,size,true);
      const nx=x+vw+.12,nw=rw-vw-.12;
      const note=annotation(item);
      put(slide,item.label||item.title,nx,y+(note?rh/2-.44:rh/2-.22),nw,.43,16,true);
      put(slide,note,nx,y+rh/2+.015,nw,.51,13,false,C.muted,{valign:'top'});
      if (i) line(slide,x,y,rw,C.line,.75,'slide');
    });
    finish(slide,s);
  }

  function summary(slide,s,b) {
    const rh=Math.min(1.35,b.h/s.items.length);
    const y0=b.y+(b.h-rh*s.items.length)*.35;
    s.items.forEach((item,i)=>{
      const heading=typeof item==='string'?item:item.title||item.label||item.heading;
      const detail=item.note||item.detail||item.description||item.implication;
      const y=y0+i*rh;
      if (i) line(slide,b.x,y,b.w,C.line,.75,'slide');
      put(slide,heading,b.x,y+.10,detail?b.w*.245:b.w,rh-.20,18,true,C.accent);
      put(slide,detail,b.x+b.w*.275,y+.10,b.w*.725,rh-.20,17);
    });
    finish(slide,s);
  }

  function reveal(slide,s,b) {
    const statement=String(s.statement||s.body);
    const size=fitLine(statement,F.cjk,76,32,b.w);
    const middle=b.y+b.h*.46;
    put(slide,statement,b.x,middle-.78,b.w,1.56,size,true,C.accent,{align:'center'});
    put(slide,s.note,b.x+b.w*.07,middle+.95,b.w*.86,.78,18,false,C.muted,
      {align:'center',valign:'top'});
    finish(slide,s);
  }

  function exhibit(slide,s,b,series) {
    const w=s.insight?b.w*.645:b.w;
    const axis=[s.unit,s.period,s.axis_note].filter(Boolean).join(' · ');
    put(slide,axis,b.x,b.y,w,.32,12,false,C.muted);
    if(s.insight) {
      const x=b.x+w+.42, rw=b.w-w-.42;
      const j=s.highlightIndex, v=series[0].values[j];
      const show=Number.isInteger(j)&&series.length===1&&Number.isFinite(v)&&
        Number.isSafeInteger(v)&&s.unit&&!s.numberFormat&&!/[%％]/.test(s.unit)&&
        ['column','bar'].includes(s.chartType||'bar');
      let y=b.y+.18;
      if(s.share_table) {
        const rows=shares(s,series);
        const height=.41*(rows.length+1);
        const tokens=style.tokens.table;
        const data=[s.share_table,...rows].map((r,i)=>r.map((t,k)=>{
          const focus = i===j+1;
          fitLine(t,F.cjk,13,13,rw*(k ? .32 : .68)-.17);
          return {text:t,options:{bold:!i||focus,align:k?'right':'left',
            color:!i?tokens.headerText:focus?C.accent:C.text,
            fill:!i?tokens.headerFill:focus?C.accentSoft:tokens.bodyFill}};
        }));
        slide.addTable(data,{x,y:b.y,w:rw,rowH:.41,colW:[rw*.68,rw*.32],fontFace:F.cjk,
          fontSize:13,margin:[1,5,1,5],valign:'middle',autoPage:false,scene,
          border:[{type:'solid',pt:.5,color:C.line},{type:'none'},{type:'solid',pt:.5,color:C.line},{type:'none'}]});
        y=b.y+height+.24;
      } else if(show) {
        const value=v.toLocaleString('en-US');
        const size=fitLine(value,F.cjk,45,24,rw);
        put(slide,series[0].labels[j]+'（'+s.unit+'）',x,y,rw,.56,14,true,C.muted);
        put(slide,value,x,y+.58,rw,.94,size,true,C.accent);
        y+=1.77;
      }
      put(slide,s.insight,x,y,rw,b.y+b.h-y,17,!show,C.text,{valign:'top'});
    }
    const gap=axis ? .46 : 0;
    return {x:b.x,y:b.y+gap,w,h:b.h-gap,scene};
  }
  return {cover,focus,summary,exhibit,reveal,put};
}
module.exports={editorial,variancePlan,rowInk,fitLine,shares};
