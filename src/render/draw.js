// src/render/draw.js
// All canvas drawing primitives: tiles, territory borders, cities and units.

import { TILE_TYPE, UNIT_TYPES } from '../config.js';
import { hexToRgba, shadeColor, hash2d } from '../core/util.js';

const TILE_COLORS = {
  [TILE_TYPE.WATER]: ['#17415e', '#1a4767', '#1d4d70'],
  [TILE_TYPE.FIELD]: ['#6b9f4e', '#73a854', '#7bb05a'],
  [TILE_TYPE.FOREST]: ['#37703a', '#3b773e', '#3f7e42'],
  [TILE_TYPE.MOUNTAIN]: ['#868686', '#8d8d8d', '#949494'],
};

export function drawTile(ctx, tile, px, py, size) {
  const shade = hash2d(tile.x, tile.y);
  const colors = TILE_COLORS[tile.type] || TILE_COLORS[TILE_TYPE.FIELD];

  ctx.fillStyle = colors[Math.floor(shade * colors.length)];
  ctx.fillRect(px, py, size, size);

  if (tile.type === TILE_TYPE.WATER) drawWaves(ctx, px, py, size, shade);
  else if (tile.type === TILE_TYPE.FOREST) drawTrees(ctx, px, py, size);
  else if (tile.type === TILE_TYPE.MOUNTAIN) drawMountain(ctx, px, py, size);

  // Very subtle grid line to keep tiles readable.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
}

function drawWaves(ctx, px, py, size, shade) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = Math.max(1, size * 0.025);

  const offsetY = py + size * (0.3 + shade * 0.35);
  ctx.beginPath();
  ctx.moveTo(px + size * 0.16, offsetY);
  ctx.quadraticCurveTo(px + size * 0.34, offsetY - size * 0.07, px + size * 0.5, offsetY);
  ctx.quadraticCurveTo(px + size * 0.66, offsetY + size * 0.07, px + size * 0.84, offsetY);
  ctx.stroke();
}

function drawTrees(ctx, px, py, size) {
  const positions = [
    [0.3, 0.62, 0.2],
    [0.55, 0.5, 0.24],
    [0.74, 0.68, 0.18],
  ];

  for (const [ox, oy, r] of positions) {
    const cx = px + size * ox;
    const cy = py + size * oy;
    const radius = size * r;

    ctx.fillStyle = '#24512a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius * 0.72, cy + radius * 0.72);
    ctx.lineTo(cx - radius * 0.72, cy + radius * 0.72);
    ctx.closePath();
    ctx.fill();
  }
}

function drawMountain(ctx, px, py, size) {
  ctx.fillStyle = '#666666';
  ctx.beginPath();
  ctx.moveTo(px + size * 0.5, py + size * 0.18);
  ctx.lineTo(px + size * 0.86, py + size * 0.82);
  ctx.lineTo(px + size * 0.14, py + size * 0.82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e9edf2';
  ctx.beginPath();
  ctx.moveTo(px + size * 0.5, py + size * 0.18);
  ctx.lineTo(px + size * 0.63, py + size * 0.43);
  ctx.lineTo(px + size * 0.37, py + size * 0.43);
  ctx.closePath();
  ctx.fill();
}

export function drawTerritory(ctx, state, territory, size) {
  if (!territory || territory.size === 0) return;

  const { width, height } = state;

  for (const [tileIndex, ownerId] of territory) {
    const x = tileIndex % width;
    const y = Math.floor(tileIndex / width);
    ctx.fillStyle = hexToRgba(state.players[ownerId].color, 0.14);
    ctx.fillRect(x * size, y * size, size, size);
  }

  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.lineCap = 'round';

  for (const [tileIndex, ownerId] of territory) {
    const x = tileIndex % width;
    const y = Math.floor(tileIndex / width);

    const belongsToSameOwner = (nx, ny) => {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) return false;
      return territory.get(ny * width + nx) === ownerId;
    };

    ctx.strokeStyle = hexToRgba(state.players[ownerId].color, 0.85);
    ctx.beginPath();

    if (!belongsToSameOwner(x, y - 1)) {
      ctx.moveTo(x * size, y * size);
      ctx.lineTo((x + 1) * size, y * size);
    }
    if (!belongsToSameOwner(x, y + 1)) {
      ctx.moveTo(x * size, (y + 1) * size);
      ctx.lineTo((x + 1) * size, (y + 1) * size);
    }
    if (!belongsToSameOwner(x - 1, y)) {
      ctx.moveTo(x * size, y * size);
      ctx.lineTo(x * size, (y + 1) * size);
    }
    if (!belongsToSameOwner(x + 1, y)) {
      ctx.moveTo((x + 1) * size, y * size);
      ctx.lineTo((x + 1) * size, (y + 1) * size);
    }

    ctx.stroke();
  }
}

