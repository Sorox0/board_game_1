// src/core/util.js
// Tiny shared utilities (timing, colour maths, hashing).

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const value = parseInt(clean, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function hexToRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function shadeColor(hex, factor) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v) => clamp(Math.round(v * factor), 0, 255);
  return `rgb(${channel(r)}, ${channel(g)}, ${channel(b)})`;
}

// Stable pseudo-random value in [0, 1] derived from a tile coordinate.
// Used for subtle per-tile colour variation so the map isn't flat.
export function hash2d(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}