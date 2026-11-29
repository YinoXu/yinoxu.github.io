import {indexTaxonomy, visibleTree, searchNodes, resolvePosterior} from './nuclass-taxonomy.mjs';
import {cellTeaching, teachingSources} from './nuclass-reviewer/teaching-content.mjs?v=1';

const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const percent = p => `${(p * 100).toFixed(1)}%`;
const state = {root:'All', selected:'All', mode:'broad', view:'tree', zoom:1, expanded:new Set(), collapsed:new Set(), weights:[], showAll:false, timer:null};
const compact = matchMedia('(max-width:700px)');
let index, taxonomy, manifest, model, diagram;
const name = id => id === index.root ? 'All cell types' : taxonomy.labels[id] || id;
const color = id => taxonomy.colors[id] || '#765299';
const swatch = id => `<i class="swatch" style="--node-color:${escape(color(id))}" aria-hidden="true"></i>`;
const leafCount = id => taxonomy.members[id].length;

function saveLocation() {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({view:state.view, branch:state.root, node:state.selected, detail:state.mode})) url.searchParams.set(key, value);
  history.replaceState(null, '', url);
}

function stopPlayer() {
  clearInterval(state.timer); state.timer = null;
  $('play-threshold').textContent = 'Play thresholds';
  $('play-threshold').setAttribute('aria-pressed', 'false');
}

function showView(view, save = true) {
  state.view = ['tree','player','model'].includes(view) ? view : 'tree';
  stopPlayer();
  for (const button of document.querySelectorAll('[data-view]')) {
    const selected = button.dataset.view === state.view;
    button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
    $(`panel-${button.dataset.view}`).hidden = !selected;
  }
  if (save) saveLocation();
}

function focusBranch(id) {
  state.root = id; state.selected = id; state.mode = id === index.root ? 'broad' : 'fine'; state.expanded.clear(); state.collapsed.clear(); state.zoom = 1;
  $('node-search').value = ''; renderSearch(); renderTree();
  $('tree-scroll').scrollTo(0, 0);
}

function selectNode(id, reveal = false) {
  state.selected = id;
  if (reveal) {
    state.root = taxonomy.cuts.broad.find(branch => index.ancestors(id).includes(branch)) || index.root;
    state.mode = 'fine';
    state.collapsed.clear();
  }
  renderTree();
  if (reveal) {
    const target = [...$('tree-canvas').querySelectorAll('[data-node]')].find(button => button.dataset.node === id);
    if (target) {
      const position = diagram.nodes.find(node => node.id === id);
      $('tree-scroll').scrollTo({left:compact.matches ? 0 : Math.max(0, position.x * state.zoom - 50), top:Math.max(0, (compact.matches ? target.offsetTop : position.y * state.zoom) - 120)});
      target.focus({preventScroll:true});
    }
  }
}

function renderSearch() {
  const query = $('node-search').value.trim();
  $('clear-search').hidden = !query;
  $('search-results').hidden = !query;
  if (!query) { $('search-results').replaceChildren(); return; }
  const results = searchNodes(index, query);
  $('search-results').innerHTML = `<p role="status">${results.length ? `${results.length} matching nodes` : 'No matching cell types. Try a name such as “CD8” or “glia”.'}</p>` + results.map(id => `<button data-result="${escape(id)}">${escape(name(id))}<small>${index.leafSet.has(id) ? 'Cell type' : `${leafCount(id)} descendant cell types`}</small></button>`).join('');
}

function layoutTree(root) {
  let row = 0;
  const nodes = [], edges = [];
  function place(node) {
    const positioned = node.children.map(place);
    node.x = 24 + node.depth * 218;
    node.y = positioned.length ? (positioned[0].y + positioned.at(-1).y) / 2 : 24 + row++ * 94;
    nodes.push(node);
    for (const child of positioned) edges.push([node, child]);
    return node;
  }
  place(root);
  return {nodes, edges, width:Math.max(...nodes.map(n => n.x)) + 202, height:Math.max(400, row * 94 + 30)};
}

function connector([parent, child]) {
  const x1 = parent.x + 176, y1 = parent.y + 36, x2 = child.x, y2 = child.y + 36, mid = (x1 + x2) / 2;
  return `<path d="M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}" fill="none" stroke="${index.ancestors(state.selected).includes(child.id) ? '#8e6baa' : '#d6ccdf'}" stroke-width="1.5"/>`;
}

