// The AI on the ball, every few tenths of a second: shoot if the chance is there, pass into the
// best safe lane, or carry the ball into space away from the nearest challenger.

import { PITCH } from '../look/broadcastCamera.js';
import { passOptions, playPass, nearestOpponent } from '../play/passingLanes.js';
import { aiWantsShot, shoot, aimSpot } from '../play/shotThatRises.js';
import { topSpeed } from '../play/staminaDrain.js';
import { steer } from './teamShape.js';

// The AI on the ball: look up every few tenths of a second.
export function aiOnBall(game, p, dt) {
  p.think -= dt;
  const team = game.teams[p.team];
  const gx = team.dir > 0 ? PITCH.L : 0;
  if (p.think > 0) {
    carry(game, p, gx, dt);
    return;
  }
  p.think = 0.28 + game.rand() * 0.3;
  if (p.hold > 0) {
    carry(game, p, gx, dt);
    return;
  }
  const power = aiWantsShot(game, p);
  if (game.dbg) game.dbg[p.team].push(Math.round(Math.hypot(gx - p.x, PITCH.W / 2 - p.y)));
  if (power) {
    shoot(game, p, power, aimSpot(game, p, null));
    return;
  }
  const press = nearestOpponent(game, p);
  const opts = passOptions(game, p);
  const best = opts[0];
  p.carried = (p.carried ?? 0) + 0.4;
  const toGoal = Math.hypot(gx - p.x, PITCH.W / 2 - p.y);
  const drive = toGoal < 40 ? 0.7 : 0;
  const carryValue = (press > 5 ? 1.05 : press > 2.6 ? 0.7 : 0.25) + drive - Math.min(0.6, p.carried * 0.12);
  const safe = opts.find((o) => o.risk < 0.4);
  const pick = press < 2.2 ? best : safe;
  if (pick && (pick.score > carryValue || (press < 2 && pick.risk < 0.6))) {
    const kind = pick.m.runningBehind && pick.d < 34 ? 'through' : pick.kind;
    game.ball.flight = null;
    playPass(game, p, pick.spot, kind);
    game.ball.flight.receiver = pick.m;
    return;
  }
  carry(game, p, gx, dt);
}

// Carry the ball toward goal, leaning away from the nearest challenger.
function carry(game, p, gx, dt) {
  let ax = gx - p.x;
  let ay = PITCH.W / 2 - p.y;
  const l = Math.hypot(ax, ay) || 1;
  ax /= l;
  ay /= l;
  for (const o of game.players) {
    if (o.team === p.team) continue;
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    const d = Math.hypot(dx, dy);
    if (d < 6 && d > 0.01) {
      ax += (dx / d) * (6 - d) * 0.22;
      ay += (dy / d) * (6 - d) * 0.32;
    }
  }
  const sprint = nearestOpponent(game, p) > 3 && p.stamina > 0.35;
  steer(p, Math.atan2(ay, ax), topSpeed(p, sprint) * 0.86, dt);
  p.sprinting = sprint;
}
