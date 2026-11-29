// Display the existing frozen masks. No geometry, probabilities or membership are recomputed.
import {createWholeCellAtlas} from './wholecell-atlas.mjs?v=2';
import {createContourRenderer} from './contour-renderer.mjs?v=6';
import {createShardReader} from './wholecell-shards.mjs?v=4';
import {readCompressed} from './wholecell-format.mjs?v=4';
export function createCellBoundaries(S,taxonomy,request){
 const canvas=document.getElementById('wholecells'),atlasCanvas=document.getElementById('wholecell-atlas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
 const renderer=gl?createContourRenderer(gl,S):null,base=new URL('./wholecell/',import.meta.url);
 let geometryBase=base,index=null,epoch=0,abort=null,worker=null,jobID=0,lastKey='',version=0,error='',active=0,needed=new Set();
 const jobs=new Map(),cache=new Map(),pending=new Map(),failed=new Set(),budget=96*1024**2;
 const reader=createShardReader(()=>geometryBase),atlas=createWholeCellAtlas(atlasCanvas,S,()=>geometryBase,()=>{version++;request();});
 const ready=fetch(new URL('manifest-v6.json?v=6',base)).then(async r=>{if(!r.ok)throw Error('Boundary manifest unavailable');const m=await r.json();const u=new URL(m.geometry_base);if(u.origin!=='https://raw.githubusercontent.com'||!/^\/YinoXu\/yinoxu\.github\.io\/[a-f0-9]{40}\/wholecell\/$/.test(u.pathname))throw Error('Unpinned cell geometry');geometryBase=u;return m;});ready.catch(()=>{});
 const dispose=x=>renderer?.dispose(x.render);
 const intersects=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
 function build(buffer){
  if(!worker){worker=new Worker(new URL('./wholecell-worker.mjs?v=5',import.meta.url),{type:'module'});worker.onmessage=({data})=>{const j=jobs.get(data.id);if(!j)return;jobs.delete(data.id);data.error?j.reject(Error(data.error)):j.resolve(data);};worker.onerror=()=>{for(const j of jobs.values())j.reject(Error('Cell contour worker failed'));jobs.clear();worker.terminate();worker=null;};}
  return new Promise((resolve,reject)=>{const id=++jobID;jobs.set(id,{resolve,reject});worker.postMessage({id,epoch,buffer},[buffer]);});
 }
 async function setSlide(sid){
  const e=++epoch;abort?.abort();abort=new AbortController();for(const p of pending.values())p.abort();pending.clear();active=0;worker?.terminate();worker=null;for(const j of jobs.values())j.reject(new DOMException('Slide changed','AbortError'));jobs.clear();reader.clear();atlas.setSlide(null);for(const x of cache.values())dispose(x);cache.clear();index=null;failed.clear();needed.clear();error='';lastKey='';version++;renderer?.clear();
  try{const manifest=await ready;if(e!==epoch)return;const descriptor=manifest.remote_indexes[sid];if(![sid+'/index.json',sid+'/index.json.gz'].includes(descriptor.file))throw Error('Invalid index path');const r=await fetch(new URL(descriptor.file,geometryBase),{signal:abort.signal});if(!r.ok)throw Error('Cell boundaries unavailable');const bytes=await r.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==descriptor.bytes||hash!==descriptor.sha256)throw Error('Cell boundary index integrity mismatch');const decoded=await readCompressed(new Response(bytes));if(descriptor.decoded_bytes&&decoded.byteLength!==descriptor.decoded_bytes)throw Error('Incomplete boundary index');if(e!==epoch)return;index=JSON.parse(new TextDecoder().decode(decoded));atlas.setSlide(index);request();}
  catch(e2){if(e===epoch&&e2.name!=='AbortError'){error=e2.message;request();}}
 }
 function evict(){let bytes=[...cache.values()].reduce((n,c)=>n+c.bytes,0);for(const [key,c] of [...cache].sort((a,b)=>a[1].used-b[1].used)){if(bytes<=budget)break;if(needed.has(key))continue;dispose(c);cache.delete(key);bytes-=c.bytes;}}
 async function load(c){const e=epoch,sid=S.slide,controller=new AbortController();pending.set(c.key,controller);active++;
  try{const bytes=await reader.read(sid,c,'geometry',controller.signal);if(e!==epoch||!needed.has(c.key))return;const result=await build(bytes);if(e!==epoch||!needed.has(c.key))return;if(result.geometry.cells!==c.cells)throw Error('Native contour count mismatch');const render=renderer.upload(result.geometry,{discardCPU:true});cache.set(c.key,{render,bytes:render.gpuBytes,used:performance.now()});version++;evict();}
  catch(e2){if(e===epoch&&e2.name!=='AbortError'){failed.add(c.key);error='Some native contours could not load; showing the mask pyramid.';}}
  finally{if(e===epoch){active--;pending.delete(c.key);request();}}
 }
 function options(){const colors=taxonomy.leaves.map((_,i)=>taxonomy.colors[taxonomy.paths[S.mode][i][0]]);return {palette:new Float32Array([...colors,'#808890'].flatMap(c=>c.slice(1).match(/../g).map(x=>parseInt(x,16)/255))),enabled:new Float32Array(47).fill(1),mode:0,parts:[1,0],fillParts:[1,0],width:1.5,alpha:.95,fillAlpha:.12,background:false,failed:true,unknown:true,halo:false};}
 function draw(b){
  const enabled=S.display==='boundaries'&&!!index&&!!S.meta&&!!b;
  if(!enabled){renderer?.clear();atlas.draw(null,{},false);needed.clear();lastKey='';return;}
  const o=options(),chunks=index.chunks.filter(c=>{if(!c.cells)return false;const g=c.bounds,dx=28/S.meta.mpp[0],dy=28/S.meta.mpp[1];return intersects([g[0]-dx,g[1]-dy,g[2]+dx,g[3]+dy],b);});
  const detail=!!renderer&&S.scale*S.dpr*.425/S.meta.mpp[0]>.38&&chunks.reduce((n,c)=>n+(c.render_bytes_v2||c.decoded_bytes*12),0)<=budget;
  needed=new Set(detail?chunks.map(c=>c.key):[]);for(const [key,c] of pending)if(!needed.has(key))c.abort();
  if(detail&&active<1){const c=chunks.find(c=>!cache.has(c.key)&&!pending.has(c.key)&&!failed.has(c.key));if(c)load(c);}
  const nativeReady=detail&&chunks.length>0&&chunks.every(c=>cache.has(c.key));
  atlas.draw(b,o,!nativeReady);
  const key=JSON.stringify([S.cx,S.cy,S.scale,S.w,S.h,S.dpr,S.mode,version,nativeReady]);if(key!==lastKey){lastKey=key;renderer?.clear();if(nativeReady){for(const c of chunks){const x=cache.get(c.key);x.used=performance.now();renderer.filled(x.render,o);}for(const c of chunks)renderer.stroke(cache.get(c.key).render,o);renderer.present(o);}}
  canvas.dataset.native=String(nativeReady?chunks.length:0);canvas.dataset.needed=String(chunks.length);canvas.dataset.loaded=String(nativeReady?chunks.length:Number(atlasCanvas.dataset.loaded||0));
  if(error||!renderer)document.getElementById('region-note').textContent=error||'Cell boundaries require WebGL; select Cell centers to view identities.';
  evict();
 }
 return {setSlide,draw,get state(){return {loaded:!!index,error,native:cache.size,bytes:[...cache.values()].reduce((n,x)=>n+x.bytes,0),atlas:atlas.state};}};
}
