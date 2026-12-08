// The team's shape: a 4-3-3 that slides with the ball, pushes up and spreads out with it, drops and
// narrows without it, and sends its forwards in behind the last defender. Also how a man runs.

import { PITCH } from '../look/broadcastCamera.js';
import { PRESS_MODES } from '../play/pressingTrap.js';
import { topSpeed, turnRate } from '../play/staminaDrain.js';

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

// Three shapes to pick from on the menu; every one keeps a 9 and a 10 for the kick-off.
export const FORMATIONS = [
  { name: '4-3-3', slots: FORMATION },
  {
    name: '4-4-2',
    slots: [
      { num: 1, role: 'GK', u: 0.02, v: 0.5 },
      { num: 2, role: 'DF', u: 0.23, v: 0.12 },
      { num: 4, role: 'DF', u: 0.19, v: 0.38 },
      { num: 5, role: 'DF', u: 0.19, v: 0.62 },
      { num: 3, role: 'DF', u: 0.23, v: 0.88 },
      { num: 7, role: 'MF', u: 0.45, v: 0.12 },
      { num: 8, role: 'MF', u: 0.4, v: 0.39 },
      { num: 6, role: 'MF', u: 0.4, v: 0.61 },
      { num: 11, role: 'MF', u: 0.45, v: 0.88 },
      { num: 9, role: 'FW', u: 0.68, v: 0.42 },
      { num: 10, role: 'FW', u: 0.66, v: 0.6 },
    ],
  },
  {
    name: '3-5-2',
    slots: [
      { num: 1, role: 'GK', u: 0.02, v: 0.5 },
      { num: 4, role: 'DF', u: 0.2, v: 0.3 },
      { num: 5, role: 'DF', u: 0.18, v: 0.5 },
      { num: 6, role: 'DF', u: 0.2, v: 0.7 },
      { num: 2, role: 'MF', u: 0.42, v: 0.08 },
      { num: 8, role: 'MF', u: 0.38, v: 0.36 },
      { num: 7, role: 'MF', u: 0.4, v: 0.64 },
      { num: 3, role: 'MF', u: 0.42, v: 0.92 },
      { num: 10, role: 'MF', u: 0.52, v: 0.5 },
      { num: 9, role: 'FW', u: 0.68, v: 0.38 },
      { num: 11, role: 'FW', u: 0.68, v: 0.62 },
    ],
  },
];

export function makeSquad(team, names, formation = 0) {
  return (FORMATIONS[formation] ?? FORMATIONS[0]).slots.map((f, i) => ({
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
