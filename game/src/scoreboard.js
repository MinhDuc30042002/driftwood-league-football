// The broadcast graphics: scoreboard and clock, the radar of all 22 players, the MOVE meter, the
// press setting, the controlled player's stamina card, passing lanes with their odds, the shot
// meter, the goal banner, the event feed and the controls strip.

import { PITCH, project } from './broadcastCamera.js';
import { CLUBS, drawCrest, roundRect } from './kitsAndPlayers.js';
import { clockText, stoppageText, halfText } from './matchClock.js';
import { moveBonus } from './passingLanes.js';
import { PRESS_MODES } from './pressingTrap.js';
import { PRESS_COST, DRAIN, tiredError } from './staminaDrain.js';
import { OVERHIT } from './shotThatRises.js';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(10,16,34,${alpha})`;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, size, colour = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// Top left: crests, short names, the score, the clock and the half.
export function drawScoreboard(ctx, game) {
  const [h, a] = game.teams;
  const x = 22;
  const y = 18;
  panel(ctx, x, y, 500, 84);
  drawCrest(ctx, h.club, x + 34, y + 30, 38);
  text(ctx, CLUBS[h.club].short, x + 62, y + 31, 30);
  ctx.fillStyle = '#f4f1e8';
  roundRect(ctx, x + 136, y + 9, 108, 44, 8);
  ctx.fill();
  text(ctx, `${h.score} – ${a.score}`, x + 190, y + 32, 34, '#0b1430', 'center', 900);
  text(ctx, CLUBS[a.club].short, x + 258, y + 31, 30);
  drawCrest(ctx, a.club, x + 346, y + 30, 38);
  ctx.fillStyle = '#ffd34a';
  roundRect(ctx, x + 378, y + 9, 112, 44, 8);
  ctx.fill();
  text(ctx, clockText(game.clock), x + 434, y + 32, 30, '#0b1430', 'center', 900);
  const st = stoppageText(game.clock);
  if (st) {
    ctx.fillStyle = '#e0303f';
    roundRect(ctx, x + 446, y + 52, 44, 26, 6);
    ctx.fill();
    text(ctx, st, x + 468, y + 66, 18, '#fff', 'center');
  }
  text(ctx, `${halfText(game.clock)} · ${game.ground.name.toUpperCase()} · ${game.ground.weather}`, x + 16, y + 68, 15, '#b9c6e4', 'left', 700);
}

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
  text(ctx, `AIM ×${tiredError(p).toFixed(2)} · SPRINT −${(DRAIN.sprint * 100).toFixed(2)}/s`, x + w - 14, y + 28, 12, '#ffcf99', 'right', 700);
}

// Bottom right: the whole pitch from above, both goals, all 22 men, the ball, the camera's view.
export function drawRadar(ctx, game) {
  const w = 252;
  const h = (w * PITCH.W) / PITCH.L;
  const x = 1280 - w - 22;
  const y = 756 - h;
  panel(ctx, x - 8, y - 8, w + 16, h + 16, 0.8);
  ctx.fillStyle = '#2f7f38';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);
  const kx = w / PITCH.L;
  const ky = h / PITCH.W;
  const P = (px, py) => [x + px * kx, y + (PITCH.W - py) * ky];
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 9.15 * kx, 0, Math.PI * 2);
  ctx.stroke();
  for (const gx of [0, PITCH.L]) {
    const s = gx ? -1 : 1;
    const [bx, by] = P(gx, PITCH.W / 2 + 20.16);
    ctx.strokeRect(bx, by, s * 16.5 * kx, 40.32 * ky);
    ctx.fillStyle = '#fff';
    const [gx0, gy0] = P(gx, PITCH.W / 2 + PITCH.goalHalf);
    ctx.fillRect(gx0 - (gx ? 0 : 4), gy0, 4, PITCH.goalHalf * 2 * ky);
  }
  // The camera's view
  const cam = game.cam;
  const half = (cam.w / 2) * ((PITCH.W / 2 + cam.D) / cam.F);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + Math.max(0, cam.x - half) * kx, y, Math.min(PITCH.L, half * 2) * kx, h);
  for (const p of game.players) {
    const [px, py] = P(p.x, p.y);
    ctx.fillStyle = p.role === 'GK' ? game.kits[p.team].keeper : game.kits[p.team].shirt;
    ctx.beginPath();
    ctx.arc(px, py, p.human ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.human ? '#ffe34d' : 'rgba(0,0,0,0.7)';
    ctx.lineWidth = p.human ? 2 : 1;
    ctx.stroke();
  }
  const [bx, by] = P(game.ball.x, game.ball.y);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// The human's passing lanes: each teammate with the odds the pass arrives, the picked one bold.
export function drawLanes(ctx, game, carrier, options, pick) {
  const cam = game.cam;
  const from = project(cam, carrier.x, carrier.y, 0.1);
  for (const o of options.slice(0, 5)) {
    const to = project(cam, o.spot.x, o.spot.y, 0.1);
    const ok = 1 - o.risk;
    const col = ok > 0.72 ? '#5cff9a' : ok > 0.45 ? '#ffd24a' : '#ff5a5a';
    const chosen = pick && pick.m === o.m;
    ctx.strokeStyle = col;
    ctx.globalAlpha = chosen ? 0.95 : 0.55;
    ctx.lineWidth = chosen ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    if (o.kind === 'lob') {
      const mid = project(cam, (carrier.x + o.spot.x) / 2, (carrier.y + o.spot.y) / 2, Math.min(9, o.d * 0.18));
      ctx.quadraticCurveTo(mid.x, mid.y, to.x, to.y);
    } else ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const tag = `${Math.round(ok * 100)}%`;
    ctx.font = `900 ${chosen ? 17 : 14}px ${FONT}`;
    const tw = ctx.measureText(tag).width + 10;
    ctx.fillStyle = 'rgba(8,12,24,0.82)';
    roundRect(ctx, to.x - tw / 2, to.y + 6, tw, chosen ? 22 : 19, 5);
    ctx.fill();
    text(ctx, tag, to.x, to.y + (chosen ? 17 : 15.5), chosen ? 17 : 14, col, 'center', 900);
  }
}

// Charging a shot: power climbs, the projected rise climbs with it, the red end sails over.
export function drawShotMeter(ctx, game, p, power, xg) {
  const f = project(game.cam, p.x, p.y, 3.2);
  const w = 120;
  const x = f.x - w / 2;
  const y = f.y - 26;
  panel(ctx, x - 8, y - 24, w + 16, 50, 0.85);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y, w, 12);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#5cff9a');
  g.addColorStop(0.7, '#ffd24a');
  g.addColorStop(OVERHIT, '#ff9a3a');
  g.addColorStop(1, '#ff3a3a');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w * power, 12);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * OVERHIT, y - 3, 2, 18);
  const rise = 0.25 + 1.85 * power + (power > OVERHIT ? (power - OVERHIT) * 38 : 0);
  text(ctx, `RISE ${rise.toFixed(1)} m · xG ${xg.toFixed(2)}`, f.x, y - 11, 13, '#fff', 'center');
}

// The man you control: a yellow marker with his name over him.
export function drawControlTag(ctx, game, p) {
  const f = project(game.cam, p.x, p.y, 2.75);
  const label = `▼ ${p.num} ${p.short}`;
  ctx.font = `900 15px ${FONT}`;
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(255,227,77,0.95)';
  roundRect(ctx, f.x - tw / 2, f.y - 22, tw, 20, 5);
  ctx.fill();
  text(ctx, label, f.x, f.y - 12, 15, '#14140a', 'center', 900);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(f.x - 22, f.y + 1, 44, 5);
  ctx.fillStyle = p.stamina > 0.55 ? '#45e07c' : p.stamina > 0.3 ? '#ffc23d' : '#ff4d4d';
  ctx.fillRect(f.x - 22, f.y + 1, 44 * p.stamina, 5);
}

// Opponents closing down your carrier: a red tag counts the trap.
export function drawTrapTag(ctx, game, carrier, n) {
  if (n < 2) return;
  const f = project(game.cam, carrier.x, carrier.y, 3.4);
  const label = `TRAPPED ×${n}`;
  ctx.font = `900 14px ${FONT}`;
  const tw = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(230,40,50,0.92)';
  roundRect(ctx, f.x - tw / 2, f.y - 30, tw, 20, 5);
  ctx.fill();
  text(ctx, label, f.x, f.y - 20, 14, '#fff', 'center', 900);
}

// The feed under the scoreboard: presses won, saves, the woodwork, half time.
export function drawFeed(ctx, game) {
  const now = game.time;
  const items = game.events.filter((e) => now - e.t < 4.5).slice(-2);
  items.forEach((e, i) => {
    const y = 116 + i * 40;
    const club = CLUBS[game.teams[e.team].club];
    const msg = `${e.title}  ${e.detail}`;
    ctx.font = `800 18px ${FONT}`;
    const tw = ctx.measureText(msg).width + 40;
    panel(ctx, 22, y, tw, 34, 0.85);
    ctx.fillStyle = club.shirt;
    ctx.fillRect(22, y, 8, 34);
    text(ctx, e.title, 40, y + 17, 18, '#ffd34a');
    ctx.font = `800 18px ${FONT}`;
    const t1 = ctx.measureText(`${e.title}  `).width;
    text(ctx, e.detail, 40 + t1, y + 17, 18, '#fff', 'left', 700);
  });
}

// GOAL: a band across the screen in the scorer's colours, with how it was made.
export function drawGoalBanner(ctx, game, g) {
  const club = CLUBS[game.teams[g.team].club];
  const k = Math.min(1, (game.time - g.t) * 3);
  const y = 520;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = club.shirt;
  ctx.fillRect(0, y, 1280, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, y + 104, 1280, 46);
  ctx.fillStyle = club.sleeve === club.shirt ? '#ffffff' : club.sleeve;
  ctx.fillRect(0, y - 8, 1280, 8);
  ctx.fillRect(0, y + 150, 1280, 8);
  const ink = club.num;
  ctx.font = `italic 900 96px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillText('GOAL!', 646 - (1 - k) * 200, y + 58);
  ctx.fillStyle = ink;
  ctx.fillText('GOAL!', 640 - (1 - k) * 200, y + 52);
  drawCrest(ctx, game.teams[g.team].club, 300, y + 52, 70);
  drawCrest(ctx, game.teams[g.team].club, 980, y + 52, 70);
  text(ctx, `${g.minute}'  ${g.scorer.toUpperCase()}  ·  ${g.how}`, 640, y + 127, 24, '#fff', 'center', 900);
  ctx.restore();
}

