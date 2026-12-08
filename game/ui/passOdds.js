// Over the pitch: the human's passing lanes with the odds each pass arrives, the shot meter with the
// rise it will take, the marker on the man you control, and the TRAPPED tag when you are pressed.

import { project } from '../look/broadcastCamera.js';
import { roundRect } from '../look/drawFootballer.js';
import { OVERHIT } from '../play/shotThatRises.js';
import { FONT, panel, text } from './hudText.js';

// The human's passing lanes: each teammate with the odds the pass arrives, the picked one bold.
export function drawLanes(ctx, game, carrier, options, pick) {
  const cam = game.cam;
  const from = project(cam, carrier.x, carrier.y, 0.1);
  for (const o of options.filter((l) => l.risk < 0.75).slice(0, 5)) {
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

// A shot in the air carries its numbers: pace, and how high it is now, rising or dipping.
export function drawShotInFlight(ctx, game) {
  const b = game.ball;
  const shot = game.lastShot;
  if (!b.flight || b.flight.kind !== 'shot' || !shot) return;
  const f = project(game.cam, b.x, b.y, b.z + 1.1);
  const label = `${b.vz > 0 ? 'RISING' : 'DIPPING'} ${b.z.toFixed(1)} m · ${Math.round(Math.hypot(b.vx, b.vy) * 3.6)} km/h · xG ${shot.xg.toFixed(2)}`;
  ctx.font = `900 17px ${FONT}`;
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(10,16,34,0.88)';
  roundRect(ctx, f.x - w / 2, f.y - 30, w, 26, 6);
  ctx.fill();
  text(ctx, label, f.x, f.y - 17, 17, '#ffd34a', 'center', 900);
}
