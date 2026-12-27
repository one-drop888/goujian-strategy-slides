const {measure,balancedWrap}=require('../../planner/title');
const structured=['stages','loop','layers'];
function checkCompound(s){
  const panels=s.panels||[];
  if(!s.compound){
    if(panels.some(p=>structured.includes(p.kind)||p.kind==='metric'))throw Error('Specify compound.primary');
    return;
  }
  if(s.composition!=='multimodal-split'||panels.length<2||!panels.some(p=>p.id===s.compound.primary))
    throw Error('Compound requires split panels and a primary panel ID');
  const ids=new Set(['claim','subtitle','source','takeaway']);
  for(const p of panels){
    if(!/^[a-zA-Z][\w-]*$/.test(p.id)||/^s\d+-n\d+$/.test(p.id))throw Error('Invalid panel ID');
    const suffixes=p.kind==='image'?['-caption']:p.kind==='chart'?['-unit']:[];
    if(p.kind==='chart'&&(!Array.isArray(p.series)||p.series.some(t=>
      !Array.isArray(t.labels||p.labels)||!Array.isArray(t.values)||(t.labels||p.labels).some(l=>typeof l!=='string'||!l.trim()))))
      throw Error('Compound charts require label and value arrays');
    if(p.kind==='table'&&(!Array.isArray(p.headers)||!Array.isArray(p.rows)||
      [p.headers,...p.rows].some(row=>!Array.isArray(row)||row.some(v=>!['string','number'].includes(typeof v)))))
      throw Error('Compound tables require explicit cells');
    if(structured.includes(p.kind)){
      if(!p.basis?.trim()||!Array.isArray(p.steps)||p.steps.length<2||p.steps.length>5||
         p.steps.some(t=>typeof t!=='string'||!t.trim()))throw Error('Provide basis and 2–5 ordered labels');
      if(p.kind==='loop'&&!p.feedback?.trim())throw Error('Specify feedback to first step');
      suffixes.push(...p.steps.map((_,i)=>'-'+i),'-feedback');
    }
    if(p.kind==='metric'&&(!p.value?.trim()||!p.label?.trim()))throw Error('Specify metric value and label');
    if(p.kind==='metric')suffixes.push('-label');
    for(const suffix of ['',...suffixes]){
      if(ids.has(p.id+suffix))throw Error('Reserved or duplicate scene ID');
      ids.add(p.id+suffix);
    }
  }
}
function layoutCompound(s,b,F,gap){
  const {primary,axis='columns',share=.58}=s.compound;
  const main=s.panels.find(p=>p.id===primary),side=s.panels.filter(p=>p!==main);
  const split=(box,horizontal,weights)=>{
    const d=horizontal?'w':'h',pos=horizontal?'x':'y';
    const unit=(box[d]-gap*(weights.length-1))/weights.reduce((a,v)=>a+v);
    let start=box[pos];
    return weights.map(v=>{
      const result={...box,[pos]:start,[d]:unit*v};
      start+=unit*v+gap;
      return result;
    });
  };
  function fit(p,r){
    const {w,h}=r;
    const fits=(v,size,width)=>measure(String(v),F.cjk,size).width<=width;
    if(w<1.5||h<.65)return false;
    switch(p.kind){
      case 'table':return h/(p.rows.length+1)>=.43&&[p.headers,...p.rows].every(row=>
        row.every(v=>v!=null&&fits(v,Math.max(12,F.tableSize-1),w/row.length-.18)));
      case 'chart':return h>=2.6&&w>=4&&p.series.length<=3&&p.series.every(t=>{
        const labels=t.labels||p.labels;
        return labels.length<=8&&labels.every(l=>fits(l,12,(w-.65)/labels.length));
      });
      case 'metric':return h>=1.05&&fits(p.value,32,w)&&fits(p.label,15,w);
      case 'text':return balancedWrap(p.text,F.cjk,F.bodySize+2,w).length*(F.bodySize+2)*1.55/72<=h-.2;
      case 'image':return h>=1.6;
      case 'layers':return h>=p.steps.length*.55&&p.steps.every(t=>fits(t,15,w-.4));
      default:return h>=(p.kind==='loop' ? 1.45 : .75)&&(!p.feedback||fits(p.feedback,14,w-.5))&&
        p.steps.every(t=>fits(t,15,w/p.steps.length-.42));
    }
  }
  for(const columns of [axis==='columns',axis!=='columns']){
    for(const weight of new Set([share,.5,.65,.42])){
      const [first,rest]=split(b,columns,[weight,1-weight]);
      const others=split(rest,!columns,side.map(p=>['table','chart'].includes(p.kind)?2:1));
      const boxes=s.panels.map(p=>p===main?first:others[side.indexOf(p)]);
      if(s.panels.every((p,i)=>fit(p,boxes[i])))return boxes;
    }
  }
  throw Error('Compound capacity exceeded. Shorten labels, move detail to a separate page or split the evidence.');
}
function diagram(slide,p,b,{C,F,text},pptx){
  const {x,y,w,h}=b;
  const label=(id,t,r,size,color=C.text)=>text(slide,t,r.x,r.y,r.w,r.h,{
    align:'center',fontSize:size,bold:true,color,scene:{space:'slide',id}});
  if(p.kind==='metric'){
    label(p.id,p.value,{x,y:y+h/2-.51,w,h:.62},32,C.accent);
    label(p.id+'-label',p.label,{x,y:y+h/2+.12,w,h:.38},15);
    return;
  }
  const layers=p.kind==='layers',loop=p.kind==='loop',n=p.steps.length;
  const step=layers?h/n:w/n;
  p.steps.forEach((t,i)=>{
    const box=layers?{x,y:y+i*step,w,h:step-.08}:
      {x:x+i*step,y:y+(h-(loop ? .6 : 0)-.65)/2,w:step-.05,h:.65};
    slide.addText(t,{...box,shape:layers?pptx.ShapeType.rect:pptx.ShapeType.chevron,
      margin:0,align:'center',valign:'mid',fontFace:F.cjk,fontSize:15,bold:true,
      fill:{color:C.accentSoft},color:C.text,scene:{space:'slide',id:i?p.id+'-'+i:p.id}});
  });
  if(loop){
    const top=y+h/2+.11;
    slide.addShape(pptx.ShapeType.leftArrow,{x,y:top,w,h:.52,fill:{color:C.accentSoft},
      line:{transparency:100},scene:{space:'slide',role:'decoration'}});
    label(p.id+'-feedback',p.feedback,{x:x+.25,y:top,w:w-.5,h:.52},14);
  }
}
module.exports={layoutCompound,diagram,checkCompound};
