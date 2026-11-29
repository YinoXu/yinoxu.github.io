import {$,esc,fmt,contains,summarize,composition,drawBox,gestures,wireTools} from '../explorer/ui.mjs?v=less1';
const A=window.ATLAS,regions=A.regions,cache=new Map(),pending=new Map();
let taxonomy,current=null,data=null,img=null,epoch=0,center=[0,0],span=600,box=null,draft=null,mode='pan',resolution='fine',display='points',leaf=[],paths=[],selected=-1,frame=0,timer,statistics=null;
window.atlasCase=d=>{cache.set(d.id,d);pending.get(d.id)?.resolve(d);pending.delete(d.id);while(cache.size>3)cache.delete(cache.keys().next().value);};
function loadCase(r){
  if(cache.has(r.id))return Promise.resolve(cache.get(r.id));if(pending.has(r.id))return pending.get(r.id).promise;
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});pending.set(r.id,{promise,resolve,reject});
  const s=document.createElement('script');s.src='assets/'+r.asset;s.onload=()=>{s.remove();if(pending.has(r.id)){pending.delete(r.id);reject(Error('Incomplete cell data'));}};s.onerror=()=>{pending.delete(r.id);s.remove();reject(Error('Cell data could not load'));};document.head.append(s);return promise;
}
function node(i){return leaf[i]<0?'Unknown':taxonomy.paths[resolution][leaf[i]][0];}
function color(i){return taxonomy.colors[node(i)]||'#92959e';}
function tr(c=$('map-canvas')){const w=c.clientWidth,h=c.clientHeight,scale=w/span;return {w,h,scale,point:(x,y)=>[(x-center[0])*scale+w/2,(y-center[1])*scale+h/2],world:(x,y)=>[center[0]+(x-w/2)/scale,center[1]+(y-h/2)/scale]};}
function viewBounds(){const t=tr(),a=t.world(0,0),b=t.world(t.w,t.h);return [...a,...b];}
function request(stats=false){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});if(stats){clearTimeout(timer);timer=setTimeout(updateStatistics,100);}}
function fit(){if(!current)return;const b=current.display_bounds_um,c=$('map-canvas');center=[(b[0]+b[2])/2,(b[1]+b[3])/2];span=Math.max(b[2]-b[0],(b[3]-b[1])*c.clientWidth/Math.max(1,c.clientHeight))*1.05;request(true);}
function zoom(f,x,y,c=$('map-canvas')){if(!current)return;const t=tr(c);x??=t.w/2;y??=t.h/2;const anchor=t.world(x,y);span=Math.max(20,Math.min(20000,span/f));const nt=tr(c);center=[anchor[0]-(x-nt.w/2)/nt.scale,anchor[1]-(y-nt.h/2)/nt.scale];request(true);}
function setBox(b,commit){draft=b;if(commit){box=b;draft=null;selected=-1;$('cell-detail').hidden=true;updateStatistics();}request();}
function updateStatistics(){if(!data)return;const bounds=box||viewBounds(),counts=new Map();for(let i=0;i<data.cells.length;i++){const c=data.cells[i];if(contains(bounds,c[0],c[1])){const n=node(i);counts.set(n,(counts.get(n)||0)+1);}}
 statistics={...summarize(counts,taxonomy),bounds:[...bounds]};composition(statistics,!!box,'Cell centers in this loaded field only. Shares include unknowns.');
}
function path(points){const p=new Path2D();if(points.length){p.moveTo(...points[0]);points.slice(1).forEach(v=>p.lineTo(...v));p.closePath();}return p;}
function paint(){
 if(!current)return;
 for(const id of ['he-canvas','map-canvas']){
  const c=$(id),t=tr(c),dpr=Math.min(devicePixelRatio||1,2);if(!t.w||!t.h)continue;c.width=Math.round(t.w*dpr);c.height=Math.round(t.h*dpr);const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#f4f0f5';ctx.fillRect(0,0,t.w,t.h);
  const b=current.display_bounds_um,pt=t.point(b[0],b[1]);if(img){ctx.drawImage(img,...pt,(b[2]-b[0])*t.scale,(b[3]-b[1])*t.scale);if(id==='map-canvas'&&display!=='he'){ctx.fillStyle=display==='boundaries'?'#ffffff20':'#ffffff70';ctx.fillRect(0,0,t.w,t.h);}}
  if(id==='map-canvas'&&data&&display!=='he'){
   if(display==='boundaries'){
    ctx.save();ctx.translate(t.w/2-center[0]*t.scale,t.h/2-center[1]*t.scale);ctx.scale(t.scale,t.scale);ctx.lineWidth=1.15/t.scale;
    for(const [i,p] of paths){const c=data.cells[i],point=t.point(c[0],c[1]);if(point[0]<-50||point[0]>t.w+50||point[1]<-50||point[1]>t.h+50)continue;ctx.fillStyle=color(i);ctx.strokeStyle=color(i);ctx.globalAlpha=.17;ctx.fill(p,'evenodd');ctx.globalAlpha=.92;ctx.stroke(p);}ctx.restore();
   }else for(let i=0;i<data.cells.length;i++){const [x,y]=t.point(data.cells[i][0],data.cells[i][1]);if(x<0||y<0||x>t.w||y>t.h)continue;ctx.fillStyle=color(i);ctx.beginPath();ctx.arc(x,y,Math.max(1.3,Math.min(4,2*t.scale)),0,Math.PI*2);ctx.fill();}
  }
  if(selected>=0&&data){const p=t.point(data.cells[selected][0],data.cells[selected][1]);ctx.beginPath();ctx.arc(...p,8,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#4e2f6e';ctx.lineWidth=1.5;ctx.stroke();}
  drawBox(ctx,draft||box,t.point);
 }
 const t=tr(),um=[5,10,20,50,100,200,500,1000].filter(v=>v*t.scale<Math.min(100,t.w*.2)).pop()||5;$('scale-label').textContent=um+' µm';$('scale-line').style.width=(um*t.scale)+'px';$('view-size').textContent=Math.round(span)+' µm field';
 $('overlay-badge').textContent=display==='he'?'H&E':display==='boundaries'?'Predicted cell boundaries':'Predicted cell types';
}
function selectCell(i){if(!data?.cells[i])return;selected=i;const n=node(i),c=data.cells[i],known=leaf[i]>=0;$('cell-detail').hidden=false;$('cell-detail').innerHTML=`<strong><i class="swatch" style="background:${color(i)}"></i> ${esc(taxonomy.labels[n]||n)}</strong><p>${known?'Native class: '+esc(taxonomy.labels[A.names[leaf[i]]]||A.names[leaf[i]])+' · '+(data.probabilities[i][leaf[i]]*100).toFixed(1)+'% score':'Identity unavailable or outside the analysis domain'}${c[7]&&Number.isFinite(c[4])?' · '+c[4].toFixed(1)+' µm² cell area':''}</p>`;request();}
function pick(x,y,c){if(!data)return;const t=tr(c);let best=12**2,index=-1;for(let i=0;i<data.cells.length;i++){const p=t.point(data.cells[i][0],data.cells[i][1]),d=(x-p[0])**2+(y-p[1])**2;if(d<best){best=d;index=i;}}if(index>=0)selectCell(index);}
function filterGallery(preferred){const stage=$('stage').value,visible=regions.filter(r=>stage==='all'||r.stage===stage);$('region').innerHTML=visible.map(r=>`<option value="${esc(r.id)}">${esc(r.patient)} · ${r.histology} · ${r.stage==='Control'?'Context':r.stage} · ${r.id.split('_').pop()}</option>`).join('');const id=visible.some(r=>r.id===preferred)?preferred:visible.some(r=>r.id===current?.id)?current.id:visible[0]?.id;if(id)openRegion(id);}
async function openRegion(id){
 const r=regions.find(r=>r.id===id);if(!r)return;if(![...$('region').options].some(o=>o.value===id)){$('stage').value='all';filterGallery(id);return;}const token=++epoch;current=r;data=null;img=null;box=null;draft=null;selected=-1;paths=[];statistics=null;$('region').value=id;$('cell-detail').hidden=true;$('retry').hidden=true;$('status').textContent='Loading tissue and cells…';$('total').textContent='—';$('legend').innerHTML='<p class="empty">Loading cell map…</p>';$('composition-bar').replaceChildren();$('scope').textContent='Visible field';$('clear-region').hidden=true;
 const option=$('display').querySelector('[value=boundaries]');option.disabled=!r.contour_count;if(!r.contour_count&&display==='boundaries'){display='points';$('display').value=display;}
 $('region-note').textContent=r.control?'Context region; TLS absence is not confirmed.':r.stage==='Unassigned'?'No E/P/S assignment (original crop exceeded the processing limit).':`Predicted ${r.stage}${r.crop_stable===false?' · differs between crops':r.crop_stable===true?' · agrees across crops':''}.`;
 fit();paint();
 try{
  const im=new Image();const imagePromise=new Promise((res,rej)=>{im.onload=()=>res(im);im.onerror=()=>rej(Error('Tissue image could not load'));});im.src='assets/'+r.he;
  const [d,image]=await Promise.all([loadCase(r),imagePromise]);if(token!==epoch)return;
  data=d;img=image;leaf=d.probabilities.map((p,i)=>{if(p.reduce((a,b)=>a+b,0)<=.9||!d.cells[i][9])return -1;let k=0;for(let j=1;j<p.length;j++)if(p[j]>p[k])k=j;return k;});
  const byCell=new Map();for(const [i,kind,points] of d.contours||[]){if(kind%2!==0)continue;let p=byCell.get(i);if(!p){p=new Path2D();byCell.set(i,p);}p.addPath(path(points));}paths=[...byCell];
  $('status').textContent=`${r.patient} · ${r.histology} · ${fmt(d.cells.length)} cells loaded${!r.contour_count?' · centers only':''}`;
  const url=new URL(location.href);url.searchParams.set('region',id);history.replaceState(null,'',url);updateStatistics();request();
 }catch(e){if(token===epoch){$('status').textContent=e.message;$('retry').hidden=false;$('legend').innerHTML='<p class="empty">Cell data unavailable. Retry to load this field.</p>';}}
}
async function init(){
 if(location.hash==='#evidence'){location.replace('about.html');return;}
 const r=await fetch('../explorer/taxonomy.json');if(!r.ok)throw Error('Cell legend unavailable');taxonomy=await r.json();taxonomy.labels.Unknown='Unknown / unassigned';taxonomy.colors.Unknown='#92959e';
 if(A.names.some((n,i)=>n!==taxonomy.leaves[i]))throw Error('Cell taxonomy mismatch');
 $('stage').onchange=()=>filterGallery();$('region').onchange=()=>openRegion($('region').value);$('retry').onclick=()=>openRegion(current.id);
 wireTools({setMode:m=>mode=m,clear:()=>setBox(null,true),fit,zoom,resize:()=>{request(true);},resolution:m=>{resolution=m;updateStatistics();if(selected>=0)selectCell(selected);request();},display:m=>{display=m;request();}});
 for(const id of ['he-canvas','map-canvas']){const c=$(id);gestures(c,{ready:()=>!!data,mode:()=>mode,world:(x,y)=>tr(c).world(x,y),getBox:()=>box,setBox,pan:(dx,dy)=>{const t=tr(c);center=[center[0]-dx/t.scale,center[1]-dy/t.scale];request(true);},zoom:(f,x,y)=>zoom(f,x,y,c),pick:(x,y)=>pick(x,y,c),fit});}
 new ResizeObserver(()=>request(true)).observe($('panes'));
 const requested=new URLSearchParams(location.search).get('region')||'S07_C048';if(regions.find(r=>r.id===requested)?.contour_count){display='boundaries';$('display').value=display;}
 filterGallery(requested);
}
window.atlasQA={openRegion,selectCell,fit,zoom,setBox,filterGallery,get state(){return {id:current?.id,loaded:!!data&&!!img,cells:data?.cells.length,selectedCell:selected,box,span,center,mode,resolution,display,statistics};},get current(){return current;},get data(){return data;}};
init().catch(e=>{$('status').textContent=e.message;});
