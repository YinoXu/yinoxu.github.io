import {$,esc,fmt,contains,summarize,composition,drawBox,gestures,wireTools} from '../explorer/ui.mjs?v=less1';
import {makeResolutionTable,resolveCells} from './resolution.mjs';
import {loadPointBinary,loadPointIndex,validatePointBase} from './point-data.mjs?v=1';
import {createShardReader} from './wholecell-shards.mjs?v=4';
import {createCellBoundaries} from './cell-boundaries.mjs?v=less1';
const S={slide:'S07',mode:'fine',labels:null,meta:null,data:null,cx:0,cy:0,scale:1,w:1,originalWidth:1,h:1,dpr:1,fit:false,split:false,show:true,clean:false,held:false,radius:1.6,opacity:.92,he:.48,marks:'dot',ready:false,cell:null,epoch:0,layers:new Set(['types']),selected:new Set(Array.from({length:47},(_,i)=>i)),box:null,statistics:null,tool:'pan',display:'points'};
const surfaces=['original','tissue','cells','wholecell-atlas','wholecells','selection'].map($);
const original=$('original').getContext('2d'),tissue=$('tissue').getContext('2d'),selection=$('selection').getContext('2d'),mini=$('minimap').getContext('2d');
let manifest,taxonomy,resolutionTable,frame=0,settleTimer=0,abortSlide,tiles=new Map(),queue=[],activeTiles=0,wanted=new Set(),overview,initialOverlay,selectedEpoch=0,pointReader,boundaries,draft=null;
const probabilities=new Map();
const gl=$('cells').getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});let gpu,fallback;if(!gl)fallback=$('cells').getContext('2d');
function shader(type, source) {
  const shader = gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}
