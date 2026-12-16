// Scene builder: one seeded harbor, drawn twice. The right-hand twin is
// the left picture after a handful of honest mutations — a buoy lifted
// out, a crate added, a window lit, a sail repainted — so every one of
// the 60 harbors is a real spot-the-difference, never a stored image.
import { makeRng, between, whole, choose } from './rng.js';
import { DIFFS_PER_COAST, RELIC_TOTAL } from './tuning.js';

export const PANEL_W = 576;
export const PANEL_H = 452;

const SAIL_COLOURS = ['#ff5964', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ff9e00'];
const FLAG_COLOURS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff8500'];
const HULL_COLOURS = ['#8d5a2b', '#5e503f', '#7f5539', '#3d405b'];

export function harborName(index) {
  const heads = ['Salt', 'Amber', 'Gull', 'Lantern', 'Anchor',
    'Coral', 'Mist', 'Pearl', 'Tide', 'Ember'];
  const tails = ['wick', 'haven', 'port', 'mouth', 'reach',
    'bay', 'ford', 'cliff', 'marsh', 'gate'];
  return heads[index % 10] + tails[Math.floor(index / 10) % 10];
}

// The untouched picture, laid out in four depth bands: sky, rooftops,
// quay, water. Object y doubles as paint order (back to front).
function paintBasePicture(r, coast) {
  const things = [];
  const add = (kind, x, y, extra = {}) => things.push({ kind, x, y, ...extra });

  add('sun', between(r, 70, 150), between(r, 52, 76));
  add('cloud', between(r, 300, 430), between(r, 46, 80), { s: between(r, 0.8, 1.3) });
  add('cloud', between(r, 150, 240), between(r, 84, 108), { s: between(r, 0.6, 0.95) });
  for (let i = 0; i < 4; i++) {
    add('gull', between(r, 60, 516), between(r, 44, 96), { s: between(r, 0.7, 1.2) });
  }

  const houseCount = 6 + coast;
  for (let i = 0; i < houseCount; i++) {
    const spread = houseCount > 1 ? i / (houseCount - 1) : 0.5;
    add('house', 46 + spread * (PANEL_W - 110) + between(r, -8, 8), between(r, 132, 158), {
      w: between(r, 42, 56), h: between(r, 52, 78),
      lit: r() < 0.35, awning: r() < 0.6, chimney: r() < 0.7,
      door: choose(r, SAIL_COLOURS),
    });
  }
  add('lighthouse', between(r, 500, 540), 196, { lit: true, stripes: whole(r, 3, 4) });
  add('tree', between(r, 24, 60), 196, { s: between(r, 0.8, 1.15) });
  add('tree', between(r, 452, 486), 190, { s: between(r, 0.7, 1) });

  for (let i = 0; i < 5; i++) {
    add('lamp', 60 + i * 112 + between(r, -10, 10), 252, { lit: r() < 0.5 });
  }
  for (let i = 0; i < 6; i++) {
    add(choose(r, ['crate', 'barrel', 'cart']),
      between(r, 40, 536), between(r, 262, 292), { c: choose(r, SAIL_COLOURS) });
  }
  add('sign', between(r, 120, 200), 246, { c: choose(r, FLAG_COLOURS) });
  add('flagpole', between(r, 300, 380), 238, { c: choose(r, FLAG_COLOURS) });

  for (let i = 0; i < 4; i++) {
    add('boat', 76 + i * 138 + between(r, -18, 18), between(r, 378, 414), {
      sail: choose(r, SAIL_COLOURS), hull: choose(r, HULL_COLOURS), flip: r() < 0.5,
    });
  }
  for (let i = 0; i < 6; i++) {
    add('buoy', between(r, 36, 540), between(r, 348, 430),
      { c: choose(r, ['#ff5964', '#ffd166', '#06d6a0']) });
  }
  return things;
}

// Each mutation knows which object kinds it can touch, how to change the
// twin, and what the floating label says when the player finds it.
// Returning null means "not applicable here, draw again".
const MUTATIONS = [
  {
    kinds: ['buoy', 'crate', 'barrel', 'gull', 'lamp', 'tree'],
    apply(r, twin, thing) {
      thing.gone = true;
      return { label: 'MISSING ' + thing.kind.toUpperCase(), x: thing.x, y: thing.y - 14 };
    },
  },
  {
    kinds: ['crate', 'barrel', 'buoy'],
    apply(r, twin, thing) {
      const extra = { kind: thing.kind, x: thing.x + between(r, 34, 58),
        y: thing.y + between(r, -6, 10), c: choose(r, SAIL_COLOURS) };
      twin.push(extra);
      return { label: 'EXTRA ' + thing.kind.toUpperCase(), x: extra.x, y: extra.y - 14 };
    },
  },
  {
    kinds: ['boat', 'buoy', 'flagpole', 'sign'],
    apply(r, twin, thing) {
      const key = thing.kind === 'boat' ? 'sail' : 'c';
      thing[key] = choose(r, SAIL_COLOURS.filter((c) => c !== thing[key]));
      const what = thing.kind === 'boat' ? 'SAIL' : thing.kind.toUpperCase();
      return { label: 'REPAINTED ' + what, x: thing.x, y: thing.y - 14 };
    },
  },
  {
    kinds: ['house', 'lamp'],
    apply(r, twin, thing) {
      thing.lit = !thing.lit;
      return { label: thing.lit ? 'LIT WINDOW' : 'DARK WINDOW', x: thing.x, y: thing.y - 14 };
    },
  },
  {
    kinds: ['house'],
    apply(r, twin, thing) {
      if (!thing.awning) return null;
      thing.awning = false;
      return { label: 'AWNING GONE', x: thing.x, y: thing.y - 14 };
    },
  },
  {
    kinds: ['boat', 'cart', 'buoy'],
    apply(r, twin, thing) {
      thing.x += between(r, 30, 52) * (r() < 0.5 ? -1 : 1);
      return { label: 'MOVED ' + thing.kind.toUpperCase(), x: thing.x, y: thing.y - 14 };
    },
  },
];

export function buildHarbor(index, seedBase = 20261216) {
  const coast = Math.min(5, Math.floor(index / 10));
  const r = makeRng(seedBase + index * 7919);
  const before = paintBasePicture(r, coast);
  const after = JSON.parse(JSON.stringify(before));

  const wanted = DIFFS_PER_COAST[coast];
  const diffs = [];
  const touched = new Set();
  let guard = 0;
  while (diffs.length < wanted && guard++ < 600) {
    const mutation = choose(r, MUTATIONS);
    const pool = after
      .map((thing, i) => ({ thing, i }))
      .filter(({ thing, i }) => mutation.kinds.includes(thing.kind) && !touched.has(i));
    if (pool.length === 0) continue;
    const { thing, i } = choose(r, pool);
    const outcome = mutation.apply(r, after, thing);
    if (!outcome) continue;
    touched.add(i);
    diffs.push({
      id: diffs.length, label: outcome.label, x: outcome.x, y: outcome.y,
      radius: 30, found: false,
    });
  }

  // Relics sleep on the harbor floor under numbered tide rows; draining
  // the sea down to a row is what uncovers them.
  const clues = [];
  for (let i = 0; i < 6; i++) {
    clues.push({
      x: between(r, 50, 526), y: between(r, 330, 432),
      row: whole(r, 1, 8), relic: (index * 6 + i) % RELIC_TOTAL, taken: false,
    });
  }

  return { index, coast, name: harborName(index), before, after, diffs, clues };
}
