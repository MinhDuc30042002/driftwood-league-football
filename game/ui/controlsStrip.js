// The controls strip: every key and the mouse, for attacking and for defending.

import { panel, text } from './hudText.js';

// Bottom centre: the controls, so every key and the mouse are known at a glance.
export function drawControls(ctx, game) {
  const lines = game.humanHasBall
    ? ['WASD move · SHIFT sprint · SPACE pass · E through ball · R lob', 'hold F shoot (power = rise) · CLICK a mate to pass · RIGHT-CLICK shoot']
    : ['WASD move · SHIFT sprint · SPACE tackle · F slide · Q switch man', '1 HOLD · 2 PRESS · 3 TRAP · CLICK a man to take control · P pause'];
  panel(ctx, 404, 708, 580, 48, 0.72);
  text(ctx, lines[0], 694, 721, 14, '#dfe6f5', 'center', 700);
  text(ctx, lines[1], 694, 742, 14, '#dfe6f5', 'center', 700);
}
