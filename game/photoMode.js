// Photo mode (?shot=live|goal|fulltime|menu&seed=N): plays a real match on autopilot, every
// player run by the game's own AI, and stops on the moment asked for: a home attack being built,
// a home goal going in, the final whistle. The menu shot opens the matchday screen.

import { passOptions, pickInDirection } from './play/passingLanes.js';
import { setLens } from './look/broadcastCamera.js';

const FIXTURES = {
  shot: { home: 0, away: 1, ground: 0, length: 0, press: 1 },
  live: { home: 0, away: 1, ground: 0, length: 0, press: 1 },
  goal: { home: 3, away: 2, ground: 1, length: 0, press: 2 },
  fulltime: { home: 5, away: 4, ground: 2, length: 0, press: 1 },
  menu: { home: 0, away: 3, ground: 1, length: 1, press: 1 },
};

function attackU(g, p) {
  return g.teams[p.team].dir > 0 ? p.x / 105 : 1 - p.x / 105;
}

const WANT = {
  live: (g) => {
    const o = g.ball.owner;
    if (g.mode !== 'play' || !o || o.team !== 0 || o.role === 'GK') return false;
    if (g.clock.sec < 30 * 60 || g.move.passes < 3) return false;
    if (o.y < 16 || o.y > 46) return false;
    const u = attackU(g, o);
    if (u < 0.56 || u > 0.8) return false;
    return passOptions(g, o).filter((l) => l.risk < 0.35).length >= 3;
  },
  goal: (g) => g.mode === 'goal' && g.lastGoal.how.includes('PASS MOVE') && g.modeT > 0.5,
  anyGoal: (g) => g.mode === 'goal' && !g.lastGoal.how.includes('OWN') && g.modeT > 0.5,
  fulltime: (g) => g.mode === 'fulltime',
};

function start(api, fx, seed) {
  const g = api.newMatch(fx, seed);
  g.autopilot = true;
  g.clock.running = true;
  api.setKickoff(g, 0);
  return g;
}

// First pass: every home goal scored from a shot, in match after seeded match, is scored by how it
// was made (passes in the move, distance of the strike, height near the goal); the best one wins.
// Second pass: play that same seeded match again to exactly the step where the ball is climbing.
function shotThatScored(api, fx) {
  let best = null;
  for (let seed = api.seed; seed < api.seed + 24; seed++) {
    const g = start(api, fx, seed);
    let cand = null;
    let shotT = null;
    for (let i = 0; i < 60 * 60 * 9; i++) {
      api.step(g, api.STEP);
      const b = g.ball;
      if (g.lastShot && g.lastShot.t !== shotT) {
        shotT = g.lastShot.t;
        cand = null;
      }
      if (g.mode === 'play' && b.flight && b.flight.kind === 'shot' && b.flight.team === 0) {
        const gx = g.teams[0].dir > 0 ? 105 : 0;
        const near = Math.abs(b.x - gx);
        if (near < 9 && near > 2 && (!cand || b.z > cand.z)) {
          const from = Math.abs(g.shotPath[0].x - gx);
          cand = { seed, frame: i, z: b.z, score: g.lastShot.passes * 2 + Math.min(from, 25) / 4 + b.z * 2 + g.lastShot.xg * 10 - (g.lastShot.xg < 0.06 ? 4 : 0) };
        }
      }
      if (g.mode === 'goal' && g.modeT === 0 && g.lastGoal.team === 0 && cand && (!best || cand.score > best.score)) best = cand;
      if (g.mode === 'fulltime') break;
    }
    if (best && best.score > 11) break;
  }
  return best;
}

export function stageShot(name, api) {
  if (name === 'shot') {
    const fx = FIXTURES.shot;
    Object.assign(api.sel, fx, { row: 0 });
    const hit = shotThatScored(api, fx);
    if (hit) {
      const g = start(api, fx, hit.seed);
      for (let i = 0; i <= hit.frame; i++) api.step(g, api.STEP);
      g.autopilot = false;
      if (g.lastShot && g.lastShot.by.team === 0) api.setHuman(g, g.lastShot.by);
      setLens(g.cam, 'close');
      const gx = g.teams[0].dir > 0 ? 105 : 0;
      g.cam.x = gx === 0 ? 17 : 88;
      g.cam.shake = 0;
      g.cam.sx = g.cam.sy = 0;
      return g;
    }
  }
  const fx = FIXTURES[name] ?? FIXTURES.live;
  Object.assign(api.sel, fx, { row: 0 });
  if (name === 'menu') {
    const g = api.newMatch(fx, api.seed);
    g.mode = 'menu';
    g.time = 3.2;
    for (let i = 0; i < 240; i++) api.idle(g, api.STEP);
    return g;
  }
  // Play whole matches, seed after seed, until one of them reaches the moment asked for.
  let want = WANT[name] ?? WANT.live;
  let g = null;
  for (let seed = api.seed; seed < api.seed + 16; seed++) {
    if (name === 'goal' && seed >= api.seed + 8) want = WANT.anyGoal;
    g = api.newMatch(fx, seed);
    g.autopilot = true;
    if (new URLSearchParams(location.search).has('debug')) g.dbg = [[], []];
    g.clock.running = true;
    api.setKickoff(g, 0);
    let found = false;
    for (let i = 0; i < 60 * 60 * 9 && !found; i++) {
      api.step(g, api.STEP);
      found = want(g);
    }
    if (found) break;
  }
  g.autopilot = false;
  if (name === 'live') {
    const o = g.ball.owner;
    if (o) {
      api.setHuman(g, o);
      g.humanHasBall = true;
      g.lanes = passOptions(g, o);
      g.pick = pickInDirection(g.lanes, o, g.teams[0].dir, 0);
    }
  }
  if (name === 'goal' && g.netHit) {
    setLens(g.cam, 'close');
    g.cam.x = g.netHit.gx === 0 ? 13 : 92;
    g.cam.shake = 0;
    g.cam.sx = g.cam.sy = 0;
  }
  return g;
}
