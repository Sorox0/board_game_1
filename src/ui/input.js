// src/ui/input.js
// Translates pointer events on the canvas into tile coordinates.

export function attachInput(canvas, state, handlers) {
  let lastHoverKey = null;

  function toTile(event) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * state.width);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * state.height);

    if (x < 0 || y < 0 || x >= state.width || y >= state.height) return null;
    return { x, y };
  }

  canvas.addEventListener('click', (event) => {
    const tile = toTile(event);
    if (tile) handlers.onTileClick(tile.x, tile.y);
  });

  canvas.addEventListener('mousemove', (event) => {
    const tile = toTile(event);
    const key = tile ? `${tile.x},${tile.y}` : null;
    if (key === lastHoverKey) return;

    lastHoverKey = key;
    handlers.onTileHover(tile);
  });

  canvas.addEventListener('mouseleave', () => {
    lastHoverKey = null;
    handlers.onTileHover(null);
  });
}