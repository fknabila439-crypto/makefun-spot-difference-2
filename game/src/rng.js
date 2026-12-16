// Deterministic dice for LOWTIDE. One seed per harbor rebuilds the exact
// same twin pictures, the same differences and the same buried relics, so
// a harbor is a puzzle you can revisit — not a dice roll you lose.
export function makeRng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (r, lo, hi) => lo + r() * (hi - lo);
export const whole = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
export const choose = (r, list) => list[Math.floor(r() * list.length)];

export function shuffled(r, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}
