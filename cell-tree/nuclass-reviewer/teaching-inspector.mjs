import {cellTeaching, teachingSources, tlsTeaching} from './teaching-content.mjs?v=1';

const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);
const format = (number, places = 0) => number.toLocaleString('en-US', {maximumFractionDigits: places});

function teachingNotes(note, heading) {
  if (!note) return '';
  const source = teachingSources[note.source];
  return `<dl class="teaching-notes"><dt>${heading}</dt><dd>${escape(note.clues)}</dd><dt>Typical location</dt><dd>${escape(note.location)}</dd></dl>
    <a class="teaching-source" href="${escape(source.url)}" title="${escape(source.title)}" target="_blank" rel="noopener">Teaching reference</a>`;
}

export function cellLesson(taxonomy, predicted, displayed = predicted, guideOnly = false) {
  if (!predicted) return '<h3 class="cell-name">Unlinked cell</h3><p class="cell-meta">A predicted boundary is available for this cell.</p>';
  const label = id => taxonomy.labels[id] || id;
  const ancestors = [];
  for (let node = taxonomy.parents[displayed]; node && node !== 'All'; node = taxonomy.parents[node]) {
    ancestors.unshift(label(node));
  }
  const lineage = ancestors.length ? `<p class="inspector-lineage" aria-label="Ontology parent path">${ancestors.map(node => `<span>${escape(node)}</span>`).join('')}</p>` : '';
  const rollup = displayed === predicted ? '' : `<p class="cell-meta">Fine prediction · ${escape(label(predicted))}</p>`;
  return `<span class="inspector-badge">${guideOnly ? 'Cell type guide' : 'Predicted cell type'}</span><h3 class="cell-name">${escape(label(displayed))}</h3>${lineage}${rollup}${teachingNotes(cellTeaching[displayed], 'What to look for in H&amp;E')}`;
}

export function tlsLesson(region, taxonomy) {
  if (region.control) return `<span class="inspector-badge">Comparison region</span><h3 class="cell-name">${escape(region.label)}</h3>`;
  const stage = region.science?.stage;
  const note = tlsTeaching[stage] || tlsTeaching.Unassigned;
  const metrics = region.metrics;
  const plasma = metrics?.native47_counts?.[taxonomy.leaves.indexOf('Plasma')];
  const composition = [metrics?.T, metrics?.B, plasma, metrics?.nuclei - metrics?.T - metrics?.B - plasma];
  const groups = ['T cells', 'B cells', 'Plasma cells', 'Other'];
  const colors = ['#6958a4', '#c7688c', '#398787', '#c6bacf'];
  const breakdown = composition.every(count => Number.isFinite(count) && count >= 0) && metrics.nuclei > 0
    ? '<div class="measurements"><h4>Predicted composition</h4><div class="comp-bar" aria-hidden="true">' + composition.map((count, i) => `<span style="flex:${count};background:${colors[i]}"></span>`).join('') + '</div><div class="comp-labels">' + composition.map((count, i) => `<span><i style="background:${colors[i]}" aria-hidden="true"></i>${groups[i]} ${format(100 * count / metrics.nuclei)}%</span>`).join('') + '</div></div>'
    : '';
  const cropNote = region.science?.stable === false ? '<p class="subtle">Stage prediction varies with crop.</p>' : '';
  const caption = `${escape(region.id.replace('_', ' '))}${region.composition_type ? ' · ' + escape(region.composition_type) : ''}`;
  return `<span class="inspector-badge">Predicted TLS stage${['E','P','S'].includes(stage) ? ' · ' + stage : ''}</span><h3 class="cell-name">${escape(note.title)}</h3><p class="cell-meta">${caption}</p>${teachingNotes(note, 'Typical organization')}${breakdown}${cropNote}`;
}

// Frozen examples have one linked nucleus and no cell-contour holes.
// TLS examples are crop-stable examples from the shipped continuous boundaries.
export const guidedExamples = {
  S07: {
    cells: [
      {id:'125895170', name:'CD8 T cell', xy:[61696,19164]},
      {id:'187695348', name:'B cell', xy:[44850,55962]},
      {id:'175243605', name:'Macrophage', xy:[61558,49430]},
    ],
    tls: [
      {id:'S07_C050', name:'Early TLS'},
      {id:'S07_C068', name:'Primary follicle-like TLS'},
      {id:'S07_C047', name:'Secondary follicle-like TLS'},
    ],
  },
  S03: {
    cells: [
      {id:'61538663', name:'CD8 T cell', xy:[16248,13622]},
      {id:'41156982', name:'B cell', xy:[25906,8938]},
      {id:'35586595', name:'Plasma cell', xy:[17790,7792]},
    ],
    tls: [
      {id:'S03_C035', name:'Early TLS'},
      {id:'S03_C002', name:'Primary follicle-like TLS'},
      {id:'S03_C018', name:'Secondary follicle-like TLS'},
    ],
  },
};
