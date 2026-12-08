// The MOVE meter (passes in the move and what they add to the shot), the press setting and its cost
// in legs, and the card of the man you control with his stamina.

import { roundRect } from '../look/drawFootballer.js';
import { moveBonus } from '../play/passingLanes.js';
import { PRESS_MODES } from '../play/pressingTrap.js';
import { PRESS_COST, DRAIN, tiredError } from '../play/staminaDrain.js';
import { panel, text } from './hudText.js';

// Top right: the MOVE being built and what it is worth, and the press setting with its cost.
export function drawMoveMeter(ctx, game) {
  const x = 864;
  const y = 18;
  const w = 394;
  panel(ctx, x, y, w, 124);
  const mv = game.move;
  const mine = mv.team === 0;
  const passes = mine ? mv.passes : 0;
  text(ctx, 'MOVE', x + 16, y + 24, 20, '#ffd34a');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < passes ? '#ffd34a' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x + 86 + i * 22, y + 13, 17, 22, 4);
    ctx.fill();
  }
  text(ctx, `${passes} PASS${passes === 1 ? '' : 'ES'}`, x + w - 16, y + 24, 20, '#fff', 'right');
  const bonus = mine ? moveBonus(mv) : 0;
  text(ctx, `SHOT +${Math.round(bonus * 100)}% AIM · KEEPER +${Math.round(bonus * 45 * 10)} ms LATE`, x + 16, y + 54, 16, bonus > 0 ? '#7dffb0' : '#8b97b5', 'left', 800);
  const pm = PRESS_MODES[game.teams[0].press];
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x + 12, y + 72, w - 24, 1.5);
  text(ctx, 'PRESS', x + 16, y + 96, 20, '#ff8a7a');
  PRESS_MODES.forEach((m, i) => {
    const on = i === game.teams[0].press;
    ctx.fillStyle = on ? '#ff8a7a' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x + 90 + i * 64, y + 84, 60, 26, 6);
    ctx.fill();
    text(ctx, `${i + 1} ${m.name}`, x + 120 + i * 64, y + 97, 13, on ? '#1a0c10' : '#cdd6ea', 'center');
  });
  text(ctx, `LEGS ×${PRESS_COST[game.teams[0].press].toFixed(2)}`, x + w - 14, y + 97, 14, '#ffb3a8', 'right');
  text(ctx, pm.note.toUpperCase(), x + w - 14, y + 70, 12, '#ffb3a8', 'right', 700);
}

// Bottom left: the man you control, his number, his tank, what sprinting costs him.
export function drawPlayerCard(ctx, game, p) {
  if (!p) return;
  const x = 22;
  const y = 648;
  const w = 372;
  panel(ctx, x, y, w, 104);
  const kit = game.kits[p.team];
  ctx.fillStyle = kit.shirt;
  roundRect(ctx, x + 14, y + 14, 54, 54, 8);
  ctx.fill();
  text(ctx, String(p.num), x + 41, y + 42, 30, kit.num, 'center', 900);
  text(ctx, p.name.toUpperCase(), x + 82, y + 30, 21);
  text(ctx, `${p.role} · RAN ${(p.distance / 1000).toFixed(2)} KM`, x + 82, y + 54, 14, '#b9c6e4', 'left', 700);
  const st = p.stamina;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + 14, y + 78, w - 120, 14, 5);
  ctx.fill();
  ctx.fillStyle = st > 0.55 ? '#45e07c' : st > 0.3 ? '#ffc23d' : '#ff4d4d';
  roundRect(ctx, x + 14, y + 78, (w - 120) * st, 14, 5);
  ctx.fill();
  text(ctx, `STAMINA ${Math.round(st * 100)}%`, x + w - 14, y + 85, 15, '#fff', 'right');
  text(ctx, `AIM ×${tiredError(p).toFixed(2)}`, x + w - 14, y + 54, 14, '#ffcf99', 'right', 800);
  void DRAIN;
}
