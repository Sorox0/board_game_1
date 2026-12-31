// src/core/grid.js
// Pure helpers for working with the rectangular tile grid.

export function index(width, x, y) {
  return y * width + x;
}

export function inBounds(width, height, x, y) {
  return x >= 0 && y >= 0 && x < width && y < height;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function chebyshev(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

export const NEIGHBORS_4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export const NEIGHBORS_8 = [
  ...NEIGHBORS_4,
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];