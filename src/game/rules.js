// src/game/rules.js
// Read-only queries about the game state: who is where, what is reachable,
// and how much damage an attack would deal.

import { UNIT_TYPES, TILE_TYPE } from '../config.js';
import { index, inBounds, manhattan, NEIGHBORS_4 } from '../core/grid.js';

export function tileAt(state, x, y) {
  if (!inBounds(state.width, state.height, x, y)) return null;
  return state.tiles[index(state.width, x, y)];
}

export function unitAt(state, x, y) {
  for (const unit of state.units) {
    if (unit.x === x && unit.y === y) return unit;
  }
  return null;
}

export function cityAt(state, x, y) {
  for (const city of state.cities) {
    if (city.x === x && city.y === y) return city;
  }
  return null;
}

export function getUnit(state, id) {
  return state.units.find((unit) => unit.id === id) || null;
}

export function unitDef(unit) {
  return UNIT_TYPES[unit.type];
}

export function isPassable(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile) return false;
  return tile.type !== TILE_TYPE.WATER && tile.type !== TILE_TYPE.MOUNTAIN;
}

export function terrainBonus(state, x, y) {
  const tile = tileAt(state, x, y);
  if (!tile) return 0;
  return tile.type === TILE_TYPE.FOREST ? 1 : 0;
}

// Breadth-first search limited by the unit's movement points.
// Returns Map<tileIndex, movementCost>.
export function movementRange(state, unit) {
  const def = unitDef(unit);
  const reachable = new Map();
  const startIndex = index(state.width, unit.x, unit.y);
  reachable.set(startIndex, 0);

  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];

  while (queue.length) {
    const current = queue.shift();
    if (current.cost >= def.move) continue;

    for (const [dx, dy] of NEIGHBORS_4) {
      const nx = current.x + dx;
      const ny = current.y + dy;

      if (!isPassable(state, nx, ny)) continue;
      if (unitAt(state, nx, ny)) continue; // units block movement

      const cost = current.cost + 1;
      const id = index(state.width, nx, ny);
      const known = reachable.get(id);
      if (known !== undefined && known <= cost) continue;

      reachable.set(id, cost);
      queue.push({ x: nx, y: ny, cost });
    }
  }

  reachable.delete(startIndex); // staying put is not a "move"
  return reachable;
}

export function attackTargets(state, unit) {
  const def = unitDef(unit);
  const targets = [];
  for (const other of state.units) {
    if (other.owner === unit.owner) continue;
    if (manhattan(unit, other) <= def.range) targets.push(other);
  }
  return targets;
}

// Damage formula: attack * (attack / (attack + defence)) * 2, rounded.
export function calcDamage(state, attacker, defender) {
  const atk = unitDef(attacker).attack;
  const def = unitDef(defender).defence + terrainBonus(state, defender.x, defender.y);
  return Math.max(1, Math.round(((atk * atk) / (atk + def)) * 2));
}

// Every tile within Chebyshev distance 1 of a city belongs to that city's owner.
export function computeTerritory(state) {
  const territory = new Map();

  for (const city of state.cities) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = city.x + dx;
        const y = city.y + dy;
        if (!inBounds(state.width, state.height, x, y)) continue;
        territory.set(index(state.width, x, y), city.owner);
      }
    }
  }

  return territory;
}