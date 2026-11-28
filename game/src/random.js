// A tiny seeded random number generator (mulberry32) so the world, the
// screenshot scenes and the autopilot all replay the same way from one seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from the given rng. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one item from an array using the given rng. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
