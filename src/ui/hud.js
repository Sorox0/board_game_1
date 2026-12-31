// src/ui/hud.js
// Updates the DOM chrome: top bar, sidebar panel, messages, game-over overlay.

import { UNIT_TYPES } from '../config.js';

export function createHud({ onEndTurn, onTrain, onRestart }) {
  const turnLabel = document.getElementById('turn-label');
  const playerLabel = document.getElementById('player-label');
  const starsLabel = document.getElementById('stars-label');
  const panel = document.getElementById('panel');
  const message = document.getElementById('message');
  const endTurnButton = document.getElementById('end-turn');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayText = document.getElementById('overlay-text');
  const overlayButton = document.getElementById('overlay-button');

  let flashTimer = null;

  endTurnButton.addEventListener('click', onEndTurn);
  overlayButton.addEventListener('click', onRestart);

  panel.addEventListener('click', (event) => {
    const button = event.target.closest('[data-train]');
    if (button && !button.disabled) onTrain(button.dataset.train);
  });

  return {
    update(state, view) {
      const current = state.players[state.currentPlayer];
      const human = state.players[0];

      turnLabel.textContent = `Turn ${state.turn}`;
      playerLabel.textContent = current.isAI ? `${current.name}'s turn` : 'Your turn';
      playerLabel.style.color = current.color;
      starsLabel.textContent = `★ ${human.stars}`;

      panel.innerHTML = buildPanel(state, view);

      if (state.status === 'finished') {
        const won = state.winner === 0;
        overlayTitle.textContent = won ? 'Victory!' : 'Defeat';
        overlayText.textContent = won
          ? 'You wiped out the rival tribe.'
          : 'The rival tribe has taken everything.';
        overlay.classList.remove('hidden');
      } else {
        overlay.classList.add('hidden');
      }
    },

    setBusy(busy) {
      endTurnButton.disabled = busy;
      endTurnButton.textContent = busy ? 'Rival is thinking…' : 'End Turn';
    },

    flash(text) {
      message.textContent = text;
      clearTimeout(flashTimer);
      flashTimer = setTimeout(() => {
        message.textContent = '';
      }, 2200);
    },
  };
}

function buildPanel(state, view) {
  if (view.selectedUnit) {
    const unit = view.selectedUnit;
    const def = UNIT_TYPES[unit.type];
    const hpPercent = Math.max(0, Math.min(100, (unit.hp / def.maxHp) * 100));

    const remaining = [];
    if (!unit.moved) remaining.push('can move');
    if (!unit.attacked) remaining.push('can attack');
    if (remaining.length === 0) remaining.push('done this turn');

    return `
      <div class="panel-title">${def.name}</div>
      <div class="hp-bar"><div class="hp-fill" style="width:${hpPercent}%"></div></div>
      <div class="stats">
        <span>HP ${unit.hp}/${def.maxHp}</span>
        <span>ATK ${def.attack}</span>
        <span>DEF ${def.defence}</span>
        <span>RNG ${def.range}</span>
        <span>MOV ${def.move}</span>
      </div>
      <p class="hint">${capitalize(remaining.join(' · '))}</p>
    `;
  }

  if (view.selectedCity) {
    const city = view.selectedCity;
    const player = state.players[city.owner];

    const buttons = Object.values(UNIT_TYPES)
      .map((def) => {
        const disabled = player.stars < def.cost ? 'disabled' : '';
        return `
          <button class="train-btn" data-train="${def.id}" ${disabled}>
            ${def.name}<span class="cost">${def.cost}★</span>
          </button>
        `;
      })
      .join('');

    return `
      <div class="panel-title">${city.name}</div>
      <p class="hint">Train a unit</p>
      <div class="train-list">${buttons}</div>
    `;
  }

  return `<p class="hint">Click a unit to command it, or click one of your cities to train troops.</p>`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}