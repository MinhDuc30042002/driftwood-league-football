// The team's shape: a 4-3-3 that slides with the ball, pushes up and spreads out with it,
// drops and narrows without it, and sends its forwards in behind when a midfielder looks up.
// Also the AI on the ball: shoot, pass into the best lane, or carry it into space.

import { PITCH } from './broadcastCamera.js';
import { passOptions, playPass, nearestOpponent } from './passingLanes.js';
import { aiWantsShot, shoot, aimSpot } from './shotThatRises.js';
import { topSpeed, turnRate } from './staminaDrain.js';
import { PRESS_MODES } from './pressingTrap.js';

// u: 0 own goal line .. 1 opponent's; v: 0 near touchline .. 1 far touchline.
export const FORMATION = [
  { num: 1, role: 'GK', u: 0.02, v: 0.5 },
  { num: 2, role: 'DF', u: 0.24, v: 0.12 },
  { num: 4, role: 'DF', u: 0.19, v: 0.37 },
  { num: 5, role: 'DF', u: 0.19, v: 0.63 },
  { num: 3, role: 'DF', u: 0.24, v: 0.88 },
  { num: 6, role: 'MF', u: 0.36, v: 0.5 },
  { num: 8, role: 'MF', u: 0.44, v: 0.28 },
  { num: 10, role: 'MF', u: 0.46, v: 0.72 },
  { num: 7, role: 'FW', u: 0.64, v: 0.13 },
  { num: 9, role: 'FW', u: 0.7, v: 0.5 },
  { num: 11, role: 'FW', u: 0.64, v: 0.87 },
];

export function makeSquad(team, names) {
  return FORMATION.map((f, i) => ({
    team,
    num: f.num,
    role: f.role,
    home: { u: f.u, v: f.v },
    name: names[i],
    short: names[i].split(' ').pop().toUpperCase(),
    x: 0, y: 0, vx: 0, vy: 0, speed: 0, face: 0, dir: 1,
    stamina: 1, distance: 0, sprinting: false, pressing: false, pressSpot: null,
    think: 0, hold: 0, carried: 0, kickAnim: 0, stumble: 0, run: Math.random() * 6, dive: null, human: false,
  }));
}

export function toPitch(team, u, v) {
  const x = team.dir > 0 ? u * PITCH.L : (1 - u) * PITCH.L;
  return { x, y: v * PITCH.W };
}

// Where this man wants to be right now, from the ball, possession and the press line.
export function shapeSpot(game, p) {
  const team = game.teams[p.team];
  const b = game.ball;
  const ballU = team.dir > 0 ? b.x / PITCH.L : 1 - b.x / PITCH.L;
  const ballV = b.y / PITCH.W;
  const ours = b.owner ? b.owner.team === p.team : game.move.team === p.team;
  let u;
  let v;
  if (ours) {
    u = p.home.u + 0.14 + (ballU - 0.45) * 0.55;
    v = 0.5 + (p.home.v - 0.5) * 1.12 + (ballV - 0.5) * 0.18;
    if (p.role === 'FW') {
      const line = defensiveLine(game, 1 - p.team);
      const runBehind = b.owner && b.owner !== p && b.owner.role !== 'DF' && Math.sin(game.time * 0.9 + p.num) > 0.25;
      u = Math.min(u, line + (runBehind ? 0.07 : -0.01));
      p.runningBehind = runBehind;
    }
  } else {
    u = p.home.u * 0.92 + (ballU - 0.5) * 0.46 + PRESS_MODES[team.press].line;
    v = 0.5 + (p.home.v - 0.5) * 0.74 + (ballV - 0.5) * 0.32;
    p.runningBehind = false;
  }
  if (p.role === 'DF') u = Math.min(u, ballU + (ours ? 0.05 : -0.02));
  u = Math.max(0.03, Math.min(0.94, u));
  v = Math.max(0.03, Math.min(0.97, v));
  return toPitch(team, u, v);
}

// The deepest outfield defender's u, seen from the attacking team: the line to run in behind.
function defensiveLine(game, defTeam) {
  const att = game.teams[1 - defTeam];
  let last = 0.5;
  for (const o of game.players) {
    if (o.team !== defTeam || o.role === 'GK') continue;
    const u = att.dir > 0 ? o.x / PITCH.L : 1 - o.x / PITCH.L;
    last = Math.max(last, u);
  }
  return Math.min(0.9, last);
}

// Running: accelerate toward the spot, turn as fast as the legs allow, ease in to arrive.
export function runTo(p, tx, ty, sprint, dt, slow = 1) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const want = d < 0.4 ? 0 : Math.min(topSpeed(p, sprint) * slow, d * 1.6);
  p.sprinting = sprint && want > 5.6;
  steer(p, d > 0.01 ? Math.atan2(dy, dx) : p.face, want, dt);
}

export function steer(p, ang, want, dt) {
  if (want > 0.2) {
    let da = ang - p.face;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    p.face += Math.max(-1, Math.min(1, da)) * Math.min(1, turnRate(p) * dt);
  }
  const acc = want > p.speed ? 6.5 : 11;
  p.speed += Math.max(-acc * dt, Math.min(acc * dt, want - p.speed));
  p.vx = Math.cos(p.face) * p.speed;
  p.vy = Math.sin(p.face) * p.speed;
  p.x = Math.max(-2, Math.min(PITCH.L + 2, p.x + p.vx * dt));
  p.y = Math.max(-2, Math.min(PITCH.W + 2, p.y + p.vy * dt));
  p.run += p.speed * dt * 1.7;
}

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

// Keeper: on the line between ball and goal centre, coming off it as the ball gets close.
export function keeperSpot(game, gk) {
  const team = game.teams[gk.team];
  const gx = team.dir > 0 ? 0 : PITCH.L;
  const b = game.ball;
  const dx = b.x - gx;
  const dy = b.y - PITCH.W / 2;
  const d = Math.hypot(dx, dy) || 1;
  const off = Math.min(5, 0.8 + d * 0.07);
  return { x: gx + (dx / d) * off, y: PITCH.W / 2 + (dy / d) * off * 0.9 };
}
