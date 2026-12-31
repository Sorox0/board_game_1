// src/game/state.js
// Builds the initial game state and creates new units.

import { UNIT_TYPES, STARTING_STARS } from '../config.js';
import { generateMap } from './mapgen.js';
import { index } from '../core/grid.js';

export function createGame({ width = 11, height = 11, seed = Date.now() } = {}) {
  const { tiles, citySpots } = generateMap(width, height, seed);

  const state = {
    width,
    height,
    seed,
    tiles,
    cities: [],
    units: [],
    players: [
      { id: 0, name: 'You', color: '#3b82f6', isAI: false, stars: STARTING_STARS },
      { id: 1, name: 'Rival', color: '#ef4444', isAI: true, stars: STARTING_STARS },
    ],
    currentPlayer: 0,
    turn: 1,
    nextId: 1,
    selectedUnitId: null,
    selectedCityId: null,
    status: 'playing',
    winner: null,
  };

  citySpots.forEach((spot, i) => {
    const city = {
      id: state.nextId++,
      x: spot.x,
      y: spot.y,
      owner: i,
      name: i === 0 ? 'Home' : 'Rival',
    };
    state.cities.push(city);
    state.tiles[index(width, spot.x, spot.y)].cityId = city.id;
  });

  for (const city of state.cities) {
    spawnUnit(state, 'warrior', city.owner, city.x, city.y);
  }

  return state;
}

export function spawnUnit(state, typeId, owner, x, y) {
  const def = UNIT_TYPES[typeId];
  const unit = {
    id: state.nextId++,
    type: typeId,
    owner,
    x,
    y,
    hp: def.maxHp,
    moved: false,
    attacked: false,
  };
  state.units.push(unit);
  return unit;
}