function renderTree() {
  const root = visibleTree(index, {root:state.root, mode:state.mode, expanded:state.expanded, collapsed:state.collapsed});
  diagram = layoutTree(root);
  const {width, height, nodes, edges} = diagram;
  $('tree-scroll').style.height = `${compact.matches ? 400 : Math.min(600, Math.max(490, height))}px`;
  $('tree-canvas').style.width = `${width * state.zoom}px`;
  $('tree-canvas').style.height = `${height * state.zoom}px`;
  $('tree-canvas').innerHTML = `<div style="position:absolute;width:${width}px;height:${height}px;transform:scale(${state.zoom});transform-origin:top left"><svg width="${width}" height="${height}" aria-hidden="true">${edges.map(connector).join('')}</svg>${nodes.map(node => `<button class="tree-card ${index.leafSet.has(node.id) ? 'is-leaf' : ''}" data-node="${escape(node.id)}" aria-pressed="${node.id === state.selected}" aria-label="${escape(name(node.id))}, ${index.leafSet.has(node.id) ? 'cell type' : `${leafCount(node.id)} descendant cell types`}" style="left:${node.x}px;top:${node.y}px;--node-color:${escape(color(node.id))}"><span class="tree-card-title">${swatch(node.id)}${escape(name(node.id))}</span><small>${index.leafSet.has(node.id) ? 'Leaf cell type' : `${leafCount(node.id)} cell types · ${node.children.length ? 'branch' : 'expand'}`}</small></button>`).join('')}</div>`;
  // A nested outline keeps every label readable on narrow screens.
  $('tree-canvas').classList.toggle('compact-tree', compact.matches);
  if (compact.matches) {
    const row = node => `<div class="compact-branch"><button class="tree-card ${index.leafSet.has(node.id) ? 'is-leaf' : ''}" data-node="${escape(node.id)}" aria-pressed="${node.id === state.selected}" aria-label="${escape(name(node.id))}, ${index.leafSet.has(node.id) ? 'cell type' : `${leafCount(node.id)} descendant cell types`}" style="--node-color:${escape(color(node.id))}"><span class="tree-card-title">${swatch(node.id)}${escape(name(node.id))}</span><small>${index.leafSet.has(node.id) ? 'Leaf cell type' : `${leafCount(node.id)} cell types`}</small></button>${node.children.length ? `<div class="compact-children">${node.children.map(row).join('')}</div>` : ''}</div>`;
    $('tree-canvas').style.width = '100%'; $('tree-canvas').style.height = 'auto'; $('tree-canvas').innerHTML = row(root);
  }
  for (const button of $('tree-canvas').querySelectorAll('[data-node]')) {
    const node = nodes.find(node => node.id === button.dataset.node);
    if (node.expandable) {
      button.setAttribute('aria-expanded',String(node.children.length > 0));
      button.querySelector('small').textContent = `${leafCount(node.id)} cell types · ${node.children.length ? 'collapse' : 'expand'}`;
    }
  }
  $('tree-summary').textContent = `${leafCount(state.root)} leaf types in branch · ${nodes.length} nodes shown`;
  $('zoom-label').textContent = `${Math.round(state.zoom * 100)}%`;
  $('zoom-out').disabled = state.zoom <= .6;
  $('zoom-in').disabled = state.zoom >= 1.4;
  $('branch-list').innerHTML = [index.root, ...taxonomy.cuts.broad].map(id => `<button data-branch="${escape(id)}" aria-pressed="${state.root === id}">${swatch(id)}<span>${id === index.root ? 'All cell types' : escape(name(id))}</span><span class="branch-count">${leafCount(id)}</span></button>`).join('');
  $('tree-breadcrumbs').innerHTML = index.ancestors(state.root).map((id, i) => `${i ? '<span aria-hidden="true">/</span>' : ''}<button data-crumb="${escape(id)}">${escape(name(id))}</button>`).join('');
  document.querySelectorAll('[data-cut]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.cut === state.mode)));
  renderInspector(); saveLocation();
}

function renderInspector() {
  const id = state.selected, children = index.children.get(id), leaf = index.leafSet.has(id), note = cellTeaching[id];
  const related = children.length ? children : index.children.get(taxonomy.parents[id]).filter(child => child !== id);
  const source = note && teachingSources[note.source];
  $('node-inspector').innerHTML = `<span class="inspector-kicker">${leaf ? 'Cell identity' : 'Hierarchy branch'}</span><h2>${escape(name(id))}</h2><p class="inspector-path">${index.ancestors(id).slice(0,-1).map(node => escape(name(node))).join(' / ') || 'The complete NuClass v15 hierarchy'}</p>${leaf ? `<p>${escape(note?.clues || 'A leaf identity in the frozen NuClass v15 taxonomy.')}</p>` : `<p>${id === index.root ? 'Every cell type in one connected hierarchy. Explore a branch to see how its identities relate.' : `This branch brings together ${leafCount(id)} leaf identities. Its posterior support is the sum of their probabilities.`}</p>`}<div class="inspector-metrics"><div><strong>${leafCount(id)}</strong><span>${leaf ? 'leaf identity' : 'leaf types'}</span></div><div><strong>${children.length}</strong><span>direct children</span></div></div>${note ? `<h3>Typical location</h3><p>${escape(note.location)}</p>${source ? `<a class="source-link" href="${escape(source.url)}" target="_blank" rel="noopener">Teaching reference</a>` : ''}` : ''}${related.length ? `<h3>${leaf ? 'Related cell types' : 'Direct children'}</h3><div class="node-links">${related.map(child => `<button data-related="${escape(child)}">${escape(name(child))}</button>`).join('')}</div>` : ''}<div class="inspector-actions">${children.length ? '<button class="button button-outline" id="focus-branch">Explore branch</button>' : '<button class="button button-outline" id="inspect-player">Try in node player</button>'}</div>`;
}

function saveSVG() {
  const lines = text => {
    const words = text.split(' '), result = [''];
    for (const word of words) {
      if ((result.at(-1) + ' ' + word).trim().length > 22 && result.at(-1)) result.push(word);
      else result[result.length - 1] = (result.at(-1) + ' ' + word).trim();
    }
    return result;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${diagram.width}" height="${diagram.height + 50}" viewBox="0 0 ${diagram.width} ${diagram.height + 50}"><rect width="100%" height="100%" fill="#fdfcfe"/><text x="24" y="28" font-family="sans-serif" font-size="16" fill="#513176">NuClass v15 · ${escape(name(state.root))} · ${state.mode} detail</text><g transform="translate(0,45)">${diagram.edges.map(connector).join('')}${diagram.nodes.map(node => `<g transform="translate(${node.x},${node.y})"><rect width="176" height="76" rx="9" fill="white" stroke="#d7cce2"/><circle cx="13" cy="23" r="4" fill="${escape(color(node.id))}"/><text x="24" y="27" font-family="sans-serif" font-size="13" fill="#241b32">${lines(name(node.id)).map((line, i) => `<tspan x="24" dy="${i ? 16 : 0}">${escape(line)}</tspan>`).join('')}</text><text x="24" y="65" font-family="sans-serif" font-size="11" fill="#756284">${leafCount(node.id)} leaf ${leafCount(node.id) === 1 ? 'type' : 'types'}</text></g>`).join('')}</g></svg>`;
  const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
  const a = document.createElement('a'); a.href = url; a.download = `NuClass-v15-${state.root}-${state.mode}.svg`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setPreset() {
  stopPlayer();
  const presets = {
    't-cells': {CD4_T:44, CD8_T:40, Treg:8, B:4, Plasma:2, NK:2},
    confident: {CD8_T:97, CD4_T:2, Treg:1},
    epithelial: {Airway_epithelium:36, Alveolar_epithelium:34, Carcinoma_or_other_epithelial:20, Endothelial:10},
  };
  const values = presets[$('preset').value];
  state.weights = taxonomy.leaves.map(id => values ? values[id] || 0 : 1);
  const best = state.weights.indexOf(Math.max(...state.weights));
  $('edit-leaf').value = taxonomy.leaves[best];
  $('threshold').value = '0'; $('player-resolution').value = 'fine'; syncWeight(); renderPlayer();
}

function syncWeight() {
  const value = state.weights[taxonomy.leaves.indexOf($('edit-leaf').value)];
  $('leaf-weight').value = value; $('weight-value').textContent = value.toFixed(1);
}

function renderPlayer() {
  const total = state.weights.reduce((sum, value) => sum + value, 0);
  const probabilities = state.weights.map(value => total > 0 ? value / total : 1 / state.weights.length);
  const threshold = Number($('threshold').value), mode = $('player-resolution').value;
  const result = resolvePosterior(index, probabilities, mode, threshold);
  $('threshold-value').textContent = threshold.toFixed(2);
  $('winner-label').textContent = name(result.winner); $('winner-prob').textContent = `${percent(result.masses[result.winner])} leaf probability`;
  $('resolved-label').textContent = result.resolved === index.root ? taxonomy.labels[index.root] : name(result.resolved);
  $('resolved-prob').textContent = `${percent(result.masses[result.resolved])} subtree support`;
  const path = index.ancestors(result.winner).reverse(), start = path.indexOf(result.path[0]), resolved = path.indexOf(result.resolved);
  $('decision-path').innerHTML = path.map((id, i) => `<div class="path-step ${i === resolved ? 'is-resolved' : ''} ${i < start ? 'is-skipped' : ''}"><strong>${escape(name(id))}</strong><span class="mass">${percent(result.masses[id])}</span><small>${i < start ? 'Below starting resolution' : i === resolved ? 'Selected · threshold met' : i < resolved ? 'Below threshold · move to parent' : 'Ancestor'}</small><small>${leafCount(id)} ${leafCount(id) === 1 ? 'leaf' : 'leaves'}</small><div class="mass-track" aria-hidden="true"><span style="width:${Math.min(100,result.masses[id]*100)}%"></span></div></div>`).join('');
  $('path-note').textContent = total === 0 ? 'All weights are zero; the simulation uses a uniform distribution.' : result.resolved === result.winner ? 'The winning leaf meets the threshold, so the cell keeps its fine identity.' : `The cell stays visible as ${result.resolved === index.root ? 'an unresolved cell type' : name(result.resolved)}. Its fine prediction is still ${name(result.winner)}.`;
  $('probability-sum').textContent = `Σ p = ${probabilities.reduce((sum,p) => sum+p,0).toFixed(2)}`;
  const ranked = taxonomy.leaves.map((id,i) => ({id,p:probabilities[i]})).sort((a,b) => b.p-a.p);
  $('probability-list').innerHTML = ranked.slice(0, state.showAll ? ranked.length : 8).map(({id,p}) => `<div class="probability-row" style="--node-color:${escape(color(id))}"><div><button data-probability="${escape(id)}">${escape(name(id))}</button><b>${percent(p)}</b></div><div class="mass-track" aria-hidden="true"><span style="width:${p*100}%"></span></div></div>`).join('');
  $('show-probabilities').textContent = state.showAll ? 'Show top 8' : `Show all ${taxonomy.leaves.length} cell types`;
}

function renderModel() {
  const source = manifest.provenance.sourceModel;
  $('model-content').innerHTML = `<div class="model-intro"><span class="eyebrow">NUCLASS v15</span><h2>A shared image encoder. A prediction at every supplied cell.</h2><p>H-optimus-0 is fully fine-tuned. Dense semantics and fine RGB detail are sampled at each supplied nuclear coordinate, combined with tile context and organ conditioning, then decoded into ${taxonomy.leaves.length} leaf identities.</p></div><div class="model-pipeline"><article class="model-card"><span class="eyebrow">IMAGE & QUERIES</span><h3>H&amp;E + cell coordinates</h3><p>512 × 512 RGB at 0.5 µm/px, supplied nuclear centers and organ identity. Each tile is encoded once for all its queries.</p></article><article class="model-card"><span class="eyebrow">SHARED FEATURES</span><h3>Semantics + local detail</h3><p>Four H0 taps (blocks 9, 19, 29, 39; zero-based) retain 1536 channels. A position-wise gate fuses them; a separate RGB branch provides 512-channel detail.</p></article><article class="model-card"><span class="eyebrow">CELL READOUT</span><h3>Coordinate sampling & FiLM</h3><p>Each query reads 1536-channel semantics, 512-channel detail and 1536-channel tile context. Projected features are combined and conditioned by organ FiLM.</p></article><article class="model-card"><span class="eyebrow">CONDITIONAL POSTERIOR</span><h3>14 routes · 16 groups · 47 leaves</h3><p>Route probability × within-route conditional probability × within-group leaf probability produces one coherent 47-class posterior. All leaf mass is retained.</p></article></div><dl class="model-facts"><div><dt>Model parameters</dt><dd>${model.parameters.toLocaleString('en-US')}</dd></div><div><dt>Completed training</dt><dd>${model.trainingCellRecords.toLocaleString('en-US')} cell records · 2 passes</dd></div><div><dt>Frozen checkpoint</dt><dd>Step ${source.step.toLocaleString('en-US')}</dd></div><div><dt>Inference inputs</dt><dd>H&amp;E, supplied coordinates, organ identity</dd></div><div><dt>Feature sampling grid</dt><dd>4 µm semantics · 2 µm detail<br>Feature spacing, not optical resolution</dd></div><div><dt>Checkpoint SHA-256</dt><dd><code>${escape(source.sha256)}</code></dd></div></dl><details class="method-note" open><summary>Classification hierarchy and probability factorization</summary><p>The atlas has ${taxonomy.nodes.length} nodes, ${taxonomy.leaves.length} leaf identities, ${taxonomy.cuts.lineage.length} display lineage groups and ${taxonomy.cuts.broad.length} broad groups. The model’s 14 routes and 16 conditional groups factorize probabilities; they are not additional cell types and are not the same as the atlas’s display cuts.</p><p>For a leaf l, p(l) = p(route(l)) × p(group(l) | route(l)) × p(l | group(l)). Each softmax is normalized within its own sibling set. A biological branch’s support is then computed by summing its descendant leaf probabilities.</p></details><details class="method-note"><summary>Training and interpretation</summary><p>The classification objective combines own-label allowed-set NLL (1.0), coarse-route NLL (0.25), and informative conditional NLL (0.25). Coarse labels remain allowed sets of leaves. RNA, protein and spatial transcriptomic auxiliary supervision is used during training; molecular measurements are not required at inference.</p><p>This checkpoint classifies supplied nuclear coordinates. Whole-cell segmentation is a separate model. The interactive node player uses editable output probabilities to demonstrate the slide viewer’s support rule; its threshold is not the model’s calibrated clinical confidence.</p><p>Architecture verified against the v15 source snapshot and training protocol, with the same frozen checkpoint as the slide explorer. <a href="nuclass-v15-model.json" target="_blank" rel="noopener">View architecture provenance</a>.</p></details>`;
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => showView(button.dataset.view));
    button.addEventListener('keydown', event => {
      const buttons = [...document.querySelectorAll('[data-view]')], current = buttons.indexOf(button);
      const next = event.key === 'ArrowRight' ? (current+1)%buttons.length : event.key === 'ArrowLeft' ? (current+buttons.length-1)%buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length-1 : null;
      if (next !== null) { event.preventDefault(); buttons[next].focus(); showView(buttons[next].dataset.view); }
    });
  });
  $('node-search').addEventListener('input', renderSearch);
  $('node-search').addEventListener('keydown', event => { if (event.key === 'Escape') { $('node-search').value = ''; renderSearch(); } });
  $('clear-search').onclick = () => { $('node-search').value = ''; renderSearch(); $('node-search').focus(); };
  $('search-results').onclick = event => { const button = event.target.closest('[data-result]'); if (button) selectNode(button.dataset.result, true); };
  $('branch-list').onclick = event => { const button = event.target.closest('[data-branch]'); if (button) focusBranch(button.dataset.branch); };
  $('tree-breadcrumbs').onclick = event => { const button = event.target.closest('[data-crumb]'); if (button) focusBranch(button.dataset.crumb); };
  $('tree-canvas').onclick = event => {
    const button = event.target.closest('[data-node]'); if (!button) return;
    const id = button.dataset.node, node = diagram.nodes.find(node => node.id === id);
    if (node.expandable) {
      if (node.children.length) { state.collapsed.add(id); state.expanded.delete(id); }
      else { state.collapsed.delete(id); state.expanded.add(id); }
    }
    selectNode(id);
    [...$('tree-canvas').querySelectorAll('[data-node]')].find(button => button.dataset.node === id)?.focus({preventScroll:true});
  };
  $('node-inspector').onclick = event => {
    const related = event.target.closest('[data-related]');
    if (related) selectNode(related.dataset.related, true);
    if (event.target.closest('#focus-branch')) focusBranch(state.selected);
    if (event.target.closest('#inspect-player')) { $('edit-leaf').value = state.selected; syncWeight(); showView('player'); $('edit-leaf').focus(); }
  };
  document.querySelectorAll('[data-cut]').forEach(button => button.onclick = () => { state.mode = button.dataset.cut; state.expanded.clear(); state.collapsed.clear(); renderTree(); });
  $('reset-tree').onclick = () => { Object.assign(state,{root:index.root,selected:index.root,mode:'broad',zoom:1}); state.expanded.clear(); state.collapsed.clear(); $('node-search').value = ''; renderSearch(); renderTree(); $('tree-scroll').scrollTo(0,0); };
  $('zoom-in').onclick = () => { state.zoom = Math.min(1.4, Math.round((state.zoom+.1)*10)/10); renderTree(); };
  $('zoom-out').onclick = () => { state.zoom = Math.max(.6, Math.round((state.zoom-.1)*10)/10); renderTree(); };
  $('export-tree').onclick = saveSVG;
  $('preset').onchange = setPreset;
  $('reset-player').onclick = setPreset;
  $('edit-leaf').onchange = syncWeight;
  $('leaf-weight').oninput = () => { state.weights[taxonomy.leaves.indexOf($('edit-leaf').value)] = Number($('leaf-weight').value); syncWeight(); renderPlayer(); };
  $('threshold').oninput = () => { stopPlayer(); renderPlayer(); };
  $('player-resolution').onchange = () => { stopPlayer(); renderPlayer(); };
  $('show-probabilities').onclick = () => { state.showAll = !state.showAll; renderPlayer(); };
  $('probability-list').onclick = event => { const button = event.target.closest('[data-probability]'); if (button) { $('edit-leaf').value = button.dataset.probability; syncWeight(); $('leaf-weight').focus(); } };
  $('play-threshold').onclick = () => {
    if (state.timer) { stopPlayer(); return; }
    if (Number($('threshold').value) >= .95) $('threshold').value = '0';
    $('play-threshold').textContent = 'Pause'; $('play-threshold').setAttribute('aria-pressed','true');
    renderPlayer();
    state.timer = setInterval(() => { $('threshold').value = Math.min(.95, Number($('threshold').value)+.05).toFixed(2); renderPlayer(); if (Number($('threshold').value) >= .95) stopPlayer(); }, 850);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayer(); });
  window.addEventListener('pagehide', stopPlayer);
  compact.addEventListener('change', renderTree);
}

