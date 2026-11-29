import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {indexTaxonomy, visibleTree, searchNodes, resolvePosterior, subtreeMasses} from '../cell-tree/nuclass-taxonomy.mjs';
import {makeResolutionTable, resolveCells} from '../cell-tree/nuclass-reviewer/resolution.mjs';

const manifest = JSON.parse(readFileSync(new URL('../cell-tree/nuclass-reviewer/data/manifest-v15.json', import.meta.url)));
const model = JSON.parse(readFileSync(new URL('../cell-tree/nuclass-v15-model.json', import.meta.url)));
const taxonomy = manifest.taxonomy, index = indexTaxonomy(taxonomy);
assert.equal(manifest.provenance.sourceModel.sha256, model.checkpointSHA256);
assert.equal(manifest.provenance.sourceModel.step, model.checkpointStep);
assert.equal(taxonomy.leaves.length, 47);
assert.equal(taxonomy.nodes.length, 63);
const terminals = tree => tree.children.length ? tree.children.flatMap(terminals) : [tree.id];
for (const mode of ['broad','lineage','fine']) {
  assert.deepEqual(new Set(terminals(visibleTree(index,{mode}))), new Set(taxonomy.cuts[mode]));
}
assert.equal(terminals(visibleTree(index,{mode:'fine',root:'Epithelial'})).length, 14);
assert.deepEqual(terminals(visibleTree(index,{mode:'fine',root:'T_cell',collapsed:new Set(['T_cell'])})),['T_cell']);
assert.equal(terminals(visibleTree(index,{mode:'broad',root:'Lymphoid',expanded:new Set(['Lymphoid'])})).length,6);
assert.deepEqual(searchNodes(index,'plasma'), ['Plasma','pDC','B_lineage']);
assert.deepEqual(searchNodes(index,'cd8'), ['CD8_T']);
assert.deepEqual(searchNodes(index,'not-a-cell'), []);
assert.deepEqual(searchNodes(index,'glia','Lymphoid'), []);

const p = taxonomy.leaves.map(id => ({CD4_T:.44,CD8_T:.40,Treg:.08,B:.04,Plasma:.02,NK:.02}[id] || 0));
const mass = subtreeMasses(index,p);
assert.ok(Math.abs(mass.T_cell-.92)<1e-12);
assert.ok(Math.abs(mass.Lymphoid-1)<1e-12);
assert.equal(resolvePosterior(index,p,'fine',0).resolved,'CD4_T');
assert.equal(resolvePosterior(index,p,'fine',.44).resolved,'CD4_T');
assert.equal(resolvePosterior(index,p,'fine',.45).resolved,'T_cell');
assert.equal(resolvePosterior(index,p,'fine',.95).resolved,'Lymphoid');
assert.equal(resolvePosterior(index,p,'broad',0).resolved,'Lymphoid');
assert.throws(()=>indexTaxonomy({...taxonomy,parents:{...taxonomy.parents,Immune:'T_cell'}}));
assert.throws(()=>resolvePosterior(index,p,'fine',NaN));

// Independently compare the interactive rule to the shipped support-byte resolver
// for every winning leaf and all 60 resolution / threshold settings.
const table = makeResolutionTable(taxonomy);
let checked = 0;
taxonomy.leaves.forEach((leaf, li) => {
  const probs = taxonomy.leaves.map((_, i) => i===li ? .37 : .63/(taxonomy.leaves.length-1));
  const masses = subtreeMasses(index,probs);
  const support = new Uint8Array(table.slots).fill(19);
  taxonomy.paths.fine[li].forEach((id,j) => {
    support[j] = id===index.root ? 19 : Array.from({length:20},(_,i)=>i).filter(step=>masses[id]>=step/20).at(-1);
  });
  for (const mode of ['fine','lineage','broad']) for (let step=0;step<20;step++) {
    const actual = resolvePosterior(index,probs,mode,step/20);
    const production = taxonomy.nodes[resolveCells(Uint8Array.of(li),support,table,mode,step)[0]];
    assert.equal(actual.resolved,production,`${leaf} ${mode} ${step}`); checked++;
  }
});
console.log(`PASS: 47 leaves / 63 nodes, all three display cuts, search, subtree conservation and threshold boundaries; ${checked} decisions match the production resolver.`);