function initGPU() {
  if(!gl) return;
  const p=gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,`
    precision highp float;
    attribute vec2 a_position; attribute float a_leaf; attribute float a_node;
    uniform vec2 u_center; uniform vec2 u_view; uniform float u_scale; uniform float u_size;
    uniform vec3 u_colors[${taxonomy.nodes.length}]; uniform float u_enabled[47]; varying vec3 v_color;
    void main(){int i=int(a_leaf); vec2 xy=(a_position-u_center)*u_scale/u_view*2.0;
      gl_Position=vec4(xy.x,-xy.y,0.0,1.0);
      if(u_enabled[i]<0.5)gl_Position=vec4(3.0,3.0,0.0,1.0);
      gl_PointSize=u_size;v_color=u_colors[int(a_node)];}`));
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,`
    precision mediump float; varying vec3 v_color; uniform float u_opacity; uniform float u_ring;
    void main(){float d=length(gl_PointCoord-vec2(0.5));if(d>0.5)discard;
      if(u_ring>0.5&&d<0.30)discard; gl_FragColor=vec4(v_color,u_opacity);}`));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gpu={p,xy:gl.createBuffer(),leaf:gl.createBuffer(),node:gl.createBuffer(),u:{}};
  for(const n of ['center','view','scale','size','colors','enabled','opacity','ring'])gpu.u[n]=gl.getUniformLocation(p,'u_'+n);
  gpu.position=gl.getAttribLocation(p,'a_position');gpu.type=gl.getAttribLocation(p,'a_leaf');gpu.nodeType=gl.getAttribLocation(p,'a_node');
  if(S.data)uploadCells();
}
function uploadCells(){
  if(!gpu)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,gpu.xy);gl.bufferData(gl.ARRAY_BUFFER,S.data.xy,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gpu.position);gl.vertexAttribPointer(gpu.position,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,gpu.leaf);gl.bufferData(gl.ARRAY_BUFFER,S.data.leaf,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gpu.type);gl.vertexAttribPointer(gpu.type,1,gl.UNSIGNED_BYTE,false,0,0);
  uploadLabels();updatePalette();
}
function uploadLabels(){if(!gpu||!S.labels)return;gl.bindBuffer(gl.ARRAY_BUFFER,gpu.node);gl.bufferData(gl.ARRAY_BUFFER,S.labels,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(gpu.nodeType);gl.vertexAttribPointer(gpu.nodeType,1,gl.UNSIGNED_BYTE,false,0,0);}
function nodeForCell(i){return taxonomy.nodes[S.labels[i]];}
function label(node){return taxonomy.labels[node]||node;}
function color(node){return taxonomy.colors[node]||'#a8adb4';}
function updatePalette(){
  if(!taxonomy||!gpu)return;
  const rgb=taxonomy.nodes.flatMap(node=>color(node).slice(1).match(/../g).map(x=>parseInt(x,16)/255));
  gl.useProgram(gpu.p);gl.uniform3fv(gpu.u.colors,new Float32Array(rgb));
  gl.uniform1fv(gpu.u.enabled,new Float32Array(taxonomy.leaves.map((_,i)=>S.selected.has(i)?1:0)));
}
function request(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function changed(){request();clearTimeout(settleTimer);settleTimer=setTimeout(updateStatistics,100);}
function point(x,y,width=S.w){return[(x-S.cx)*S.scale+width/2,(y-S.cy)*S.scale+S.h/2];}
function world(x,y,width=S.w){return[S.cx+(x-width/2)/S.scale,S.cy+(y-S.h/2)/S.scale];}
function bounds(width=S.w){return[S.cx-width/2/S.scale,S.cy-S.h/2/S.scale,S.cx+width/2/S.scale,S.cy+S.h/2/S.scale];}
function fitWidth(){return S.split?Math.min(S.w,S.originalWidth):S.w;}
function fit(){if(!S.meta)return;S.fit=true;S.cx=S.meta.width/2;S.cy=S.meta.height/2;S.scale=Math.min(fitWidth()/S.meta.width,S.h/S.meta.height)*.94;changed();}
function clampCenter(){if(!S.meta)return;const marginX=Math.max(S.w,S.originalWidth)/S.scale*.35,marginY=S.h/S.scale*.35;S.cx=Math.max(-marginX,Math.min(S.meta.width+marginX,S.cx));S.cy=Math.max(-marginY,Math.min(S.meta.height+marginY,S.cy));}
function zoom(f,x=S.w/2,y=S.h/2,width=S.w){
  if(!S.meta)return;
  const p=world(x,y,width),min=Math.min(fitWidth()/S.meta.width,S.h/S.meta.height)*.18;
  S.fit=false;S.scale=Math.max(min,Math.min(12,S.scale*f));
  S.cx=p[0]-(x-width/2)/S.scale;S.cy=p[1]-(y-S.h/2)/S.scale;clampCenter();changed();
}
function physical(um){if(!S.meta)return;S.fit=false;S.scale=S.w*S.meta.mpp[0]/um;changed();}
function resize(){
 const r=$('overlay-pane').getBoundingClientRect();S.w=Math.max(1,r.width);S.h=Math.max(1,r.height);S.dpr=Math.min(devicePixelRatio||1,2);S.split=!$('panes').classList.contains('single');S.originalWidth=S.split?Math.max(1,$('original-pane').getBoundingClientRect().width):0;
 for(const c of surfaces){const w=Math.max(1,Math.round((c.id==='original'?S.originalWidth:S.w)*S.dpr)),h=Math.round(S.h*S.dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}}
 if(S.fit)fit();else changed();
}
async function json(path,signal){const r=await fetch(path,{signal});if(!r.ok)throw Error('Could not load cell data ('+r.status+')');return r.json();}
function status(message,error=false){$('status').textContent=message;$('retry').hidden=!error;}
function makeImage(src,onload){const im=new Image();im.onload=()=>{onload?.();request();};im.src=src;return im;}
async function selectSlide(id){
 if(!manifest.slides.some(x=>x.id===id))return;
 abortSlide?.abort();abortSlide=new AbortController();const signal=abortSlide.signal,epoch=++S.epoch;
 S.slide=id;S.meta=null;S.data=null;S.ready=false;S.cell=null;S.box=null;S.statistics=null;S.labels=null;draft=null;selectedEpoch++;probabilities.clear();pointReader.clear();boundaries?.setSlide(id);tiles.clear();queue=[];overview=null;initialOverlay=null;S.mini=null;
 $('sample').value=id;$('cell-detail').hidden=true;$('total').textContent='—';$('legend').innerHTML='<p class="empty">Loading cell map…</p>';$('scope').textContent='Visible field';$('composition-bar').replaceChildren();$('clear-region').hidden=true;mini.clearRect(0,0,236,160);status('Loading '+id+' tissue…');request();
 try{
  const meta=await loadPointIndex(manifest.remote_indexes[id],manifest.point_base,signal);if(epoch!==S.epoch)return;
  if(meta.point_model?.name!=='NuClass v15'||meta.point_model.sha256!==manifest.provenance.sourceModel.sha256)throw Error('Cell-type model revision mismatch');
  S.meta=meta;S.meta.chunkMap=new Map(meta.chunks.map(c=>[c.key,c]));overview=makeImage(`data/${id}/overview.jpg`,drawMini);
  const start=id==='S07'?[61696,19164]:[16248,13622];S.cx=start[0];S.cy=start[1];S.scale=S.w*meta.mpp[0]/800;S.fit=false;request();status('Loading '+fmt(meta.valid)+' cells…');
  const buffer=await loadPointBinary(meta.point_cells,manifest.point_base,signal);if(epoch!==S.epoch)return;
  const n=new DataView(buffer).getUint32(0,true);if(n!==meta.valid||buffer.byteLength!==4+n*9)throw Error('Cell data integrity check failed');
  S.data={n,xy:new Float32Array(buffer,4,n*2),leaf:new Uint8Array(buffer,4+n*8,n)};S.labels=resolveCells(S.data.leaf,null,resolutionTable,S.mode,0);uploadCells();S.ready=true;
  status(`${manifest.slides.find(s=>s.id===id).case} · ${fmt(n)} cells loaded`);changed();updateStatistics();
  const url=new URL(location.href);url.searchParams.set('slide',id);history.replaceState(null,'',url);
 }catch(e){if(e.name!=='AbortError'&&epoch===S.epoch){status(e.message,true);$('legend').innerHTML='<p class="empty">Cell data unavailable. Retry to load this slide.</p>';}}
}
function tileURL(level,x,y){return `data/${S.slide}/tiles/${level}/${x}_${y}.${S.meta.tile_ext}`;}
function tile(url){
  wanted.add(url);let t=tiles.get(url);
  if(!t){t={url,used:performance.now(),image:null,state:'queued',epoch:S.epoch,attempts:0};tiles.set(url,t);queue.push(t);}
  t.used=performance.now();return t.image;
}
function pumpTiles(){
  queue=queue.filter(t=>t.epoch===S.epoch&&wanted.has(t.url));
  for(const [key,t]of tiles)if(t.state==='queued'&&!wanted.has(key))tiles.delete(key);
  while(activeTiles<6&&queue.length){
    const t=queue.shift();if(t.state!=='queued')continue;t.state='loading';t.attempts++;activeTiles++;
    const im=new Image();im.decoding='async';
    im.onload=async()=>{try{await im.decode();}catch{}t.image=im;t.state='ready';activeTiles--;if(t.epoch===S.epoch)request();pumpTiles();};
    im.onerror=()=>{t.state='error';activeTiles--;if(t.epoch===S.epoch){request();if(t.attempts<3)setTimeout(()=>{if(t.epoch===S.epoch&&wanted.has(t.url)&&t.state==='error'){t.state='queued';queue.push(t);pumpTiles();}},800*t.attempts);}pumpTiles();};
    im.src=t.url;
  }
  const old=[...tiles.values()].filter(t=>t.state!=='loading'&&!wanted.has(t.url)).sort((a,b)=>a.used-b.used);
  while(tiles.size>80&&old.length){const t=old.shift();t.image=null;tiles.delete(t.url);}
}
function reset2d(c,width=S.w){c.setTransform(S.dpr,0,0,S.dpr,0,0);c.clearRect(0,0,width,S.h);}
function drawBase(c,b,level,width=S.w){
  reset2d(c,width);c.fillStyle='#eeedea';c.fillRect(0,0,width,S.h);const q=point(0,0,width),m=S.meta;
  if(overview?.complete&&overview.naturalWidth)c.drawImage(overview,...q,m.width*S.scale,m.height*S.scale);
  // Cached coarse tiles prevent the image from dropping back to the thumbnail.
  for(let l=Math.min(level+3,m.levels.length-1);l>=level;l--){
    const ds=2**l,step=m.tile_size*ds,L=m.levels[l],coords=[];
    for(let y=Math.max(0,Math.floor(b[1]/step));y<=Math.min(Math.ceil(L.height/m.tile_size)-1,Math.floor(b[3]/step));y++)
      for(let x=Math.max(0,Math.floor(b[0]/step));x<=Math.min(Math.ceil(L.width/m.tile_size)-1,Math.floor(b[2]/step));x++)coords.push([x,y]);
    coords.sort((a,z)=>Math.hypot(a[0]*step-S.cx,a[1]*step-S.cy)-Math.hypot(z[0]*step-S.cx,z[1]*step-S.cy));
    for(const [x,y]of coords){const url=tileURL(l,x,y),im=l===level?tile(url):tiles.get(url)?.image;if(!im)continue;const p=point(x*step,y*step,width);c.drawImage(im,...p,im.naturalWidth*ds*S.scale+.2,im.naturalHeight*ds*S.scale+.2);}
  }
}
function drawCells(){
  const show=S.layers.has('types')&&S.show&&!S.clean&&!S.held&&S.ready;
  if(gl&&gpu){
    gl.viewport(0,0,$('cells').width,$('cells').height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(!show)return;
    const u=gpu.u;gl.useProgram(gpu.p);gl.uniform2f(u.center,S.cx,S.cy);gl.uniform2f(u.view,S.w,S.h);gl.uniform1f(u.scale,S.scale);
    gl.uniform1f(u.size,Math.max(.65,Math.min(5,S.radius*Math.sqrt(Math.max(.2,S.scale/.12))))*2*S.dpr);
    gl.uniform1f(u.opacity,S.opacity);gl.uniform1f(u.ring,S.marks==='ring'&&S.scale>.05?1:0);
    // Spatial chunks are contiguous in the immutable point buffer. Clip whole
    // ranges before vertex processing while retaining every visible point.
    const margin=8/S.scale,b=bounds().map((v,i)=>v+(i<2?-margin:margin)),chunks=viewportChunks(b);
    if(chunks.length>700||S.debugFullPoints){gl.drawArrays(gl.POINTS,0,S.data.n);}
    else{let start=-1,end=-1;for(const c of chunks){if(c.start===end){end+=c.count;continue;}if(start>=0)gl.drawArrays(gl.POINTS,start,end-start);start=c.start;end=c.start+c.count;}if(start>=0)gl.drawArrays(gl.POINTS,start,end-start);}
  }else if(fallback){
    reset2d(fallback);if(!show)return;
    // Canvas fallback retains every cell; no zoom cutoff or subsampling.
    const b=bounds(),r=Math.max(.65,Math.min(5,S.radius*Math.sqrt(Math.max(.2,S.scale/.12))));fallback.globalAlpha=S.opacity;
    for(const chunk of viewportChunks(b))for(let i=chunk.start;i<chunk.start+chunk.count;i++){
      const x=S.data.xy[i*2],y=S.data.xy[i*2+1],li=S.data.leaf[i];if(!S.selected.has(li)||x<b[0]||x>b[2]||y<b[1]||y>b[3])continue;
      const p=point(x,y);fallback.fillStyle=color(nodeForCell(i));fallback.fillRect(p[0]-r,p[1]-r,r*2,r*2);
    }fallback.globalAlpha=1;
  }
}
function draw(){
 if(!S.meta){reset2d(original,S.originalWidth);reset2d(tissue);reset2d(selection);if(gl)gl.clear(gl.COLOR_BUFFER_BIT);boundaries?.draw(null);return;}
 const b=bounds(),level=Math.max(0,Math.min(S.meta.levels.length-1,Math.floor(Math.log2(1/(S.scale*S.dpr)))));wanted=new Set();
 drawBase(tissue,b,level);if(S.split)drawBase(original,bounds(S.originalWidth),level,S.originalWidth);
 if(!S.clean){tissue.fillStyle=`rgba(255,255,255,${S.display==='boundaries'?.12:1-S.he})`;tissue.fillRect(0,0,S.w,S.h);}
 drawCells();boundaries?.draw(b);reset2d(selection);
 for(const [ctx,width] of S.split?[[selection,S.w],[original,S.originalWidth]]:[[selection,S.w]]){
  const project=(x,y)=>point(x,y,width);
  if(S.cell){const p=project(S.cell.x,S.cell.y);ctx.beginPath();ctx.arc(...p,8,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#513477';ctx.lineWidth=1.5;ctx.stroke();}
  drawBox(ctx,draft||S.box,project);
 }
 pumpTiles();drawMini();const fov=S.w*S.meta.mpp[0]/S.scale,um=[5,10,20,50,100,200,500,1000,2000,5000,10000].filter(v=>v<fov*.15).pop()||5;
 $('scale-label').textContent=um>=1000?`${um/1000} mm`:`${um} µm`;$('scale-line').style.width=`${um/S.meta.mpp[0]*S.scale}px`;
 $('overlay-badge').textContent=S.display==='he'?'H&E':S.display==='boundaries'?'Predicted cell boundaries':'Predicted cell types';$('view-size').textContent=`${fov>=1000?(fov/1000).toFixed(1)+' mm':Math.round(fov)+' µm'} field`;
}
function drawMini(){
  const c=$('minimap'),m=S.meta;if(!m)return;mini.clearRect(0,0,c.width,c.height);mini.fillStyle='#f1f0ed';mini.fillRect(0,0,c.width,c.height);
  const scale=Math.min(c.width/m.width,c.height/m.height),x=(c.width-m.width*scale)/2,y=(c.height-m.height*scale)/2;
  S.mini={x,y,scale};if(overview?.complete&&overview.naturalWidth)mini.drawImage(overview,x,y,m.width*scale,m.height*scale);
  const b=bounds();mini.strokeStyle='#674493';mini.lineWidth=2;mini.fillStyle='#67449314';mini.fillRect(x+b[0]*scale,y+b[1]*scale,(b[2]-b[0])*scale,(b[3]-b[1])*scale);mini.strokeRect(x+b[0]*scale,y+b[1]*scale,(b[2]-b[0])*scale,(b[3]-b[1])*scale);
}
function viewportChunks(b){
  const list=[],size=S.meta.cell_chunk_px;
  for(let y=Math.max(0,Math.floor(b[1]/size));y<=Math.floor(Math.min(S.meta.height-1,b[3])/size);y++)for(let x=Math.max(0,Math.floor(b[0]/size));x<=Math.floor(Math.min(S.meta.width-1,b[2])/size);x++){const c=S.meta.chunkMap.get(`${x}_${y}`);if(c)list.push(c);}return list;
}
function updateStatistics(){
 if(!S.ready)return;const b=S.box||bounds(),counts=new Map();
 for(const c of viewportChunks(b))for(let i=c.start;i<c.start+c.count;i++){
  if(!contains(b,S.data.xy[i*2],S.data.xy[i*2+1]))continue;const n=nodeForCell(i);counts.set(n,(counts.get(n)||0)+1);
 }
 S.statistics={...summarize(counts,taxonomy),bounds:[...b]};composition(S.statistics,!!S.box,'One count per predicted nucleus center. Shares use all cells in the region.');
}
function setBox(b,commit=true){draft=b;if(commit){S.box=b;draft=null;S.cell=null;selectedEpoch++;$('cell-detail').hidden=true;updateStatistics();}request();}
function setResolution(mode){if(!['fine','lineage'].includes(mode))return;S.mode=mode;$('resolution').value=mode;if(S.data){S.labels=resolveCells(S.data.leaf,null,resolutionTable,mode,0);uploadLabels();updateStatistics();if(S.cell)renderCell();}request();}
function renderCell(){const c=S.cell;if(!c)return;const native=taxonomy.leaves[c.leaf];$('cell-detail').hidden=false;$('cell-detail').innerHTML=`<strong><i class="swatch" style="background:${color(nodeForCell(c.i))}"></i> ${esc(label(nodeForCell(c.i)))}</strong><p>Native class: ${esc(label(native))}${c.p?' · '+(c.p[c.leaf]*100).toFixed(1)+'% score':''}</p>`;}
async function selectAt(px,py,width=S.w){
 if(!S.ready)return;const [wx,wy]=world(px,py,width),r=12/S.scale,b=[wx-r,wy-r,wx+r,wy+r];let best=null,dist=r*r;
 for(const c of viewportChunks(b))for(let i=c.start;i<c.start+c.count;i++){const x=S.data.xy[i*2],y=S.data.xy[i*2+1],d=(x-wx)**2+(y-wy)**2;if(d<dist){dist=d;best={i,x,y,leaf:S.data.leaf[i],chunk:c};}}
 if(!best)return;const token=++selectedEpoch,sid=S.slide;S.cell=best;renderCell();request();
 try{let data=probabilities.get(best.chunk.key);if(!data){data=new Uint16Array(await pointReader.read(sid,best.chunk,'posterior',abortSlide.signal));if(token!==selectedEpoch)return;if(data.length!==best.chunk.count*47)throw Error('Incomplete probabilities');probabilities.set(best.chunk.key,data);if(probabilities.size>8)probabilities.delete(probabilities.keys().next().value);}
  if(token!==selectedEpoch)return;const offset=(best.i-best.chunk.start)*47;best.p=Array.from(data.subarray(offset,offset+47),v=>v/65535);renderCell();
 }catch(e){if(token===selectedEpoch&&e.name!=='AbortError')$('cell-detail').insertAdjacentHTML('beforeend','<p>Prediction score unavailable.</p>');}
}
function setDisplay(mode){S.display=mode;S.clean=mode==='he';S.show=mode==='points';$('region-note').textContent=mode==='boundaries'?'Gray boundaries: unlinked identity or geometry QC failure. Counts still use classified nucleus centers.':'';request();}
function wire(){
 $('sample').onchange=()=>selectSlide($('sample').value);$('retry').onclick=()=>selectSlide(S.slide);
 wireTools({setMode:m=>S.tool=m,clear:()=>setBox(null,true),fit,zoom,resize,resolution:setResolution,display:setDisplay});
 for(const id of ['original','tissue']){const c=$(id),width=()=>id==='original'?S.originalWidth:S.w;gestures(c,{ready:()=>S.ready,mode:()=>S.tool,world:(x,y)=>world(x,y,width()),getBox:()=>S.box,setBox,pan:(dx,dy)=>{S.fit=false;S.cx-=dx/S.scale;S.cy-=dy/S.scale;clampCenter();changed();},zoom:(f,x,y)=>zoom(f,x,y,width()),pick:(x,y)=>selectAt(x,y,width()),fit});}
 $('minimap').onclick=e=>{if(!S.mini)return;const r=$('minimap').getBoundingClientRect(),g=S.mini;S.cx=((e.clientX-r.left)/r.width*236-g.x)/g.scale;S.cy=((e.clientY-r.top)/r.height*160-g.y)/g.scale;S.fit=false;clampCenter();changed();};$('minimap').onkeydown=e=>{if(e.key==='Home'){e.preventDefault();fit();}};
 new ResizeObserver(resize).observe($('panes'));resize();
 const postHeight=()=>{if(parent!==window)parent.postMessage({type:'NUCLASS_REVIEWER_HEIGHT',height:Math.ceil(document.documentElement.scrollHeight)},location.origin);};new ResizeObserver(postHeight).observe(document.body);postHeight();
}
async function init(){try{
 [manifest,taxonomy]=await Promise.all([json('data/manifest-v15.json?v=15'),json('../explorer/taxonomy.json')]);validatePointBase(manifest.point_base);
 if(manifest.provenance.sourceModel.name!=='NuClass v15'||manifest.provenance.sourceModel.step!==59712)throw Error('Expected frozen NuClass v15');
 if(manifest.taxonomy.leaves.some((n,i)=>n!==taxonomy.leaves[i]))throw Error('Cell taxonomy mismatch');
 resolutionTable=makeResolutionTable(taxonomy);pointReader=createShardReader(()=>manifest.point_base);initGPU();boundaries=createCellBoundaries(S,taxonomy,request);wire();
 const requested=new URLSearchParams(location.search).get('slide');await selectSlide(manifest.slides.some(s=>s.id===requested)?requested:'S07');
}catch(e){status(e.message,true);$('retry').onclick=()=>location.reload();}}
window.nuclassViewer={state:S,selectSlide,fit,zoom,physical,setResolution,selectAt,setBox,setDisplay,panTo:(x,y)=>{S.fit=false;S.cx=x;S.cy=y;changed();},get taxonomy(){return taxonomy;},get boundaries(){return boundaries?.state;},get renderer(){return gl?'WebGL':'Canvas2D';}};
init();
