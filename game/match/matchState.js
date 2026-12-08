// The state of a match: both teams, all 22 players, the ball, the clock, the camera, the crowd and
// the numbers kept for the full-time card. Also who the human controls, and the seeded dice.

import { makeStadiumSound } from '../feel/stadiumSound.js';
import { makeCrowd, gasp } from '../feel/crowdReacts.js';
import { makeBall } from '../feel/ballPhysics.js';
import { makeClock } from './matchClock.js';
import { makeCamera } from '../look/broadcastCamera.js';
import { GROUNDS, pickKits, squadNames } from '../look/clubsAndKits.js';
import { makeSquad } from '../team/teamShape.js';

export const STEP = 1 / 60;
export const live = { game: null };
export const sound = makeStadiumSound();
export const sel = { home: 0, away: 1, ground: 0, length: 1, press: 1, formation: 0, row: 0 };

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newStats() {
  return { finalThird: 0, possession: 0, passes: 0, passTries: 0, longestMove: 0, shots: 0, onTarget: 0, xg: 0, pressesWon: 0, saves: 0 };
}

function newMatch(s, seed = Date.now() % 100000) {
  const rand = mulberry32(seed);
  const g = {
    mode: 'menu', time: 0, tick: 0, rand, seed,
    teams: [
      { club: s.home, dir: 1, press: s.press, score: 0 },
      { club: s.away, dir: -1, press: 1, score: 0 },
    ],
    kits: pickKits(s.home, s.away),
    menuKits: pickKits(s.home, s.away),
    ground: GROUNDS[s.ground],
    clock: makeClock(s.length, rand),
    cam: makeCamera('match'),
    ball: makeBall(),
    stats: [newStats(), newStats()],
    move: { team: 0, passes: 0, metres: 0, switches: 0 },
    events: [],
    goals: [],
    lostAt: [-99, -99],
    human: null,
    humanHasBall: false,
    charge: null,
    save: null,
    lastShot: null,
    restart: null,
    netHit: null,
    modeT: 0,
    idleT: 0,
    lanes: [],
    pick: null,
    ui: [],
    sound,
  };
  g.formations = [s.formation ?? 0, Math.floor(rand() * 3)];
  g.players = [...makeSquad(0, squadNames(rand), g.formations[0]), ...makeSquad(1, squadNames(rand), g.formations[1])];
  g.crowd = makeCrowd(s.home, s.away, rand);
  g.crowd.gasp = (a) => gasp(g.crowd, a);
  g.feed = (title, team, detail) => g.events.push({ title, team, detail, t: g.time });
  return g;
}

function setHuman(g, p) {
  if (g.human) g.human.human = false;
  if (g.autopilot) p = null;
  g.human = p;
  if (p) p.human = true;
}

function nearestTo(g, team, at, except = null) {
  let best = null;
  let bd = 1e9;
  for (const p of g.players) {
    if (p.team !== team || p === except || p.role === 'GK') continue;
    const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

export { mulberry32, newMatch, setHuman, nearestTo };
