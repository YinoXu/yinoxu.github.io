// The explorer and player use the same frozen taxonomy as the v15 slide viewer.
export function indexTaxonomy(taxonomy) {
  const {nodes, leaves, parents, members, cuts, paths} = taxonomy;
  if (!nodes?.length || !leaves?.length || new Set(nodes).size !== nodes.length || new Set(leaves).size !== leaves.length) throw Error('Invalid taxonomy nodes.');
  const children = new Map(nodes.map(id => [id, []]));
  const roots = nodes.filter(id => parents[id] === null);
  if (roots.length !== 1) throw Error('The taxonomy must have one root.');
  for (const id of nodes) {
    if (parents[id] !== null) {
      if (!children.has(parents[id])) throw Error(`Missing parent for ${id}.`);
      children.get(parents[id]).push(id);
    }
  }
  const ancestors = id => {
    const path = [], seen = new Set();
    while (id != null) {
      if (!children.has(id) || seen.has(id)) throw Error('Invalid taxonomy path.');
      seen.add(id); path.unshift(id); id = parents[id];
    }
    return path;
  };
  nodes.forEach(ancestors);
  const leafSet = new Set(leaves);
  if (nodes.some(id => leafSet.has(id) !== (children.get(id).length === 0))) throw Error('Leaf list does not match the tree.');
  for (const id of nodes) {
    const expected = leaves.flatMap((leaf, i) => ancestors(leaf).includes(id) ? [i] : []);
    if (JSON.stringify(expected) !== JSON.stringify(members[id])) throw Error(`Invalid subtree members: ${id}.`);
  }
  for (const mode of ['broad', 'lineage', 'fine']) {
    if (!cuts[mode]?.length || cuts[mode].some(id => !children.has(id))) throw Error('Invalid taxonomy cut.');
    leaves.forEach((id, i) => {
      const path = ancestors(id).reverse();
      const start = path.findIndex(node => cuts[mode].includes(node));
      if (start < 0 || JSON.stringify(path.slice(start)) !== JSON.stringify(paths[mode][i])) throw Error('Invalid resolution path.');
    });
  }
  // Follow the viewer's group order, keeping related branches adjacent.
  const ranks = leaves.map((id, i) => [cuts.broad.indexOf(paths.broad[i][0]), cuts.lineage.indexOf(paths.lineage[i][0]), i]);
  const compare = (a,b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2];
  const rank = id => members[id].map(i => ranks[i]).sort(compare)[0];
  children.forEach(ids => ids.sort((a,b) => compare(rank(a),rank(b))));
  return {taxonomy, children, ancestors, leafSet, root: roots[0]};
}

export function visibleTree(index, {root = index.root, mode = 'broad', expanded = new Set(), collapsed = new Set()} = {}) {
  const cut = new Set(index.taxonomy.cuts[mode]);
  function visit(id, depth) {
    const children = index.children.get(id);
    const stopped = collapsed.has(id) || (cut.has(id) && !expanded.has(id));
    return {id, depth, expandable: !!children.length, children: stopped ? [] : children.map(child => visit(child, depth + 1))};
  }
  if (!index.children.has(root)) throw Error('Unknown branch.');
  return visit(root, 0);
}

export function searchNodes(index, query, root = index.root) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return index.taxonomy.nodes.filter(id => index.ancestors(id).includes(root) && terms.every(term => `${id} ${index.taxonomy.labels[id] || ''}`.toLowerCase().includes(term)));
}

export function subtreeMasses(index, probabilities) {
  if (probabilities.length !== index.taxonomy.leaves.length || probabilities.some(p => !Number.isFinite(p) || p < 0)) throw Error('Invalid leaf posterior.');
  return Object.fromEntries(index.taxonomy.nodes.map(id => [id, index.taxonomy.members[id].reduce((sum, i) => sum + probabilities[i], 0)]));
}

// Follow the winning leaf's original path, as resolution.mjs does in the viewer.
export function resolvePosterior(index, probabilities, mode, threshold) {
  if (!index.taxonomy.paths[mode] || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) throw Error('Invalid resolution.');
  const masses = subtreeMasses(index, probabilities);
  const winner = probabilities.reduce((best, p, i) => p > probabilities[best] ? i : best, 0);
  const path = index.taxonomy.paths[mode][winner];
  const resolved = path.find(id => masses[id] >= threshold || id === index.root);
  return {winner: index.taxonomy.leaves[winner], resolved, masses, path};
}
