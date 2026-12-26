const { columns } = require('../compositions/layout');
const {buildRoadmapDag}=require('../../composition/roadmap-dag');
const {buildTimeline,TIMELINE_AXIS}=require('../../composition/timeline');
const {resolveTitle,balancedWrap}=require('../../planner/title');
const {createChartHelper,labelOptions}=require('../charts');

function createSlideRenderers(pptx, style, spec) {
  const { createPrimitives } = require('../primitives/base');
  const primitives = createPrimitives(pptx, style);
  const { base, finish, notes, text, line, C, F, W, H, left, right, width } = primitives;
  const charts = createChartHelper(style);
  const layout = style.style.editorial_layout === true
    ? require('../editorial').editorial(primitives,style) : null;
  const body = style.layout?.bodySize || F.bodySize || 15;

  const txt=(v)=>v==null?'':String(v);
  const itemTitle=(it)=>typeof it==='string'?it:(it.title||it.label||it.heading||'');
  const itemNote=(it)=>typeof it==='string'?'':(it.note||it.detail||it.description||'');

  function cover(s) {
    const slide=pptx.addSlide(); slide.background={color:style.background};
    if(layout) return layout.cover(slide,s,spec);
    const flow=resolveTitle({...s,title:s.title||spec.title},{...F,titleSize:Math.max(36,F.titleSize+10)},width);
    const ty=2.03,sy=ty+flow.h+.35,ruleY=Math.max(5.73,(flow.subtitleH?sy+flow.subtitleH:ty+flow.h)+.4);
    if(ruleY>6.25)throw Error('Cover heading needs a shorter title/subtitle');
    slide._scene.title={...flow,titleY:ty};
    const dark=style.style.cover_treatment==='band';
    if(dark) slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:W,h:.20,line:{color:C.accent},fill:{color:C.accent}});
    text(slide,s.kicker||spec.brand||'构见 · GOUJIAN',left,1.0,width,.32,{fontSize:12,bold:true,color:C.accent,scene:{role:'decoration',space:'slide'}});
    text(slide,flow.lines.join('\n'),left,ty,width,flow.h,{fontSize:flow.size,bold:true,valign:'top',scene:{id:'claim',role:'claim',space:'slide'}});
    if(flow.subtitleH)text(slide,flow.subtitleLines.join('\n'),left,sy,width,flow.subtitleH,{fontSize:Math.min(F.bodySize,17),color:C.muted,valign:'top',scene:{id:'subtitle',role:'subtitle',space:'slide'}});
    line(slide,left,ruleY,style.style.cover_treatment==='editorial'?width:2.1,C.accent,1.5);
    text(slide,s.footer||spec.footer||'',left,6.66,width,.25,{fontSize:10,color:C.muted,scene:{role:'source',space:'slide'}});
    notes(slide,s);
  }

  function section(s) {
    const slide=pptx.addSlide(); slide.background={color:C.accentSoft};
    const flow=resolveTitle(s,{...F,titleSize:36},width);slide._scene.title={...flow,titleY:2.5};
    text(slide,s.number==null?'':String(s.number).padStart(2,'0'),left,1.2,2,.7,{fontSize:30,bold:true,color:C.accent,scene:{role:'decoration',semantic_role:'section_number',space:'slide'}});
    text(slide,flow.lines.join('\n'),left,2.5,width,flow.h,{fontSize:flow.size,bold:true,valign:'top',scene:{id:'claim',role:'claim',space:'slide'}});
    if(flow.subtitleH)text(slide,flow.subtitleLines.join('\n'),left,2.5+flow.h+.35,width,flow.subtitleH,{fontSize:Math.min(F.bodySize,17),color:C.muted,scene:{role:'subtitle',space:'slide'}});
    notes(slide,s);
  }

  function statement(s) {
    const slide=pptx.addSlide(); const b=base(slide,s);
    if(layout && s.type==='statement' && !s.decision_points?.length &&
       !/[\r\n]/.test(s.statement||s.body) &&
       require('../../planner/title').measure(s.statement||s.body,F.cjk,32).width<=b.w)
      return layout.reveal(slide,s,b);
    if(s.decision_points?.length) {
      text(slide,balancedWrap(s.statement||s.body,F.cjk,F.bodySize+10,b.w*.54).join('\n'),b.x,b.y+.45,b.w*.54,b.h-1,{fontSize:F.bodySize+10,bold:true,valign:'top',scene:{space:'slide'}});
      const x=b.x+b.w*.62,w=b.w*.38,rh=b.h/s.decision_points.length;
      s.decision_points.forEach((p,i)=>{
        const y=b.y+i*rh;
        text(slide,p.title,x,y,w,.42,{fontSize:16,bold:true,color:C.accent,scene:{space:'slide'}});
        text(slide,p.note,x,y+.6,w,rh-.8,{fontSize:16,color:C.muted,valign:'top',scene:{space:'slide'}});
      });finish(slide,s);return;
    }
    line(slide,left,2.22,.70,C.accent,4);
    text(slide,s.statement||s.body,left,2.72,width*.92,2.5,{fontSize:F.bodySize+10,bold:true,valign:'top'});
    if(s.note) text(slide,s.note,left,5.52,width,.66,{fontSize:15,color:C.muted});
    finish(slide,s);
  }

  function summary(s) {
    const slide=pptx.addSlide(); const b=base(slide,s);
    if(layout) return layout.summary(slide,s,b);
    const rowH=Math.min(1.14,4.65/s.items.length);
    s.items.forEach((it,i)=>{
      const y=1.94+i*rowH;
      text(slide,String(i+1).padStart(2,'0'),left,y,.42,.34,{fontSize:12,color:C.accent,bold:true});
      text(slide,itemTitle(it),left+.68,y,2.72,rowH-.22,{fontSize:F.bodySize,bold:true,valign:'top'});
      text(slide,itemNote(it)||it.implication||'',left+3.64,y,width-3.64,rowH-.22,{fontSize:F.bodySize,color:C.muted,valign:'top'});
      line(slide,left+.68,y+rowH-.15,width-.68,C.line,.6);
    }); finish(slide,s);
  }

  function kpi(s) {
    const slide=pptx.addSlide(); const b=base(slide,s);
    if(s.dashboard) {
      const dw=b.w*.59,rx=b.x+b.w*.65,rw=b.w*.35,ch=b.h-.7;
      text(slide,s.dashboard.unit,b.x,b.y,dw,.28,{fontSize:11,color:C.muted,scene:{space:'slide'}});
      const dashboardSeries=s.dashboard.series.map(x=>({...x,labels:s.dashboard.labels}));
      const dashboardMissing=dashboardSeries.some(x=>(x.values||[]).some(value=>value==null));
      const colors=style.encoding
        ? style.encoding.colorsFor('line',s.dashboard.series,s)
        : charts.tokens.chart.palette.slice(0,2);
      const numberFormat=s.dashboard.numberFormat||'0.##';
      const labelStrategy=style.encoding?style.encoding.encodingPlan(s).label_strategy:null;
      slide.addChart(pptx.ChartType.line,dashboardSeries,charts.options({
        x:b.x,y:b.y+.5,w:dw,h:ch,showLegend:true,legendFontSize:11,
        ...(dashboardMissing?{displayBlanksAs:'gap'}:{}),
        chartColors:colors,
        ...labelOptions('line',labelStrategy,{showValue:false,showCatName:false,showSerName:false,showPercent:false,showLabel:false}),
        dataLabelFormatCode:numberFormat,valAxisLabelFormatCode:numberFormat,
        catAxisLabelFontSize:12,valAxisLabelFontSize:11,
        valGridLine:{color:charts.tokens.chart.grid,size:.5,style:style.style.chart_grid==='none'?'none':'solid'},
        showMarker:true,lineDataSymbol:'circle',lineDataSymbolSize:5,lineSize:2.5,scene:{space:'slide',role:'evidence'}}));
      const rh=b.h/Math.ceil(s.items.length/2);
      s.items.forEach((it,i)=>{
        const x=rx+(i%2)*(rw/2+.08),y=b.y+Math.floor(i/2)*rh,w=rw/2-.18;
        text(slide,it.label||it.title,x,y,w,.4,{fontSize:12,color:C.muted,scene:{space:'slide'}});
        text(slide,it.value,x,y+(s.items.length>4?.4:.55),w,.62,{fontSize:s.items.length>4?24:27,bold:true,color:it.highlight?C.accent:C.text,scene:{space:'slide'}});
        text(slide,String(it.delta||it.note||'').replace(/ · /g,'\n'),x,y+(s.items.length>4?1.14:1.45),w,s.items.length>4?.4:.62,{fontSize:s.items.length>4?10:11,color:C.muted,valign:'top',scene:{space:'slide'}});
      });finish(slide,s);return;
    }
    if(layout && s.items.length<=4 && s.items.filter(x=>x.highlight===true).length===1)
      return layout.focus(slide,s,b);
    const six=s.items.length===6,cols=columns(six?3:s.items.length,.32,left,width);
    s.items.forEach((it,i)=>{
      const {x,w}=cols[six?i%3:i]; const emphasis=it.highlight===true;
      if(six) {
        const y=1.95+Math.floor(i/3)*2.22;
        text(slide,it.label||it.title,x+.08,y,w-.16,.38,{fontSize:15,color:C.muted});
        text(slide,it.value,x+.08,y+.53,w-.16,.72,{fontFace:F.latin,fontSize:32,bold:true,color:emphasis?C.accent:C.text});
        line(slide,x+.08,y+1.4,w-.16,emphasis?C.accent:C.line,emphasis?2:1);
        text(slide,String(it.note||it.delta||'').replace(/ · /g,'\n'),x+.08,y+1.57,w-.16,.43,{fontSize:13,color:C.muted});return;
      }
      if(style.style.metric_style==='panel') slide.addShape(pptx.ShapeType.rect,{x,y:2.12,w,h:3.0,line:{color:C.panel},fill:{color:C.panel}});
      text(slide,it.label||it.title,x+.08,2.24,w-.16,.5,{fontSize:16,color:C.muted});
      text(slide,it.value,x+.08,3.06,w-.16,.88,{fontFace:F.latin,fontSize:s.items.length>4?30:38,bold:true,color:emphasis?C.accent:C.text});
      line(slide,x+.08,4.24,w-.16,emphasis?C.accent:C.line,emphasis?2:1);
      text(slide,String(it.note||it.delta||'').replace(/ · /g,'\n'),x+.08,4.52,w-.16,.68,{fontSize:14,color:emphasis?C.accent:C.muted,valign:'top'});
    }); finish(slide,s);
  }

  function comparison(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const cols=columns(s.columns.length,.55,left,width);
    s.columns.forEach((c,i)=>{
      const {x,w}=cols[i]; const highlight=c.highlight===true;
      line(slide,x,1.99,w,highlight?C.accent:C.line,highlight?3:1);
      text(slide,c.heading,x,2.21,w,.65,{fontSize:F.bodySize+3,bold:true,color:highlight?C.accent:C.text});
      const rh=Math.min(.72,3.4/Math.max(c.points.length,1));
      c.points.forEach((p,j)=>{
        text(slide,String(j+1).padStart(2,'0'),x,3.06+j*rh,.32,.4,{fontSize:10,color:C.muted});
        text(slide,typeof p==='string'?p:(p.text||p.title),x+.44,3.01+j*rh,w-.44,rh-.1,{fontSize:F.bodySize-1,valign:'top'});
      });
      if(c.value) text(slide,c.value,x,6.0,w,.48,{fontSize:22,bold:true,color:C.accent});
    }); finish(slide,s);
  }

  function process(s) {
    const slide=pptx.addSlide(); const b=base(slide,s);
    if(layout && s.items.length>=2) {
      const n=s.items.length,step=b.w/n,cy=b.y+b.h*.34;
      const active=s.items.filter(it=>it.highlight===true).length;
      s.items.forEach((it,i)=>{
        const cx=b.x+step*(i+.5),x=cx-step/2+.09,w=step-.18;
        const highlight=it.highlight===true, color=highlight||!active?C.accent:C.muted;
        if(i<n-1)slide.addShape(pptx.ShapeType.line,{
          x:cx+.34,y:cy,w:step-.68,h:0,line:{color:C.muted,width:1.6,endArrowType:'triangle'},
          scene:{space:'slide',role:'rule'}});
        slide.addShape(pptx.ShapeType.ellipse,{x:cx-.27,y:cy-.27,w:.54,h:.54,
          fill:{color:highlight?C.accent:C.accentSoft},line:{transparency:100},scene:{space:'slide',role:'decoration'}});
        layout.put(slide,String(i+1),cx-.23,cy-.21,.46,.42,17,true,
          highlight?style.background:C.accent,{align:'center'});
        const title=itemTitle(it),note=itemNote(it);
        if(!title.trim())throw Error('Each step needs a short action title');
        layout.put(slide,title,x,cy+.45,w,.78,17,true,color,{align:'center',valign:'top'});
        layout.put(slide,note,x,cy+1.28,w,b.y+b.h-cy-1.28,14,false,C.text,{align:'center',valign:'top'});
      });
      return finish(slide,s);
    }
    const cols=columns(s.items.length,.32,left,width);
    line(slide,left,2.56,width,C.line,1.5);
    s.items.forEach((it,i)=>{
      const {x,w}=cols[i];
      text(slide,String(i+1).padStart(2,'0'),x,2.04,.6,.4,{fontSize:18,bold:true,color:C.accent});
      text(slide,itemTitle(it),x,2.98,w,1.0,{fontSize:F.bodySize+1,bold:true,valign:'top'});
      if(itemNote(it)) text(slide,itemNote(it),x,4.25,w,1.3,{fontSize:F.bodySize-2,color:C.muted,valign:'top'});
    }); finish(slide,s);
  }

  function funnel(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const values=s.items.map(it=>Number(String(it.value).replaceAll(',','').replace(/%$/, '')));
    const max=Math.max(...values); const rh=Math.min(.86,4.55/s.items.length);
    s.items.forEach((it,i)=>{
      const y=1.98+i*rh, bw=7.6*values[i]/max;
      text(slide,itemTitle(it),left,y,2.25,.42,{fontSize:15,bold:true});
      slide.addShape(pptx.ShapeType.rect,{x:left+2.55,y:y+.05,w:Math.max(.025,bw),h:.31,line:{color:i===0?C.accent:C.line},fill:{color:i===0?C.accent:C.line}});
      text(slide,it.value,left+10.5,y,width-10.5,.42,{fontSize:16,bold:true,align:'right',fontFace:F.latin});
      if(i>0) text(slide,`${(values[i]/values[i-1]*100).toFixed(1)}%`+(spec.lang?.startsWith('en')?' retained':' 留存'),left+2.55,y+.40,4,.26,{fontSize:10,color:C.muted});
    }); finish(slide,s);
  }

  function timeline(s) {
    const slide=pptx.addSlide(); base(slide,s); const items=(s.items||[]); const model=buildTimeline(items);
    const axisX=TIMELINE_AXIS.x,axisW=TIMELINE_AXIS.w,axisY=3.62;
    slide.addShape(pptx.ShapeType.line,{x:axisX,y:axisY,w:axisW,h:0,line:{color:C.line,width:2},
      scene:{role:'connector',semantic_role:'timeline_axis',timeline_mode:model.mode,
        label_lanes:model.label_lanes??null}});
    if(model.mode==='date') {
      const xFor=ratio=>axisX+ratio*axisW;
      const labelX=x=>Math.max(left,Math.min(left+width-1.64,x-.82));
      const en=String(spec.lang||'').startsWith('en');
      for(const node of model.nodes) {
        const x=xFor(node.start_ratio),endX=xFor(node.end_ratio),lane=node.label_lane||0;
        const dateY=lane?3.93:2.30,titleY=lane?4.31:2.62,noteY=lane?4.88:3.06;
        if(node.end>node.start) {
          slide.addShape(pptx.ShapeType.rect,{x,y:axisY-.07,w:endX-x,h:.14,
            line:{color:C.accent,width:.8},fill:{color:C.accentSoft},
            scene:{role:'decoration',semantic_role:'timeline_duration',node_id:node.id,label_lane:lane,
              start_date:node.date,end_date:node.end_date,start_ratio:node.start_ratio,end_ratio:node.end_ratio,
              duration_days:node.duration_days}});
          text(slide,en?`${node.duration_days} days`:`${node.duration_days} 天`,x,axisY+.11,Math.max(.9,endX-x),.18,
            {fontSize:10,color:C.muted,align:'center',fontFace:en?F.latin:F.cjk,fit:'shrink',
              scene:{role:'evidence',semantic_role:'timeline_duration_label',node_id:node.id}});
        }
        slide.addShape(pptx.ShapeType.ellipse,{x:x-.11,y:axisY-.11,w:.22,h:.22,
          line:{color:C.accent,width:1},fill:{color:C.accent},
          scene:{role:'decoration',semantic_role:'timeline_marker',node_id:node.id,date:node.date,
            date_ratio:node.start_ratio,label_lane:lane}});
        if(lane) slide.addShape(pptx.ShapeType.line,{x,y:axisY+.11,w:0,h:dateY-(axisY+.11),
          line:{color:C.accent,width:.8,dash:'dash'},
          scene:{role:'connector',semantic_role:'timeline_leader',node_id:node.id,date:node.date,label_lane:lane}});
        text(slide,node.date,labelX(x),dateY,1.64,.3,
          {fontFace:F.latin,fontSize:12,bold:true,color:C.accent,align:'center',fit:'shrink',
            scene:{role:'evidence',semantic_role:'timeline_date',node_id:node.id,date:node.date,
              date_ratio:node.start_ratio,label_lane:lane}});
        text(slide,itemTitle(node),labelX(x),titleY,1.64,.42,
          {fontSize:14,bold:true,align:'center',valign:'top',fit:'shrink',
            scene:{role:'evidence',semantic_role:'timeline_title',node_id:node.id,date:node.date,
              date_ratio:node.start_ratio,label_lane:lane}});
        const note=[itemNote(node),[node.owner,node.status].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
        if(note) text(slide,note,labelX(x),noteY,1.64,.44,
          {fontSize:10.5,color:C.muted,align:'center',valign:'top',fit:'shrink',
            scene:{role:'evidence',semantic_role:'timeline_note',node_id:node.id,label_lane:lane}});
      }
      finish(slide,s);return;
    }
    const n=Math.max(1,items.length);
    items.forEach((it,i)=>{ const x=axisX+(n===1?5.45:i*(axisW/(n-1)));
      slide.addShape(pptx.ShapeType.ellipse,{x:x-.11,y:axisY-.11,w:.22,h:.22,line:{color:C.accent,width:1},fill:{color:C.accent},
        scene:{role:'decoration',semantic_role:'timeline_marker',node_id:`milestone-${i+1}`,space:'slide'}});
      slide.addText(it.time||it.period||'',{x:x-.72,y:2.40,w:1.44,h:.3,fontFace:F.latin,fontSize:13,bold:true,color:C.accent,align:'center',margin:0,fit:'shrink'});
      slide.addText(itemTitle(it),{x:x-.82,y:2.86,w:1.64,h:.52,fontFace:F.cjk,fontSize:14,bold:true,color:C.text,align:'center',margin:0,fit:'shrink'});
      if(itemNote(it)) slide.addText(itemNote(it),{x:x-.82,y:3.91,w:1.64,h:.7,fontFace:F.cjk,fontSize:12,color:C.muted,align:'center',margin:0,fit:'shrink'});
    }); finish(slide,s);
  }

  function roadmapDag(slide,s,b,dag) {
    const stageCount=dag.stages,rows=Math.max(...dag.nodes.map(node=>node.lane))+1;
    const headerH=.30,rowGap=.18,colGap=1.0;
    const rowH=Math.min(1.45,(b.h-headerH-rowGap*(rows-1))/rows);
    const laneLabels=Array.isArray(s.lane_labels)?s.lane_labels:[];
    const laneW=laneLabels.length?1.18:0;
    const contentX=b.x+laneW,contentW=b.w-laneW;
    const colW=(contentW-colGap*(stageCount-1))/stageCount;
    const stageLabels=s.stage_labels||s.stages||[];
    if(laneLabels.length) {
      slide.addShape(pptx.ShapeType.line,{x:contentX-.10,y:b.y+headerH,w:0,h:rows*rowH+(rows-1)*rowGap,
        line:{color:C.line,width:.6},scene:{role:'decoration',semantic_role:'swimlane_divider',space:'slide'}});
      for(let lane=0;lane<rows;lane++) {
        const laneY=b.y+headerH+lane*(rowH+rowGap);
        text(slide,laneLabels[lane]||'',b.x,laneY,laneW-.20,rowH,
          {fontSize:12,bold:true,color:C.muted,valign:'mid',fit:'shrink',
            scene:{role:'decoration',semantic_role:'swimlane_label',lane,space:'slide'}});
      }
    }
    for(let stage=0;stage<stageCount;stage++) {
      text(slide,String(stageLabels[stage]||`第${stage+1}阶段`),contentX+stage*(colW+colGap),b.y,colW,headerH,
        {fontSize:11,bold:true,color:C.accent,scene:{role:'decoration',semantic_role:'stage_header',space:'slide'}});
    }
    const boxFor=node=>({x:contentX+node.stage*(colW+colGap),y:b.y+headerH+node.lane*(rowH+rowGap),w:colW,h:rowH});
    const boxes=new Map(dag.nodes.map(node=>[node.id,boxFor(node)]));
    for(const node of dag.nodes) {
      const box=boxes.get(node.id);
      slide.addShape(pptx.ShapeType.roundRect,{x:box.x,y:box.y,w:box.w,h:box.h,rectRadius:.05,
        line:{color:C.line,width:.8},fill:{color:C.panel},
        scene:{role:'decoration',semantic_role:'task_node',task_id:node.id,node_kind:node.kind||'task',
          owner:node.owner,date:node.date,status:node.status,lane:node.lane,stage:node.stage,space:'slide'}});
      slide.addShape(pptx.ShapeType.rect,{x:box.x,y:box.y,w:.06,h:box.h,line:{color:C.accent},fill:{color:C.accent},
        scene:{role:'decoration',semantic_role:'task_accent',space:'slide'}});
      text(slide,node.title.startsWith(node.id)?node.title:`${node.id} ${node.title}`,box.x+.18,box.y+.09,box.w-.3,box.h-.45,
        {fontSize:13,bold:true,valign:'top',fit:'shrink',scene:{id:`task-${node.id}-title`,role:'evidence',task_id:node.id,space:'slide'}});
      const meta=[node.owner,node.date,node.status].filter(Boolean).join(' · ');
      if(meta)text(slide,meta,box.x+.18,box.y+box.h-.34,box.w-.3,.26,
        {fontSize:10,color:C.muted,fit:'shrink',scene:{id:`task-${node.id}-meta`,role:'evidence',task_id:node.id,space:'slide'}});
    }
    const connector=(edge,x,y,w,h,last)=>{
      slide.addShape(pptx.ShapeType.line,{x,y,w,h,line:{color:C.accent,width:1.5,endArrowType:last?'triangle':null},
        scene:{role:'connector',semantic_role:'dependency',from:edge.from,to:edge.to,space:'slide'}});
    };
    for(const edge of dag.edges) {
      const from=boxes.get(edge.from),to=boxes.get(edge.to);
      if(from.y===to.y) {
        if(to.x>from.x) {
          if(to.x===from.x+from.w+colGap) connector(edge,from.x+from.w,from.y+from.h/2,to.x-from.x-from.w,0,true);
          else {
            const below=from.y+from.h+rowGap/2,above=from.y-rowGap/2;
            const down=below<=b.y+b.h-.02,yGap=down?below:above,xApproach=to.x-colGap/2;
            connector(edge,from.x+from.w/2,down?from.y+from.h:from.y,0,Math.abs(yGap-(down?from.y+from.h:from.y)),false);
            connector(edge,Math.min(from.x+from.w/2,xApproach),yGap,Math.abs(xApproach-(from.x+from.w/2)),0,false);
            connector(edge,xApproach,Math.min(yGap,to.y+to.h/2),0,Math.abs(yGap-(to.y+to.h/2)),false);
            connector(edge,xApproach,to.y+to.h/2,to.x-xApproach,0,true);
          }
        }
        continue;
      }
      const down=to.y>from.y;
      const yStart=down?from.y+from.h:from.y,yGap=down?from.y+from.h+rowGap/2:from.y-rowGap/2;
      const siblings=dag.edges.filter(other=>other.from===edge.from&&boxes.get(other.to).y!==from.y);
      const xMid=from.x+from.w*((siblings.indexOf(edge)+1)/(siblings.length+1)),xApproach=to.x-colGap/2;
      connector(edge,xMid,Math.min(yStart,yGap),0,Math.abs(yGap-yStart),false);
      connector(edge,Math.min(xMid,xApproach),yGap,Math.abs(xApproach-xMid),0,false);
      connector(edge,xApproach,Math.min(yGap,to.y+to.h/2),0,Math.abs(yGap-(to.y+to.h/2)),false);
      connector(edge,xApproach,to.y+to.h/2,to.x-xApproach,0,true);
    }
    for(const edge of dag.edges) {
      if(!edge.label) continue;
      const from=boxes.get(edge.from),to=boxes.get(edge.to);
      const forward=from.y===to.y&&to.x>from.x&&to.x===from.x+from.w+colGap;
      const x=forward?(from.x+from.w+to.x)/2-.45:to.x-.98;
      const y=from.y===to.y?from.y+from.h/2-.34:to.y+to.h/2-.30;
      text(slide,edge.label,x,y,forward?.9:.88,.22,
        {fontSize:9,bold:true,color:C.accent,align:forward?'center':'right',valign:'mid',fit:'shrink',
          scene:{role:'evidence',semantic_role:'decision_edge',from:edge.from,to:edge.to,space:'slide'}});
    }
  }

  function roadmap(s) {
    const slide=pptx.addSlide(); const b=base(slide,s);
    if(s.tasks!=null||s.dependencies!=null) {
      roadmapDag(slide,s,b,buildRoadmapDag(s.tasks,s.dependencies));finish(slide,s);return;
    }
    const lanes=s.lanes||s.items, h=Math.min(1.13,4.6/lanes.length-.1);
    lanes.forEach((lane,i)=>{
      const y=1.98+i*(h+.10);
      text(slide,lane.title||lane.label,left,y,2.0,h,{fontSize:16,bold:true});
      const phases=lane.phases||lane.items, cols=columns(phases.length,.18,left+2.2,width-2.2);
      phases.forEach((p,j)=>{
        const {x,w}=cols[j];
        line(slide,x,y+.12,w,C.accent,2);
        text(slide,itemTitle(p),x,y+.3,w,h-.36,{fontSize:16,bold:true});
      });
    }); finish(slide,s);
  }

  function matrix(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const x=left+.55,y=2.02,w=s.insight?8.7:width-.8,h=4.12;
    slide.addShape(pptx.ShapeType.rect,{x,y,w,h,line:{color:C.line,width:.6},fill:{color:style.background}});
    slide.addShape(pptx.ShapeType.line,{x:x+w/2,y,w:0,h,line:{color:C.line,width:.7,dash:'dash'}});
    line(slide,x,y+h/2,w,C.line,.7);
    text(slide,(s.xLabel||'')+' →',x,6.32,w,.32,{fontSize:12,color:C.muted,align:'center'});
    text(slide,(s.yLabel||'')+' ↑',left,1.68,width,.28,{fontSize:12,color:C.muted});
    (s.quadrants||[]).forEach((q,i)=>text(slide,q,x+(i%2)*w/2+.12,y+Math.floor(i/2)*h/2+.08,w/2-.24,.27,{fontSize:10,color:C.muted}));
    s.items.forEach(it=>{
      const cx=x+.18+it.x*(w-.36),cy=y+.18+(1-it.y)*(h-.36);
      slide.addShape(pptx.ShapeType.ellipse,{x:cx-.065,y:cy-.065,w:.13,h:.13,line:{color:C.accent},fill:{color:C.accent}});
      const labelW=1.75,goLeft=cx+labelW+.16>x+w;
      text(slide,itemTitle(it),goLeft?cx-labelW-.14:cx+.14,cy-.18,labelW,.37,{fontSize:14,bold:true,align:goLeft?'right':'left'});
    });
    if(s.insight)text(slide,s.insight,x+w+.3,2.55,width-w-.85,2.7,{fontSize:16,bold:true,valign:'top'});
    finish(slide,s);
  }

  function hierarchy(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const items=s.items||s.branches, cols=columns(items.length,.42,left,width);
    text(slide,s.root||s.center||s.statement,left,1.93,width,.70,{fontSize:F.bodySize+5,bold:true,align:'center'});
    const centers=cols.map(c=>c.x+c.w/2);
    slide.addShape(pptx.ShapeType.line,{x:W/2,y:2.75,w:0,h:.3,line:{color:C.line,width:1}});
    line(slide,centers[0],3.05,centers.at(-1)-centers[0],C.line,1);
    items.forEach((it,i)=>{
      const {x,w}=cols[i];
      slide.addShape(pptx.ShapeType.line,{x:x+w/2,y:3.05,w:0,h:.27,line:{color:C.line,width:1}});
      text(slide,itemTitle(it),x,3.54,w,.65,{fontSize:F.bodySize+1,bold:true,align:'center',color:C.accent});
      (it.children||[]).forEach((k,j)=>text(slide,itemTitle(k),x+.1,4.5+j*.57,w-.2,.45,{fontSize:F.bodySize-2,align:'center',color:C.muted}));
    }); finish(slide,s);
  }

  function action(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const rh=Math.min(1.3,4.55/s.items.length);
    s.items.forEach((it,i)=>{
      const y=1.99+i*rh;
      text(slide,String(i+1).padStart(2,'0'),left,y,.5,.4,{fontSize:12,bold:true,color:C.accent});
      text(slide,itemTitle(it),left+.7,y,5.6,.56,{fontSize:F.bodySize,bold:true});
      if(itemNote(it)) text(slide,itemNote(it),left+.7,y+.60,5.6,Math.max(.12,rh-.78),{fontSize:13,color:C.muted});
      text(slide,[it.owner,it.time||it.period].filter(Boolean).join(' · '),left+6.55,y,3.3,.56,{fontSize:13,color:C.muted});
      if(it.status) text(slide,it.status,left+10.0,y,width-10,.56,{fontSize:14,bold:true,color:C.accent,align:'right'});
      line(slide,left+.7,y+rh-.12,width-.7,C.line,.6);
    }); finish(slide,s);
  }

  function evidence(s) {
    const slide=pptx.addSlide(); base(slide,s);
    slide.addShape(pptx.ShapeType.rect,{x:left,y:1.94,w:width*.47,h:4.35,line:{color:C.panel},fill:{color:C.panel}});
    const quote=balancedWrap(s.quote||s.evidenceText||s.body,F.cjk,F.bodySize+6,width*.47-.64).join('\n');
    text(slide,quote,left+.32,2.33,width*.47-.64,2.65,{fontSize:F.bodySize+6,bold:true,valign:'top'});
    if(s.attribution) text(slide,s.attribution,left+.32,5.4,width*.47-.64,.57,{fontSize:12,color:C.muted});
    const x=left+width*.53;
    line(slide,x,2.30,.55,C.accent,3);
    const insight=balancedWrap(s.insight||s.interpretation||s.takeaway,F.cjk,F.bodySize+4,width*.47).join('\n');
    text(slide,insight,x,2.72,width*.47,2.2,{fontSize:F.bodySize+4,bold:true,valign:'top'});
    if(s.note) text(slide,s.note,x,5.3,width*.47,.8,{fontSize:14,color:C.muted});
    finish(slide,{...s,takeaway:null});
  }

  function architecture(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const layers=s.layers||[{title:'',items:s.items||s.nodes}];
    const h=Math.min(1.2,(4.55-.12*(layers.length-1))/layers.length);
    layers.forEach((layer,i)=>{
      const y=1.9+i*(h+.12), labelW=2.0;
      text(slide,layer.title||'',left,y,labelW-.15,h,{fontSize:15,bold:true,color:C.muted});
      const cols=columns(layer.items.length,.12,left+labelW,width-labelW);
      cols.forEach(({x,w},j)=>{
        slide.addShape(pptx.ShapeType.rect,{x,y,w,h,line:{color:C.line,width:.6},fill:{color:layer.highlight?C.accentSoft:C.panel}});
        text(slide,itemTitle(layer.items[j]),x+.12,y+.10,w-.24,h-.20,{fontSize:16,bold:true,align:'center'});
      });
    }); finish(slide,s);
  }

  function portfolio(s) {
    const slide=pptx.addSlide(); base(slide,s);
    const cols=columns(2,.65,left,width), rows=Math.ceil(s.items.length/2),rh=Math.min(2.0,4.6/rows);
    s.items.forEach((it,i)=>{
      const {x,w}=cols[i%2],y=1.98+Math.floor(i/2)*rh;
      line(slide,x,y,w,it.highlight?C.accent:C.line,it.highlight?3:1);
      text(slide,itemTitle(it),x,y+.23,w,.52,{fontSize:F.bodySize+2,bold:true});
      text(slide,[it.value,it.status].filter(Boolean).join(' · '),x,y+.86,w,.34,{fontSize:14,bold:true,color:C.accent});
      if(itemNote(it))text(slide,itemNote(it),x,y+1.32,w,rh-1.4,{fontSize:14,color:C.muted,valign:'top'});
    }); finish(slide,s);
  }

  function pyramid(s) {
    const slide=pptx.addSlide(); base(slide,s); const levels=(s.levels||s.items||[]); const n=Math.max(levels.length,1);
    levels.forEach((it,i)=>{const width=4.2+i*1.35, x=(W-width)/2, y=1.80+i*.88; slide.addShape(pptx.ShapeType.trapezoid,{x,y,w:width,h:.68,line:{color:i===0?C.accent:C.line},fill:{color:i===0?C.accentSoft:C.panel}}); slide.addText(itemTitle(it),{x:x+.25,y:y+.19,w:width-.5,h:.28,fontFace:F.cjk,fontSize:14,bold:true,color:C.text,align:'center',margin:0,fit:'shrink'});}); finish(slide,s);
  }

  return { cover, section, statement, summary, kpi, comparison, process, funnel, timeline, roadmap, matrix, hierarchy, action, evidence, architecture, portfolio, pyramid, ...require('./data').createDataRenderers(pptx, style, spec) };
}
module.exports={createSlideRenderers};
