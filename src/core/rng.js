// src/core/rng.js
// Small deterministic random number generator (linear congruential).
// Seeds let us reproduce the same map.

export function createRng(seed = Date.now()) {
  let state = seed >>> 0;
  return function rng() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}