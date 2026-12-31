// src/game/ai.js
// A straightforward opponent: train what it can afford, attack when possible,
// then march toward the nearest enemy city.

import { UNIT_TYPES, MAX_AI_UNITS } from '../config.js';
import { sleep } from '../core/util.js';
import { manhattan } from '../core/grid.js';
import { attackTargets, movementRange, calcDamage } from './rules.js';
import { attack, moveUnit, trainUnit } from './actions.js';

export async function runAITurn(state, render) {
  const player = state.players[state.currentPlayer];
  const myCities = state.cities.filter((city) => city.owner === player.id);
  const enemyCities = state.cities.filter((city) => city.owner !== player.id);

  // --- 1. Spend stars on new troops -------------------------------------
  for (const city of myCities) {
    if (state.status !== 'playing') break;

    const myUnitCount = state.units.filter((unit) => unit.owner === player.id).length;
    if (myUnitCount >= MAX_AI_UNITS) break;

    const wantsArcher =
      player.stars >= UNIT_TYPES.archer.cost && myUnitCount % 3 === 2;
    const typeId = wantsArcher ? 'archer' : 'warrior';

    const result = trainUnit(state, city, typeId);
    if (result.ok) {
      render();
      await sleep(220);
    }
  }

  // --- 2. Act with every existing unit ----------------------------------
  const actingUnits = state.units.filter((unit) => unit.owner === player.id);

  for (const unit of actingUnits) {
    if (state.status !== 'playing') break;
    if (!state.units.includes(unit)) continue; // died to retaliation

    await actWithUnit(state, unit, player, enemyCities, render);
  }

  state.selectedUnitId = null;
  state.selectedCityId = null;
}

async function actWithUnit(state, unit, player, enemyCities, render) {
  // Attack anything already in range.
  if (!unit.attacked) {
    const targets = attackTargets(state, unit);
    if (targets.length) {
      const target = pickTarget(state, unit, targets);
      attack(state, unit, target);
      render();
      await sleep(280);
      if (unit.hp <= 0) return;
    }
  }

  // Otherwise advance toward the nearest enemy city (or unit).
  if (!unit.moved && unit.hp > 0) {
    const target =
      nearestEnemyCity(unit, enemyCities) || nearestEnemyUnit(state, unit, player);

    if (target) {
      const reachable = movementRange(state, unit);
      let best = null;
      let bestDistance = manhattan(unit, target);

      for (const tileIndex of reachable.keys()) {
        const x = tileIndex % state.width;
        const y = Math.floor(tileIndex / state.width);
        const distance = manhattan({ x, y }, target);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x, y };
        }
      }

      if (best) {
        moveUnit(state, unit, best.x, best.y);
        render();
        await sleep(280);
      }
    }
  }

  // Attack again after moving.
  if (!unit.attacked && unit.hp > 0 && state.units.includes(unit)) {
    const targets = attackTargets(state, unit);
    if (targets.length) {
      const target = pickTarget(state, unit, targets);
      attack(state, unit, target);
      render();
      await sleep(280);
    }
  }
}

function pickTarget(state, unit, targets) {
  return targets
    .slice()
    .sort((a, b) => {
      const aDies = calcDamage(state, unit, a) >= a.hp ? 1 : 0;
      const bDies = calcDamage(state, unit, b) >= b.hp ? 1 : 0;
      if (aDies !== bDies) return bDies - aDies; // prefer guaranteed kills
      return a.hp - b.hp; // then the weakest
    })[0];
}

function nearestEnemyCity(unit, cities) {
  let best = null;
  let bestDistance = Infinity;

  for (const city of cities) {
    const distance = manhattan(unit, city);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = city;
    }
  }

  return best;
}

function nearestEnemyUnit(state, unit, player) {
  let best = null;
  let bestDistance = Infinity;

  for (const other of state.units) {
    if (other.owner === player.id) continue;
    const distance = manhattan(unit, other);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = other;
    }
  }

  return best;
}