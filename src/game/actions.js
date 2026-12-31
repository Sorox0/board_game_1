// src/game/actions.js
// Everything that mutates the game state: moving, attacking, building, turns.

import { UNIT_TYPES, INCOME_PER_CITY, HEAL_PER_TURN } from '../config.js';
import { index, NEIGHBORS_8 } from '../core/grid.js';
import {
  cityAt,
  unitAt,
  isPassable,
  unitDef,
  calcDamage,
  computeTerritory,
} from './rules.js';
import { spawnUnit } from './state.js';

export function moveUnit(state, unit, x, y) {
  unit.x = x;
  unit.y = y;
  unit.moved = true;

  const city = cityAt(state, x, y);
  if (city && city.owner !== unit.owner) {
    city.owner = unit.owner;
    checkVictory(state);
  }
}

export function attack(state, attacker, defender) {
  if (attacker.attacked) return null;
  attacker.attacked = true;

  const dealt = calcDamage(state, attacker, defender);
  defender.hp -= dealt;

  let retaliation = 0;
  if (defender.hp > 0 && Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y) <= 1) {
    retaliation = calcDamage(state, defender, attacker);
    attacker.hp -= retaliation;
  }

  const attackerDied = attacker.hp <= 0;
  const defenderDied = defender.hp <= 0;

  state.units = state.units.filter((unit) => unit.hp > 0);
  checkVictory(state);

  return { dealt, retaliation, attackerDied, defenderDied };
}

export function trainUnit(state, city, typeId) {
  const def = UNIT_TYPES[typeId];
  if (!def) return { ok: false, reason: 'Unknown unit type.' };

  const player = state.players[city.owner];
  if (player.stars < def.cost) return { ok: false, reason: 'Not enough stars.' };

  const spot = findSpawnTile(state, city);
  if (!spot) return { ok: false, reason: 'No room to place a unit.' };

  player.stars -= def.cost;
  const unit = spawnUnit(state, typeId, city.owner, spot.x, spot.y);
  unit.moved = true; // freshly trained units wait until next turn
  unit.attacked = true;

  return { ok: true, unit };
}

function findSpawnTile(state, city) {
  if (isPassable(state, city.x, city.y) && !unitAt(state, city.x, city.y)) {
    return { x: city.x, y: city.y };
  }

  for (const [dx, dy] of NEIGHBORS_8) {
    const x = city.x + dx;
    const y = city.y + dy;
    if (!isPassable(state, x, y)) continue;
    if (unitAt(state, x, y)) continue;
    if (cityAt(state, x, y)) continue;
    return { x, y };
  }

  return null;
}

export function endTurn(state) {
  const next = (state.currentPlayer + 1) % state.players.length;
  if (next === 0) state.turn++;

  state.currentPlayer = next;
  state.selectedUnitId = null;
  state.selectedCityId = null;

  beginTurn(state);
}

export function beginTurn(state) {
  const player = state.players[state.currentPlayer];

  const ownedCities = state.cities.filter((city) => city.owner === player.id).length;
  player.stars += ownedCities * INCOME_PER_CITY;

  const territory = computeTerritory(state);

  for (const unit of state.units) {
    if (unit.owner !== player.id) continue;

    unit.moved = false;
    unit.attacked = false;

    const def = unitDef(unit);
    const inOwnTerritory = territory.get(index(state.width, unit.x, unit.y)) === player.id;
    if (inOwnTerritory && unit.hp < def.maxHp) {
      unit.hp = Math.min(def.maxHp, unit.hp + HEAL_PER_TURN);
    }
  }
}

export function checkVictory(state) {
  if (state.status !== 'playing') return;

  for (const player of state.players) {
    const hasCity = state.cities.some((city) => city.owner === player.id);
    const hasUnit = state.units.some((unit) => unit.owner === player.id);

    if (!hasCity && !hasUnit) {
      state.status = 'finished';
      const other = state.players.find((p) => p.id !== player.id);
      state.winner = other ? other.id : null;
      return;
    }
  }
}