export function drawCity(ctx, city, state, size) {
  const px = city.x * size;
  const py = city.y * size;
  const color = state.players[city.owner].color;

  const cx = px + size / 2;
  const baseY = py + size * 0.78;
  const bodyWidth = size * 0.62;
  const bodyHeight = size * 0.36;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + size * 0.04, bodyWidth * 0.6, bodyHeight * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main body.
  ctx.fillStyle = color;
  roundRect(ctx, cx - bodyWidth / 2, baseY - bodyHeight, bodyWidth, bodyHeight, size * 0.06);
  ctx.fill();

  // Towers.
  const towerWidth = size * 0.14;
  const towerHeight = size * 0.26;
  ctx.fillStyle = shadeColor(color, 1.25);
  ctx.fillRect(cx - bodyWidth / 2, baseY - bodyHeight - towerHeight, towerWidth, towerHeight);
  ctx.fillRect(cx + bodyWidth / 2 - towerWidth, baseY - bodyHeight - towerHeight, towerWidth, towerHeight);

  // Gate.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, cx - size * 0.07, baseY - bodyHeight * 0.55, size * 0.14, bodyHeight * 0.55, size * 0.04);
  ctx.fill();

  // Flag.
  const flagTop = baseY - bodyHeight - towerHeight - size * 0.18;
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.beginPath();
  ctx.moveTo(cx, baseY - bodyHeight - towerHeight);
  ctx.lineTo(cx, flagTop);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, flagTop);
  ctx.lineTo(cx + size * 0.16, flagTop + size * 0.07);
  ctx.lineTo(cx, flagTop + size * 0.14);
  ctx.closePath();
  ctx.fill();
}

export function drawUnit(ctx, unit, state, size, isSelected) {
  const cx = unit.x * size + size / 2;
  const cy = unit.y * size + size / 2;
  const radius = size * 0.3;
  const color = state.players[unit.owner].color;
  const def = UNIT_TYPES[unit.type];

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + radius * 0.8, radius * 0.85, radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Selection ring.
  if (isSelected) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = Math.max(2, size * 0.05);
    ctx.beginPath();
    ctx.arc(cx, cy, radius + size * 0.07, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.stroke();

  // Dim units that have already acted this turn.
  if (unit.moved && unit.attacked && unit.owner === state.currentPlayer) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Unit icon.
  if (unit.type === 'archer') drawArcherIcon(ctx, cx, cy, radius * 0.6);
  else drawWarriorIcon(ctx, cx, cy, radius * 0.6);

  // Health bar.
  const barWidth = size * 0.56;
  const barHeight = Math.max(3, size * 0.07);
  const barX = cx - barWidth / 2;
  const barY = unit.y * size + size * 0.84;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(barX, barY, barWidth, barHeight);

  const ratio = Math.max(0, unit.hp) / def.maxHp;
  ctx.fillStyle = ratio > 0.6 ? '#4ade80' : ratio > 0.3 ? '#fbbf24' : '#f87171';
  ctx.fillRect(barX, barY, barWidth * ratio, barHeight);
}

function drawWarriorIcon(ctx, cx, cy, r) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, r * 0.35);
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r * 0.6);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy + r * 0.2);
  ctx.lineTo(cx + r * 0.55, cy + r * 0.2);
  ctx.stroke();
}

function drawArcherIcon(ctx, cx, cy, r) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, r * 0.35);
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.arc(cx - r * 0.25, cy, r, -Math.PI * 0.55, Math.PI * 0.55);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.95, cy);
  ctx.lineTo(cx + r * 0.8, cy);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}