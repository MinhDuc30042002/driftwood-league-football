// Photo mode (?shot=live|goal|fulltime|menu&seed=N): plays a real match on autopilot, every
// player run by the game's own AI, and stops on the moment asked for: a home attack being built,
// a home goal going in, the final whistle. The menu shot opens the matchday screen.

import { passOptions, pickInDirection } from './play/passingLanes.js';
import { setLens } from './look/broadcastCamera.js';

const FIXTURES = {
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

export function stageShot(name, api) {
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
