// src/config.js
// Central place for all tunable game numbers.

export const STARTING_STARS = 5;
export const INCOME_PER_CITY = 3;
export const HEAL_PER_TURN = 2;
export const MAX_AI_UNITS = 10;

export const TILE_TYPE = {
  WATER: 'water',
  FIELD: 'field',
  FOREST: 'forest',
  MOUNTAIN: 'mountain',
};

export const UNIT_TYPES = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    cost: 2,
    maxHp: 10,
    attack: 4,
    defence: 3,
    move: 2,
    range: 1,
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    cost: 3,
    maxHp: 10,
    attack: 3,
    defence: 2,
    move: 2,
    range: 2,
  },
};