async function start() {
  if (new URLSearchParams(location.search).get('embed') === '1') document.body.classList.add('embed');
  const responses = await Promise.all([fetch('nuclass-reviewer/data/manifest-v15.json'), fetch('nuclass-v15-model.json')]);
  if (responses.some(response => !response.ok)) throw Error('The v15 atlas data could not be loaded.');
  [manifest, model] = await Promise.all(responses.map(response => response.json()));
  if (manifest.version !== 15 || manifest.provenance.sourceModel.sha256 !== model.checkpointSHA256) throw Error('The model description does not match this v15 checkpoint.');
  taxonomy = manifest.taxonomy; index = indexTaxonomy(taxonomy);
  const params = new URLSearchParams(location.search);
  state.root = index.children.has(params.get('branch')) ? params.get('branch') : index.root;
  state.selected = index.children.has(params.get('node')) ? params.get('node') : state.root;
  state.mode = ['broad','lineage','fine'].includes(params.get('detail')) ? params.get('detail') : 'broad';
  state.view = params.get('view') || 'tree';
  if (!index.ancestors(state.selected).includes(state.root)) state.root = index.root;
  index.ancestors(state.selected).slice(0,-1).forEach(id => state.expanded.add(id));
  $('atlas-stats').innerHTML = [[taxonomy.leaves.length,'cell types'],[taxonomy.nodes.length,'tree nodes'],[taxonomy.cuts.lineage.length,'lineages']].map(([n,label]) => `<div><strong>${n}</strong><span>${label}</span></div>`).join('');
  document.querySelectorAll('[data-leaf-count]').forEach(span => span.textContent = taxonomy.leaves.length);
  $('edit-leaf').innerHTML = taxonomy.leaves.map(id => `<option value="${escape(id)}">${escape(name(id))}</option>`).join('');
  bindEvents(); setPreset(); renderModel(); renderTree(); showView(state.view);
  $('load-status').hidden = true; $('atlas-app').hidden = false;
  if (document.body.classList.contains('embed') && window.parent !== window) {
    let lastHeight = 0;
    new ResizeObserver(() => {
      const height = Math.ceil(document.querySelector('.atlas-main').getBoundingClientRect().height);
      if (height !== lastHeight) { lastHeight = height; parent.postMessage({type:'NUCLASS_ATLAS_HEIGHT',height}, location.origin); }
    }).observe(document.querySelector('.atlas-main'));
  }
}

start().catch(error => {
  console.error(error);
  $('load-status').innerHTML = `<p>${escape(error.message)} Please reload to try again.</p><button class="button button-outline" id="retry-atlas">Reload atlas</button>`;
  $('retry-atlas').onclick = () => location.reload();
});