// Bottom centre: the controls, so every key and the mouse are known at a glance.
export function drawControls(ctx, game) {
  const lines = game.humanHasBall
    ? ['WASD move · SHIFT sprint · SPACE pass · E through ball · R lob', 'hold F shoot (power = rise) · CLICK a mate to pass · RIGHT-CLICK shoot']
    : ['WASD move · SHIFT sprint · SPACE tackle · F slide · Q switch man', '1 HOLD · 2 PRESS · 3 TRAP · CLICK a man to take control · P pause'];
  panel(ctx, 404, 708, 580, 48, 0.72);
  text(ctx, lines[0], 694, 721, 14, '#dfe6f5', 'center', 700);
  text(ctx, lines[1], 694, 742, 14, '#dfe6f5', 'center', 700);
}

// The league ticker along the foot of the broadcast: what this game holds, in one line.
export const LEAGUE_COUNTS = '6 CLUBS · 12 KITS · 3 GROUNDS · 3 WEATHERS · 11 v 11 · 3 PASS TYPES · 3 PRESS SETTINGS · STAMINA FOR ALL 22 · FULL-TIME STATS';

export function drawTicker(ctx, game) {
  const y = 764;
  ctx.fillStyle = 'rgba(6,10,24,0.92)';
  ctx.fillRect(0, y, 1280, 36);
  ctx.fillStyle = CLUBS[game.teams[0].club].shirt;
  ctx.fillRect(0, y, 1280, 3);
  ctx.fillStyle = '#ffd34a';
  ctx.fillRect(0, y + 3, 238, 33);
  text(ctx, 'DRIFTWOOD LEAGUE', 119, y + 20, 19, '#0b1430', 'center', 900);
  text(ctx, LEAGUE_COUNTS, 254, y + 20, 18, '#ffffff', 'left', 800);
}
