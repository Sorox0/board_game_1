// src/render/renderer.js
// Owns the canvas: sizing, coordinate conversion, and draw order.

import { drawTile, drawTerritory, drawCity, drawUnit } from './draw.js';
import { index } from '../core/grid.js';

const BOARD_PADDING = 24;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = 64;
    this.dpr = window.devicePixelRatio || 1;
  }

  resize(state) {
    const parent = this.canvas.parentElement;
    const availableWidth = parent.clientWidth - BOARD_PADDING;
    const availableHeight = parent.clientHeight - BOARD_PADDING;

    const tileSize = Math.floor(
      Math.min(availableWidth / state.width, availableHeight / state.height)
    );
    this.tileSize = Math.max(28, tileSize);

    const cssWidth = this.tileSize * state.width;
    const cssHeight = this.tileSize * state.height;

    this.canvas.width = Math.floor(cssWidth * this.dpr);
    this.canvas.height = Math.floor(cssHeight * this.dpr);
    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
  }

  render(state, view) {
    const { ctx } = this;
    const size = this.tileSize;

    ctx.clearRect(0, 0, state.width * size, state.height * size);

    // 1. Terrain
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        drawTile(ctx, state.tiles[index(state.width, x, y)], x * size, y * size, size);
      }
    }

    // 2. Territory tint + borders
    drawTerritory(ctx, state, view.territory, size);

    // 3. Movement range
    if (view.moveRange && view.moveRange.size > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (const tileIndex of view.moveRange.keys()) {
        const x = tileIndex % state.width;
        const y = Math.floor(tileIndex / state.width);
        ctx.fillRect(x * size, y * size, size, size);
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1;
      for (const tileIndex of view.moveRange.keys()) {
        const x = tileIndex % state.width;
        const y = Math.floor(tileIndex / state.width);
        ctx.strokeRect(x * size + 0.5, y * size + 0.5, size - 1, size - 1);
      }
    }

    // 4. Attackable enemies
    for (const target of view.attackable || []) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.fillRect(target.x * size, target.y * size, size, size);

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(target.x * size + 1, target.y * size + 1, size - 2, size - 2);
    }

    // 5. Cities
    for (const city of state.cities) {
      drawCity(ctx, city, state, size);
    }

    // 6. Units
    for (const unit of state.units) {
      const isSelected = view.selectedUnit && view.selectedUnit.id === unit.id;
      drawUnit(ctx, unit, state, size, isSelected);
    }

    // 7. Hovered tile
    if (view.hover) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(view.hover.x * size + 1, view.hover.y * size + 1, size - 2, size - 2);
    }
  }
}