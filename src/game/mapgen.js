// src/game/mapgen.js
// Procedural map generation: a rounded island with forests and mountains,
// plus two starting city sites as far apart as possible.

import { TILE_TYPE } from '../config.js';
import { index, inBounds, manhattan, NEIGHBORS_8 } from '../core/grid.js';
import { createRng } from '../core/rng.js';

const MIN_LAND_TILES = 30;
const MAX_ATTEMPTS = 20;

export function generateMap(width, height, seed = Date.now()) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const result = tryGenerate(width, height, seed + attempt * 7919, false);
    if (result) return result;
  }
  // Fallback: force an all-land map so the game is always playable.
  return tryGenerate(width, height, seed, true);
}

function tryGenerate(width, height, seed, forceLand) {
  const rng = createRng(seed);
  const noise = makeNoise(rng, width, height, 3);
  const tiles = new Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = width > 1 ? (x / (width - 1)) * 2 - 1 : 0;
      const ny = height > 1 ? (y / (height - 1)) * 2 - 1 : 0;
      const dist = Math.sqrt(nx * nx + ny * ny) / Math.SQRT2; // 0..1
      const landScore = dist + (noise(x, y) - 0.5) * 0.6;

      let type;
      if (!forceLand && landScore > 0.58) {
        type = TILE_TYPE.WATER;
      } else {
        const roll = rng();
        if (roll < 0.16) type = TILE_TYPE.FOREST;
        else if (roll < 0.24) type = TILE_TYPE.MOUNTAIN;
        else type = TILE_TYPE.FIELD;
      }

      tiles[index(width, x, y)] = { x, y, type, cityId: null };
    }
  }

  const landTiles = tiles.filter((t) => t.type !== TILE_TYPE.WATER);
  if (!forceLand && landTiles.length < MIN_LAND_TILES) return null;

  const citySpots = findFarthestPair(landTiles);
  for (const spot of citySpots) {
    tiles[index(width, spot.x, spot.y)].type = TILE_TYPE.FIELD;
  }
  for (const spot of citySpots) {
    ensurePlayable(tiles, width, height, spot.x, spot.y);
  }

  return { tiles, citySpots };
}

function findFarthestPair(tiles) {
  let a = tiles[0];
  let b = tiles[tiles.length - 1];
  let best = -1;

  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      const d = manhattan(tiles[i], tiles[j]);
      if (d > best) {
        best = d;
        a = tiles[i];
        b = tiles[j];
      }
    }
  }
  return [a, b];
}

// A city needs a few walkable neighbours or it can never build anything.
function ensurePlayable(tiles, width, height, x, y) {
  const isWalkable = (tile) =>
    tile.type !== TILE_TYPE.WATER && tile.type !== TILE_TYPE.MOUNTAIN;

  let count = 0;
  for (const [dx, dy] of NEIGHBORS_8) {
    const nx = x + dx;
    const ny = y + dy;
    if (!inBounds(width, height, nx, ny)) continue;
    if (isWalkable(tiles[index(width, nx, ny)])) count++;
  }

  for (const [dx, dy] of NEIGHBORS_8) {
    if (count >= 4) break;
    const nx = x + dx;
    const ny = y + dy;
    if (!inBounds(width, height, nx, ny)) continue;
    const tile = tiles[index(width, nx, ny)];
    if (!isWalkable(tile)) {
      tile.type = TILE_TYPE.FIELD;
      count++;
    }
  }
}

// Bilinear-interpolated value noise on a coarse grid.
function makeNoise(rng, width, height, cellSize) {
  const cols = Math.ceil(width / cellSize) + 2;
  const rows = Math.ceil(height / cellSize) + 2;
  const grid = [];

  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) row.push(rng());
    grid.push(row);
  }

  return (x, y) => {
    const gx = x / cellSize;
    const gy = y / cellSize;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const tx = gx - x0;
    const ty = gy - y0;

    const a = grid[y0][x0];
    const b = grid[y0][x0 + 1];
    const c = grid[y0 + 1][x0];
    const d = grid[y0 + 1][x0 + 1];

    const top = a + (b - a) * tx;
    const bottom = c + (d - c) * tx;
    return top + (bottom - top) * ty;
  };
}