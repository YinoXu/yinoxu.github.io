import {esc,fmt,icons} from './ui.mjs?v=less1';
export {gestures,drawBox,contains} from './ui.mjs?v=less1';
export function renderRegion(result,selected,note){
 document.getElementById('region-scope').textContent=selected?'Selected region':'Cells in view';
 document.getElementById('visible-count').textContent=fmt(result.total);
 document.getElementById('clear-region').hidden=!selected;
 document.getElementById('region-bar').innerHTML=result.rows.map(r=>`<i style="width:${r.percent}%;background:${r.color}" title="${esc(r.label)} · ${r.percent.toFixed(1)}%"></i>`).join('');
 document.querySelector('.region-legend').innerHTML=result.rows.length?result.rows.map(r=>`<div class="region-row"><i style="background:${r.color}"></i><span>${esc(r.label)}</span><b>${fmt(r.count)}</b><small>${r.percent<.1?'&lt;0.1':r.percent.toFixed(1)}%</small></div>`).join(''):'<p class="empty">No cell centers in this region.</p>';
 document.getElementById('region-note').textContent=note;
}
export function regionTools(setMode,clear){
 document.querySelectorAll('[data-region-tool]').forEach(b=>b.onclick=()=>{setMode(b.dataset.regionTool);document.querySelectorAll('[data-region-tool]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));document.body.dataset.regionTool=b.dataset.regionTool;});
 document.getElementById('clear-region').onclick=clear;
 icons().catch(()=>{});
}
