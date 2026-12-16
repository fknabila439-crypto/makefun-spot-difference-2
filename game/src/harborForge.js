// Harbor forge: builds one seeded isometric harbor diorama and its mutated
// twin. Differences are real scene mutations (removed buoy, extra crate, lit
// window, recolored sail...) so all 60 harbors are playable, not pictures.
import { rng, pick, range, int, shuffle } from './seededRandom.js';
import { DIFFS_BY_TIER, RELICS } from './tideConfig.js';

export const PANEL_W = 576, PANEL_H = 452;
const SAILS = ['#ff5964', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ff9e00'];
const FLAGS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff8500'];

export function harborName(i) {
  const a = ['Salt','Amber','Gull','Lantern','Anchor','Coral','Mist','Pearl','Tide','Ember'];
  const b = ['wick','haven','port','mouth','reach','bay','ford','cliff','marsh','gate'];
  return a[i % 10] + b[Math.floor(i / 10) % 10];
}

function baseScene(r, tier) {
  const objs = [];
  // back row: houses + lighthouse
  const houses = 6 + tier;
  for (let i = 0; i < houses; i++) {
    objs.push({ type:'house', x: 46 + i * (PANEL_W - 110) / Math.max(1, houses - 1) + range(r,-8,8),
      y: range(r, 132, 158), w: range(r, 42, 56), h: range(r, 52, 78),
      lit: r() < 0.35, awning: r() < 0.6, chimney: r() < 0.7, door: pick(r, SAILS) });
  }
  objs.push({ type:'lighthouse', x: range(r, 500, 540), y: 196, lit: true, stripes: int(r, 3, 4) });
  objs.push({ type:'tree', x: range(r, 24, 60), y: 196, s: range(r, .8, 1.15) });
  objs.push({ type:'tree', x: range(r, 452, 486), y: 190, s: range(r, .7, 1) });
  // quay row
  for (let i = 0; i < 5; i++) objs.push({ type:'lamp', x: 60 + i * 112 + range(r,-10,10), y: 252, lit: r() < 0.5 });
  for (let i = 0; i < 6; i++) objs.push({ type: pick(r,['crate','barrel','cart']), x: range(r, 40, 536), y: range(r, 262, 292), c: pick(r, SAILS) });
  objs.push({ type:'sign', x: range(r, 120, 200), y: 246, c: pick(r, FLAGS) });
  objs.push({ type:'flagpole', x: range(r, 300, 380), y: 238, c: pick(r, FLAGS) });
  // water row: boats + buoys
  for (let i = 0; i < 4; i++) objs.push({ type:'boat', x: 76 + i * 138 + range(r,-18,18), y: range(r, 378, 414),
    sail: pick(r, SAILS), hull: pick(r, ['#8d5a2b','#5e503f','#7f5539','#3d405b']), flip: r() < 0.5 });
  for (let i = 0; i < 6; i++) objs.push({ type:'buoy', x: range(r, 36, 540), y: range(r, 348, 430), c: pick(r, ['#ff5964','#ffd166','#06d6a0']) });
  for (let i = 0; i < 4; i++) objs.push({ type:'gull', x: range(r, 60, 516), y: range(r, 44, 96), s: range(r, .7, 1.2) });
  objs.push({ type:'sun', x: range(r, 70, 150), y: range(r, 52, 76) });
  objs.push({ type:'cloud', x: range(r, 300, 430), y: range(r, 46, 80), s: range(r, .8, 1.3) });
  objs.push({ type:'cloud', x: range(r, 150, 240), y: range(r, 84, 108), s: range(r, .6, .95) });
  return objs;
}

const MUTATIONS = [
  { kind:'remove', label:o => 'MISSING ' + o.type.toUpperCase(), types:['buoy','crate','barrel','gull','lamp','tree'] },
  { kind:'add',    label:o => 'EXTRA ' + o.type.toUpperCase(),   types:['crate','barrel','buoy'] },
  { kind:'recolor',label:o => 'REPAINTED ' + (o.type==='boat'?'SAIL':o.type.toUpperCase()), types:['boat','buoy','flagpole','sign'] },
  { kind:'lit',    label:() => 'LIT WINDOW', types:['house','lamp'] },
  { kind:'awning', label:() => 'AWNING GONE', types:['house'] },
  { kind:'move',   label:o => 'MOVED ' + o.type.toUpperCase(), types:['boat','cart','buoy'] },
];

export function buildHarbor(index, seedBase = 20261215) {
  const tier = Math.min(5, Math.floor(index / 10));
  const r = rng(seedBase + index * 7919);
  const left = baseScene(r, tier);
  const right = JSON.parse(JSON.stringify(left));
  const want = DIFFS_BY_TIER[tier];
  const diffs = [];
  const used = new Set();
  let guard = 0;
  while (diffs.length < want && guard++ < 400) {
    const m = pick(r, MUTATIONS);
    const candidates = right.map((o, i) => [o, i]).filter(([o, i]) => m.types.includes(o.type) && !used.has(i));
    if (!candidates.length) continue;
    const [obj, idx] = pick(r, candidates);
    used.add(idx);
    const d = { id: diffs.length, kind: m.kind, label: m.label(obj), x: obj.x, y: obj.y - 14, r: 30, found: false, row: Math.min(8, Math.floor(obj.y / 56)) };
    if (m.kind === 'remove') { obj.gone = true; }
    if (m.kind === 'add') { right.push({ type: obj.type, x: obj.x + range(r, 34, 58), y: obj.y + range(r, -6, 10), c: pick(r, SAILS) }); d.x = right[right.length-1].x; d.y = right[right.length-1].y - 14; }
    if (m.kind === 'recolor') { const k = obj.type === 'boat' ? 'sail' : 'c'; obj[k] = pick(r, SAILS.filter(c => c !== obj[k])); }
    if (m.kind === 'lit') { obj.lit = !obj.lit; d.label = obj.lit ? 'LIT WINDOW' : 'DARK WINDOW'; }
    if (m.kind === 'awning') { if (!obj.awning) { used.delete(idx); continue; } obj.awning = false; }
    if (m.kind === 'move') { obj.x += range(r, 30, 52) * (r() < .5 ? -1 : 1); d.x = obj.x; }
    diffs.push(d);
  }
  // drowned clues: relics hidden under tide rows, revealed as sea drains
  const clues = [];
  for (let i = 0; i < 6; i++) clues.push({ x: range(r, 50, 526), y: range(r, 330, 432), row: int(r, 1, 8),
    relic: (index * 6 + i) % RELICS, taken: false });
  return { index, tier, name: harborName(index), left, right, diffs, clues };
}
