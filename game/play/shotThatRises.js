// Shooting: hold to load the shot, release to strike. More power means more pace and more rise:
// a tap is a low drive, a full bar climbs for the top corner, and past the red line it sails over.
// A built MOVE (passingLanes) tightens the spray and leaves the keeper a step late.

import { strike } from '../feel/ballPhysics.js';
import { PITCH } from '../look/broadcastCamera.js';
import { tiredError } from './staminaDrain.js';
import { moveBonus, nearestOpponent } from './passingLanes.js';

const G = 9.81;
export const OVERHIT = 0.9;

// Expected goals from this spot: distance, the angle the goal mouth opens, the pressure, the move.
export function expectedGoal(game, p) {
  const gx = game.teams[p.team].dir > 0 ? PITCH.L : 0;
  const dx = Math.abs(gx - p.x);
  const dy = p.y - PITCH.W / 2;
  const a1 = Math.atan2(dy - PITCH.goalHalf, dx);
  const a2 = Math.atan2(dy + PITCH.goalHalf, dx);
  const open = Math.abs(a2 - a1);
  const d = Math.hypot(dx, dy);
  const pressure = Math.max(0, 1 - nearestOpponent(game, p) / 3.5);
  const bonus = game.move.team === p.team ? moveBonus(game.move) : 0;
  const xg = (1 / (1 + Math.exp(0.17 * (d - 11)))) * Math.pow(open / 0.62, 0.7) * (1 - 0.45 * pressure) * (1 + bonus);
  return Math.max(0.01, Math.min(0.92, xg));
}

// The striker's aim: the corner further from the keeper, or the spot the mouse points at.
export function aimSpot(game, p, mouseY) {
  const gk = keeperOf(game, 1 - p.team);
  const mid = PITCH.W / 2;
  if (mouseY != null) return Math.max(mid - 3.3, Math.min(mid + 3.3, mouseY));
  const side = gk && gk.y > mid ? -1 : 1;
  return mid + side * 2.75;
}

export function shoot(game, p, power, aimY) {
  const b = game.ball;
  const team = game.teams[p.team];
  const gx = team.dir > 0 ? PITCH.L : 0;
  const d = Math.hypot(gx - b.x, aimY - b.y);
  const bonus = game.move.team === p.team ? moveBonus(game.move) : 0;
  const pressure = Math.max(0, 1 - nearestOpponent(game, p) / 3.5);
  const spray = (0.45 + d * 0.05) * tiredError(p) * (1 + pressure * 0.8) * (1 - bonus);
  const y = aimY + gauss(game) * spray;
  const vh = 15 + 17 * power;
  const T = d / vh;
  let h = 0.25 + 1.85 * power + gauss(game) * spray * 0.35;
  if (power > OVERHIT) h += (power - OVERHIT) * 38;
  h = Math.max(0.1, h);
  const vz = (h + (G * T * T) / 2) / T;
  const ang = Math.atan2(y - b.y, gx - b.x);
  const curl = (aimY - b.y) * 0.08 * (game.rand() - 0.3);
  strike(b, p, Math.cos(ang) * vh, Math.sin(ang) * vh, vz, curl, 'shot');
  const xg = expectedGoal(game, p);
  game.shotPath = [{ x: b.x, y: b.y, z: b.z }];
  game.lastShot = { by: p, xg, speed: vh, power, rise: h, passes: game.move.team === p.team ? game.move.passes : 0, t: game.time };
  game.stats[p.team].shots++;
  game.stats[p.team].xg += xg;
  // The ticker names the strike as it leaves the boot, and the move that made it.
  const built = game.lastShot.passes;
  game.feed(built > 1 ? `SHOT AFTER A ${built}-PASS MOVE` : 'SHOT', p.team, `${p.short} from ${Math.round(d)} m · xG ${xg.toFixed(2)}`);
  if (Math.abs(y - PITCH.W / 2) < PITCH.goalHalf && h < PITCH.barZ) game.stats[p.team].onTarget++;
  p.kickAnim = 0.35;
  game.sound?.kick(0.9);
  keeperReacts(game, p.team, ang, vh, vz, bonus);
}

// The keeper reads the shot: a reaction time, then a dive. If he can get a glove to the crossing
// point in time, the save is set for the moment the ball reaches him.
function keeperReacts(game, shooterTeam, ang, vh, vz, bonus) {
  const gk = keeperOf(game, 1 - shooterTeam);
  if (!gk) return;
  const b = game.ball;
  const vx = Math.cos(ang) * vh;
  const vy = Math.sin(ang) * vh;
  const t = Math.abs((gk.x - b.x) / (vx || 1e-3));
  const yc = b.y + vy * t;
  const zc = Math.max(0, vz * t - (G * t * t) / 2);
  const react = 0.24 + bonus * 0.45;
  const need = Math.max(0, Math.abs(yc - gk.y) - 1.1) + Math.max(0, zc - 1.9) * 0.8;
  const can = need <= Math.max(0, t - react) * 6.2 && zc < 2.6;
  const handsOK = game.rand() < 0.84 - vh * 0.008;
  gk.dive = { t: 0, at: t, y: yc, z: zc, side: Math.sign(yc - gk.y) || 1 };
  game.save = can && handsOK && t > 0.12 ? { at: t, by: gk } : null;
}

// Called each step while a shot is in the air: the keeper's glove meets it on time.
export function resolveSave(game) {
  const s = game.save;
  const b = game.ball;
  if (!s || !b.flight || b.flight.kind !== 'shot') return;
  if (b.flight.t < s.at) return;
  game.save = null;
  const gk = s.by;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp < 17 && game.rand() < 0.6) {
    b.owner = gk;
    b.flight = null;
    game.feed('SAVED AND HELD', gk.team, `${gk.short} gathers`);
  } else {
    const away = game.teams[gk.team].dir;
    b.vx = away * (4 + game.rand() * 5);
    b.vy = (game.rand() - 0.5) * 14;
    b.vz = 2 + game.rand() * 3;
    b.lastTouch = gk;
    b.flight = { kind: 'parry', from: { x: b.x, y: b.y }, t: 0, team: gk.team, peak: b.z };
    game.feed('PARRIED', gk.team, `${gk.short} tips it away`);
  }
  game.stats[gk.team].saves++;
  game.crowd.gasp(0.7);
  game.sound?.save();
}

// Should the AI striker pull the trigger from here?
export function aiWantsShot(game, p) {
  const gx = game.teams[p.team].dir > 0 ? PITCH.L : 0;
  const d = Math.hypot(gx - p.x, PITCH.W / 2 - p.y);
  if (d > 33) return 0;
  const xg = expectedGoal(game, p);
  const space = nearestOpponent(game, p);
  if (xg > 0.06 || (d < 20 && space < 2.4) || (d < 30 && space > 3.5 && game.rand() < 0.45)) return Math.min(0.88, 0.42 + d * 0.016);
  return 0;
}

export function keeperOf(game, team) {
  return game.players.find((p) => p.team === team && p.role === 'GK');
}

function gauss(game) {
  const r = game.rand;
  return (r() + r() + r() - 1.5) * 1.15;
}
