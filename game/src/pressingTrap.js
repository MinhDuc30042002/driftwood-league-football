// Pressing without the ball. HOLD sends one man, PRESS two (one at the ball, one standing in the
// lane to the carrier's best pass: the cover shadow), TRAP three and a higher line. More pressers win
// the ball back sooner and empty the tank sooner (see staminaDrain PRESS_COST).

import { passOptions } from './passingLanes.js';

export const PRESS_MODES = [
  { name: 'HOLD', men: 1, line: -0.06, note: 'compact, saves legs' },
  { name: 'PRESS', men: 2, line: 0, note: '2 men, cover shadow' },
  { name: 'TRAP', men: 3, line: 0.08, note: '3 men, high line, drains fast' },
];

// Picks who presses for the team without the ball and where each of them goes.
export function assignPressers(game, team) {
  const b = game.ball;
  const carrier = b.owner && b.owner.team !== team ? b.owner : null;
  const mode = PRESS_MODES[game.teams[team].press];
  const field = game.players.filter((p) => p.team === team && p.role !== 'GK');
  for (const p of field) {
    p.pressing = false;
    p.pressSpot = null;
  }
  if (!carrier) {
    // Loose ball: the nearest man goes for it either way.
    const near = field.slice().sort((a, c) => dist2(a, b) - dist2(c, b))[0];
    if (near) {
      near.pressing = true;
      near.pressSpot = { x: b.x + b.vx * 0.35, y: b.y + b.vy * 0.35 };
    }
    return;
  }
  const byDist = field.slice().sort((a, c) => dist2(a, carrier) - dist2(c, carrier));
  const first = byDist[0];
  first.pressing = true;
  first.pressSpot = { x: carrier.x + carrier.vx * 0.35 - game.teams[carrier.team].dir * 0.6, y: carrier.y + carrier.vy * 0.35 };
  if (mode.men < 2) return;
  // The second man stands in the lane to the carrier's best option: the cover shadow.
  const lanes = game.tick % 6 === 0 || !game.pressLanes ? passOptions(game, carrier).slice(0, 2) : game.pressLanes;
  game.pressLanes = lanes;
  lanes.forEach((lane, i) => {
    const man = byDist[i + 1];
    if (!man || i + 2 > mode.men) return;
    man.pressing = true;
    const u = 0.38;
    man.pressSpot = { x: carrier.x + (lane.m.x - carrier.x) * u, y: carrier.y + (lane.m.y - carrier.y) * u };
  });
}

// How boxed-in the carrier is: the number of opponents within 4 m.
export function trapCount(game, carrier) {
  let n = 0;
  for (const o of game.players) {
    if (o.team !== carrier.team && Math.hypot(o.x - carrier.x, o.y - carrier.y) < 4) n++;
  }
  return n;
}

// A standing tackle or a slide. Fresher legs, a second presser and coming from the front all help.
export function tackle(game, p, slide = false) {
  const b = game.ball;
  const carrier = b.owner;
  if (!carrier || carrier.team === p.team) return false;
  const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
  if (d > (slide ? 2.6 : 1.7)) return false;
  const front = Math.cos(Math.atan2(p.y - carrier.y, p.x - carrier.x) - carrier.face);
  const help = trapCount(game, carrier) - 1;
  let chance = 0.42 + 0.2 * (p.stamina - carrier.stamina) + 0.12 * Math.max(0, front) + 0.11 * help;
  if (slide) chance += 0.14;
  if (game.rand() < chance) {
    winBall(game, p, carrier);
    return true;
  }
  p.stumble = slide ? 1.1 : 0.55;
  return false;
}

// AI pressers tackle when they get close, a few times a second at most.
export function aiTackles(game, dt) {
  const carrier = game.ball.owner;
  if (!carrier || game.ballDeadFor != null) return;
  for (const p of game.players) {
    if (!p.pressing || p.team === carrier.team || p.human || p.stumble > 0) continue;
    const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
    if (d < 1.7 && game.rand() < dt * 2.2) {
      if (tackle(game, p, false)) return;
    }
  }
}

function winBall(game, p, carrier) {
  const b = game.ball;
  b.owner = p;
  b.lastTouch = p;
  b.flight = null;
  carrier.stumble = 0.7;
  const st = game.stats[p.team];
  st.pressesWon++;
  const since = game.time - (game.lostAt[p.team] ?? -99);
  if (since < 6) game.feed(`PRESS WON IN ${since.toFixed(1)} s`, p.team, `${p.short} wins it back`);
  game.sound?.tackle();
}

function dist2(a, b) {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}
