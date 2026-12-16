// Deterministic PRNG so every harbor, difference set and screenshot staging
// is reproducible from its seed — 60 harbors, all real, none hand-placed.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
export function range(r, a, b) { return a + r() * (b - a); }
export function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
export function shuffle(r, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
