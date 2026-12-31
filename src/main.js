// src/main.js
// Wires everything together: game state, renderer, input and HUD.

import { createGame } from './game/state.js';
import { Renderer } from './render/renderer.js';
import { createHud } from './ui/hud.js';
import { attachInput } from './ui/input.js';
import {
  getUnit,
  unitAt,
  cityAt,
  movementRange,
  attackTargets,
  computeTerritory,
} from './game/rules.js';
import { moveUnit, attack, trainUnit, endTurn } from './game/actions.js';
import { runAITurn } from './game/ai.js';
import { index } from './core/grid.js';

const BOARD_WIDTH = 12;
const BOARD_HEIGHT = 12;
const SEED = 10; //8 Digits

const state = createGame({ width: BOARD_WIDTH, height: BOARD_HEIGHT, seed: SEED });
const renderer = new Renderer(document.getElementById('game'));

let busy = false;
let hoverTile = null;

const hud = createHud({
  onEndTurn: handleEndTurn,
  onTrain: handleTrain,
  onRestart: () => window.location.reload(),
});

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function buildView() {
  const selectedUnit = state.selectedUnitId ? getUnit(state, state.selectedUnitId) : null;
  const selectedCity = state.selectedCityId
    ? state.cities.find((city) => city.id === state.selectedCityId)
    : null;

  const humanTurn = state.currentPlayer === 0;
  const controllable = selectedUnit && selectedUnit.owner === 0 && humanTurn;

  return {
    territory: computeTerritory(state),
    selectedUnit,
    selectedCity,
    moveRange:
      controllable && !selectedUnit.moved ? movementRange(state, selectedUnit) : new Map(),
    attackable:
      controllable && !selectedUnit.attacked ? attackTargets(state, selectedUnit) : [],
    hover: hoverTile,
  };
}

function render() {
  const view = buildView();
  renderer.render(state, view);
  hud.update(state, view);
}

/* ------------------------------------------------------------------ */
/* Player input                                                        */
/* ------------------------------------------------------------------ */

function handleTileClick(x, y) {
  if (busy || state.status !== 'playing') return;
  if (state.currentPlayer !== 0) return;

  const clickedUnit = unitAt(state, x, y);
  const clickedCity = cityAt(state, x, y);
  const selected = state.selectedUnitId ? getUnit(state, state.selectedUnitId) : null;

  // 1. Move onto a highlighted tile.
  if (selected && selected.owner === 0 && !selected.moved) {
    const range = movementRange(state, selected);
    if (range.has(index(state.width, x, y))) {
      moveUnit(state, selected, x, y);
      render();
      return;
    }
  }

  // 2. Attack an adjacent (or in-range) enemy.
  if (
    selected &&
    selected.owner === 0 &&
    !selected.attacked &&
    clickedUnit &&
    clickedUnit.owner !== 0
  ) {
    const targets = attackTargets(state, selected);
    if (targets.includes(clickedUnit)) {
      attack(state, selected, clickedUnit);
      if (selected.hp <= 0) state.selectedUnitId = null;
      render();
      return;
    }
  }

  // 3. Select one of our units.
  if (clickedUnit && clickedUnit.owner === 0) {
    state.selectedUnitId = clickedUnit.id;
    state.selectedCityId = null;
    render();
    return;
  }

  // 4. Select one of our cities.
  if (clickedCity && clickedCity.owner === 0) {
    state.selectedCityId = clickedCity.id;
    state.selectedUnitId = null;
    render();
    return;
  }

  // 5. Clicked an enemy unit or foreign city: keep the current selection.
  if (clickedUnit || clickedCity) return;

  // 6. Clicked empty ground: deselect.
  state.selectedUnitId = null;
  state.selectedCityId = null;
  render();
}

function handleTrain(typeId) {
  if (busy || state.currentPlayer !== 0) return;

  const city = state.selectedCityId
    ? state.cities.find((c) => c.id === state.selectedCityId)
    : null;
  if (!city || city.owner !== 0) return;

  const result = trainUnit(state, city, typeId);
  if (!result.ok) {
    hud.flash(result.reason);
    return;
  }

  render();
}

/* ------------------------------------------------------------------ */
/* Turn flow                                                           */
/* ------------------------------------------------------------------ */

async function handleEndTurn() {
  if (busy || state.status !== 'playing') return;
  if (state.currentPlayer !== 0) return;

  busy = true;
  hud.setBusy(true);

  endTurn(state); // pass to the AI
  render();

  while (state.players[state.currentPlayer].isAI && state.status === 'playing') {
    await runAITurn(state, render);
    if (state.status !== 'playing') break;

    endTurn(state); // hand the turn back to the player
    render();
  }

  busy = false;
  hud.setBusy(false);
  render();
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

attachInput(renderer.canvas, state, {
  onTileClick: handleTileClick,
  onTileHover: (tile) => {
    hoverTile = tile;
    render();
  },
});

function handleResize() {
  renderer.resize(state);
  render();
}

window.addEventListener('resize', handleResize);
handleResize();