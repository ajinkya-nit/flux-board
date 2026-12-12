export const dimensions = node => ({
  width: node.width || node.measured?.width || (node.type === 'frame' ? 520 : 224),
  height: node.height || node.measured?.height || (node.type === 'frame' ? 320 : 220),
});

export function makeNode(type, position, data = {}) {
  const node = { id: crypto.randomUUID(), type, position, data: { text: '', ...data } };
  if (type === 'frame') Object.assign(node, { width: 520, height: 320, zIndex: -1 });
  return node;
}

export function groupNodes(nodes, selectedId) {
  let members = nodes.filter(n => n.selected && !n.parentId && n.type !== 'frame');
  if (!members.length) members = nodes.filter(n => n.id === selectedId && !n.parentId && n.type !== 'frame');
  if (!members.length) return nodes;
  const x = Math.min(...members.map(n => n.position.x)) - 24;
  const y = Math.min(...members.map(n => n.position.y)) - 56;
  const frame = makeNode('frame', { x, y }, { text: 'Frame' });
  frame.width = Math.max(...members.map(n => n.position.x + dimensions(n).width)) - x + 24;
  frame.height = Math.max(...members.map(n => n.position.y + dimensions(n).height)) - y + 24;
  return [frame, ...nodes.map(n => members.includes(n) ? {
    ...n, selected: false, parentId: frame.id, position: { x: n.position.x - x, y: n.position.y - y },
  } : n)];
}

export function releaseFrame(nodes, frame) {
  return nodes.filter(n => n.id !== frame.id).map(n => n.parentId === frame.id ? {
    ...n, parentId: undefined, hidden: false,
    position: { x: frame.position.x + n.position.x, y: frame.position.y + n.position.y },
  } : n);
}

// Lay out frames as units. Traverse every component, including cycles and isolated nodes.
export function arrangeNodes(nodes, edges, mode) {
  const roots = nodes.filter(n => !n.parentId);
  const byId = new Map(nodes.map(n => [n.id, n]));
  const children = new Map(roots.map(n => [n.id, new Set()]));
  const targets = new Set();
  for (const edge of edges) {
    const a = byId.get(edge.source), b = byId.get(edge.target);
    if (!a || !b) continue;
    const source = a.parentId || a.id, target = b.parentId || b.id;
    if (source === target) continue;
    children.get(source)?.add(target);
    targets.add(target);
  }
  const levels = [], seen = new Set();
  function visit(seed) {
    let queue = seed.filter(n => !seen.has(n.id)), depth = 0;
    queue.forEach(n => seen.add(n.id));
    while (queue.length) {
      (levels[depth] ||= []).push(...queue);
      const next = [];
      for (const n of queue) for (const id of children.get(n.id) || []) {
        if (seen.has(id)) continue;
        seen.add(id);
        next.push(byId.get(id));
      }
      queue = next;
      depth++;
    }
  }
  visit(roots.filter(n => !targets.has(n.id)));
  for (const n of roots) if (!seen.has(n.id)) visit([n]);
  const positions = new Map();
  const vertical = mode === 'tree';
  let main = 0;
  levels.forEach((level, depth) => {
    let cross = 0, extent = 0;
    const lanes = [0, 0];
    level.forEach((n, index) => {
      const {width, height} = dimensions(n);
      if (mode === 'mind' && depth > 0) {
        const lane = index % 2;
        positions.set(n.id, { x: lane ? -main - width : main, y: lanes[lane] });
        lanes[lane] += height + 60;
      } else {
        positions.set(n.id, vertical ? { x: cross, y: main } : { x: main, y: cross });
      }
      cross += (vertical ? width : height) + 60;
      extent = Math.max(extent, vertical ? height : width);
    });
    main += extent + 100;
  });
  return nodes.map(n => positions.has(n.id) ? { ...n, position: positions.get(n.id) } : n);
}
