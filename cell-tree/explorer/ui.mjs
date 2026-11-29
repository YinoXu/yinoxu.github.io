// Shared view controls. Coordinates and membership always come from the source data.
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = n => Number(n).toLocaleString('en-US');
export const normalizeBox = (a,b) => [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
export const contains = (b,x,y) => x>=b[0] && x<=b[2] && y>=b[1] && y<=b[3];
export function summarize(counts, taxonomy) {
  const total=Array.from(counts.values()).reduce((a,b)=>a+b,0);
  return {total,rows:[...counts].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([key,count])=>({key,count,percent:total?count/total*100:0,label:taxonomy.labels[key]||key,color:taxonomy.colors[key]||'#92959e'}))};
}
export function composition(result,selected,description){
  $('scope').textContent=selected?'Selected region':'Visible field';
  $('total').textContent=fmt(result.total);
  $('clear-region').hidden=!selected;
  $('composition-bar').innerHTML=result.rows.map(r=>`<i style="width:${r.percent}%;background:${r.color}" title="${esc(r.label)} · ${r.percent.toFixed(1)}%"></i>`).join('');
  $('legend').innerHTML=result.rows.length?result.rows.map(r=>`<div class="legend-row"><i class="swatch" style="background:${r.color}"></i><span class="type-name">${esc(r.label)}</span><span class="count">${fmt(r.count)}</span><span class="percent">${r.percent<.1?'&lt;0.1':r.percent.toFixed(1)}%</span><i class="row-track" style="--share:${r.percent}%;--color:${r.color}"></i></div>`).join(''):'<p class="empty">No cell centers in this region.</p>';
  $('scope-note').textContent=description;
}
export function drawBox(ctx,box,project){
  if(!box)return;
  const a=project(box[0],box[1]),b=project(box[2],box[3]),w=b[0]-a[0],h=b[1]-a[1];
  ctx.save();ctx.fillStyle='#62418b12';ctx.fillRect(...a,w,h);ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.strokeRect(...a,w,h);ctx.lineWidth=1.5;ctx.strokeStyle='#5b397e';ctx.setLineDash([6,3]);ctx.strokeRect(...a,w,h);ctx.setLineDash([]);
  for(const [x,y] of [a,b,[a[0],b[1]],[b[0],a[1]]]){ctx.fillStyle='#fff';ctx.fillRect(x-3,y-3,6,6);ctx.strokeRect(x-3,y-3,6,6);}ctx.restore();
}
export async function icons(){
  const r=await fetch(new URL('./icons.json',import.meta.url));if(!r.ok)return;
  const paths=await r.json();document.querySelectorAll('[data-icon]').forEach(e=>{if(paths[e.dataset.icon])e.innerHTML=`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[e.dataset.icon]}</svg>`;});
}
// One gesture model for both atlases: pan, rectangle, two-finger pinch, click.
export function gestures(canvas,api){
  const pointers=new Map();let last=null,start=null,moved=false,boxing=false,priorBox=null,anchorWorld=null;
  const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const gesture=()=>{const p=[...pointers.values()];return p.length>1?{x:(p[0][0]+p[1][0])/2,y:(p[0][1]+p[1][1])/2,d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])}:{x:p[0][0],y:p[0][1],d:0};};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!api.ready())return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,local(e));last=gesture();
    if(pointers.size===1){start=local(e);moved=false;boxing=(api.mode()==='box'||e.shiftKey)&&!e.altKey;priorBox=api.getBox();anchorWorld=api.world(...start);}
    else {moved=true;if(boxing){api.setBox(priorBox,false);boxing=false;}}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const p=local(e);pointers.set(e.pointerId,p);const g=gesture();
    if(Math.hypot(p[0]-start[0],p[1]-start[1])>4||pointers.size>1)moved=true;
    if(boxing){if(moved)api.setBox(normalizeBox(anchorWorld,api.world(...p)),false);}
    else {api.pan(g.x-last.x,g.y-last.y);if(g.d&&last.d)api.zoom(g.d/last.d,g.x,g.y);}
    last=g;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointers.has(e.pointerId))return;
    if(boxing&&moved)api.setBox(normalizeBox(anchorWorld,api.world(...local(e))),true);
    else if(!moved&&pointers.size===1)api.pick(...local(e));
    pointers.delete(e.pointerId);last=pointers.size?gesture():null;boxing=false;
  });
  for(const name of ['pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
    if(!pointers.has(e.pointerId))return;
    if(boxing)api.setBox(priorBox,true);
    pointers.delete(e.pointerId);last=pointers.size?gesture():null;boxing=false;
  });
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(api.ready())api.zoom(Math.exp(-e.deltaY*(e.ctrlKey?.009:.002)),...local(e));},{passive:false});
  canvas.addEventListener('dblclick',e=>{if(api.mode()==='pan')api.zoom(2,...local(e));});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Escape'){api.setBox(null,true);return;}
    if(e.key==='Home'){e.preventDefault();api.fit();return;}
    if(e.key==='Enter'){e.preventDefault();api.pick(canvas.clientWidth/2,canvas.clientHeight/2);return;}
    if(['+','=','-'].includes(e.key)){e.preventDefault();api.zoom(e.key==='-'?1/1.5:1.5,canvas.clientWidth/2,canvas.clientHeight/2);}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();api.pan(e.key==='ArrowLeft'?80:e.key==='ArrowRight'?-80:0,e.key==='ArrowUp'?80:e.key==='ArrowDown'?-80:0);}
  });
}
export function wireTools(api){
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{
    api.setMode(b.dataset.tool);document.querySelectorAll('[data-tool]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    document.querySelectorAll('.pane').forEach(p=>p.dataset.tool=b.dataset.tool);
    $('gesture-hint').textContent=b.dataset.tool==='box'?'Drag a rectangle to count cells.':'Drag to move · scroll to zoom · Shift-drag to select';
  });
  $('clear-region').onclick=()=>api.clear();$('fit').onclick=()=>api.fit();
  $('zoom-in').onclick=()=>api.zoom(1.5);$('zoom-out').onclick=()=>api.zoom(1/1.5);
  $('split').onclick=()=>{const on=$('split').getAttribute('aria-pressed')!=='true';$('split').setAttribute('aria-pressed',String(on));$('panes').classList.toggle('single',!on);api.resize();};
  $('resolution').onchange=()=>api.resolution($('resolution').value);
  $('display').onchange=()=>api.display($('display').value);
  icons().catch(()=>{});
}
