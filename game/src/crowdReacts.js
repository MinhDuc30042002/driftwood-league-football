// The crowd in the far stand: two ends in their clubs' colours who lean forward as the ball nears
// a goal, leap with scarves up and flashbulbs popping when it crosses the line, and groan at a miss.
// Its sound is made live with WebAudio: a murmur that swells, a roar, a groan, the whistle.

import { PITCH, project } from './broadcastCamera.js';
import { CLUBS } from './kitsAndPlayers.js';

const ROWS = 12;
const PER_ROW = 120;

export function makeCrowd(home, away, rand) {
  const people = [];
  const homeFans = CLUBS[home].fans;
  const awayFans = CLUBS[away].fans;
  for (let r = 0; r < ROWS; r++) {
    for (let i = 0; i < PER_ROW; i++) {
      const x = -14 + (i + (r % 2) * 0.5) * (133 / PER_ROW);
      // The away end sits in the right third of the stand.
      const awayEnd = x > 78;
      const pal = awayEnd ? awayFans : homeFans;
      const neutral = rand() < 0.18;
      people.push({
        x,
        r,
        side: awayEnd ? 1 : 0,
        col: neutral ? ['#d9d2c5', '#4b5563', '#9ca3af', '#7c5e45'][Math.floor(rand() * 4)] : pal[Math.floor(rand() * pal.length)],
        skin: ['#f1c9a5', '#c98f68', '#8d5a3b', '#e7b98f'][Math.floor(rand() * 4)],
        phase: rand() * 6.28,
        scarf: rand() < 0.4,
      });
    }
  }
  return { people, mood: [0.2, 0.2], leap: [0, 0], groan: 0, flash: [], banner: null, t: 0 };
}

// Mood: how close the ball is to each end's target goal. Leap: a goal for that side.
export function crowdFollows(crowd, game, dt) {
  crowd.t += dt;
  const b = game.ball;
  for (let side = 0; side < 2; side++) {
    const dir = game.teams[side].dir;
    const toGoal = Math.abs((dir > 0 ? PITCH.L : 0) - b.x);
    const want = 0.15 + Math.max(0, 1 - toGoal / 40) * 0.75;
    crowd.mood[side] += (want - crowd.mood[side]) * Math.min(1, dt * 1.5);
    crowd.leap[side] = Math.max(0, crowd.leap[side] - dt * 0.18);
  }
  crowd.groan = Math.max(0, crowd.groan - dt * 0.5);
  crowd.flash = crowd.flash.filter((f) => (f.life -= dt) > 0);
  const hot = Math.max(crowd.leap[0], crowd.leap[1]);
  const n = hot > 0.2 ? 6 : crowd.mood[0] + crowd.mood[1] > 1.2 ? 1 : 0;
  for (let i = 0; i < n; i++) {
    if (Math.random() < 0.5) crowd.flash.push({ x: -10 + Math.random() * 125, r: Math.random() * ROWS, life: 0.12 + Math.random() * 0.1 });
  }
  game.sound?.crowd(Math.max(crowd.mood[0], crowd.mood[1]) * 0.6 + hot * 0.9, crowd.groan);
}

// The ball crossed the line: the scoring side's fans erupt.
export function crowdErupts(crowd, side) {
  crowd.leap[side] = 1;
}

export function gasp(crowd, amount) {
  crowd.groan = Math.max(crowd.groan, amount);
}

// The far stand: tiers of seats, a roof, and every fan in it.
export function drawStand(ctx, cam, crowd, ground, game) {
  const y0 = PITCH.W + 5;
  const depth = 22;
  const rise = 14;
  const a = project(cam, -16, y0, 0);
  const b = project(cam, 121, y0, 0);
  const c = project(cam, 121, y0 + depth, rise);
  const d = project(cam, -16, y0 + depth, rise);
  ctx.fillStyle = ground.stand;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fill();
  // Roof
  const r1 = project(cam, -16, y0 + depth, rise + 7);
  const r2 = project(cam, 121, y0 + depth, rise + 7);
  const r3 = project(cam, 121, y0 + 4, rise + 6);
  const r4 = project(cam, -16, y0 + 4, rise + 6);
  ctx.fillStyle = ground.roof;
  ctx.beginPath();
  ctx.moveTo(r1.x, r1.y);
  ctx.lineTo(r2.x, r2.y);
  ctx.lineTo(r3.x, r3.y);
  ctx.lineTo(r4.x, r4.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ground.roof;
  ctx.fillRect(Math.min(c.x, r2.x) - 2, r2.y, 4, c.y - r2.y);
  ctx.fillRect(d.x - 2, r1.y, 4, d.y - r1.y);
  // Fans, back rows first
  const t = crowd.t;
  for (let i = crowd.people.length - 1; i >= 0; i--) {
    const f = crowd.people[i];
    const fy = y0 + 1.2 + (f.r / ROWS) * (depth - 2);
    const fz = 0.6 + (f.r / ROWS) * (rise - 1);
    const p = project(cam, f.x, fy, fz);
    if (p.x < -6 || p.x > cam.w + 6) continue;
    const mood = crowd.mood[f.side];
    const leap = crowd.leap[f.side];
    const bob = Math.max(0, Math.sin(t * (leap > 0.1 ? 13 : 3) + f.phase)) * (leap > 0.1 ? 0.9 * leap : mood * 0.18);
    const standing = leap > 0.1 || mood > 0.7 ? 0.35 : 0;
    const s = p.s;
    const h = s * (0.62 + standing);
    const yy = p.y - bob * s;
    ctx.fillStyle = f.col;
    ctx.fillRect(p.x - s * 0.36, yy - h, s * 0.72, h);
    ctx.fillStyle = f.skin;
    ctx.fillRect(p.x - s * 0.2, yy - h - s * 0.34, s * 0.4, s * 0.34);
    if (f.scarf && leap > 0.15) {
      ctx.fillStyle = f.col;
      ctx.fillRect(p.x - s * 0.6, yy - h - s * 0.85, s * 1.2, s * 0.22);
    }
  }
  for (const fl of crowd.flash) {
    const p = project(cam, fl.x, y0 + 1 + (fl.r / ROWS) * (depth - 2), 1 + (fl.r / ROWS) * rise);
    ctx.fillStyle = `rgba(255,255,240,${Math.min(1, fl.life * 8)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - p.s, p.s * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  // Big flags waved by each end, faster when the crowd is up.
  for (const [fx, side] of [[14, 0], [36, 0], [58, 0], [92, 1]]) {
    const club = side === 0 ? game.teams[0].club : game.teams[1].club;
    const p = project(cam, fx, y0 + 6, 5.5);
    const sway = Math.sin(t * (2 + crowd.mood[side] * 4 + crowd.leap[side] * 8) + fx) * p.s * 1.2;
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = Math.max(1, p.s * 0.08);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + sway * 0.3, p.y - p.s * 3.2);
    ctx.stroke();
    ctx.fillStyle = CLUBS[club].shirt;
    ctx.beginPath();
    ctx.moveTo(p.x + sway * 0.3, p.y - p.s * 3.2);
    ctx.quadraticCurveTo(p.x + p.s * 1.6 + sway, p.y - p.s * 3.4, p.x + p.s * 3 + sway * 1.2, p.y - p.s * 3 + sway * 0.2);
    ctx.lineTo(p.x + p.s * 3 + sway * 1.2, p.y - p.s * 1.8 + sway * 0.2);
    ctx.quadraticCurveTo(p.x + p.s * 1.6 + sway, p.y - p.s * 2.2, p.x + sway * 0.2, p.y - p.s * 2);
    ctx.fill();
  }
}

// Stadium sound, made live: crowd murmur and roar from filtered noise, whistle and kicks from
// oscillators. Starts on the first key or click (browsers keep audio closed until then).
export function makeStadiumSound() {
  let ac = null;
  let bed = null;
  let bedGain = null;
  let groanGain = null;
  let muted = new URLSearchParams(location.search).has('silent');
  const noiseBuf = (c) => {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  function start() {
    if (ac || muted) return;
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
    bed = ac.createBufferSource();
    bed.buffer = noiseBuf(ac);
    bed.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 0.6;
    bedGain = ac.createGain();
    bedGain.gain.value = 0;
    bed.connect(bp).connect(bedGain).connect(ac.destination);
    const low = ac.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 260;
    groanGain = ac.createGain();
    groanGain.gain.value = 0;
    bp.connect(low).connect(groanGain).connect(ac.destination);
    bed.start();
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }
  return {
    start,
    toggle() {
      muted = !muted;
      if (ac) ac[muted ? 'suspend' : 'resume']();
      else start();
      return muted;
    },
    crowd(level, groan) {
      if (!ac) return;
      bedGain.gain.setTargetAtTime(Math.min(0.5, 0.04 + level * 0.3), ac.currentTime, 0.25);
      groanGain.gain.setTargetAtTime(groan * 0.5, ac.currentTime, 0.2);
    },
    whistle(n = 1) {
      for (let i = 0; i < n; i++) setTimeout(() => tone(2300, i === n - 1 ? 0.7 : 0.22, 'square', 0.05, 1.02), i * 320);
    },
    kick(v) {
      tone(110 + v * 40, 0.12, 'sine', 0.25 * v + 0.08, 0.5);
    },
    tackle() {
      tone(180, 0.1, 'triangle', 0.12, 0.6);
    },
    save() {
      tone(140, 0.18, 'sine', 0.3, 0.5);
    },
    post() {
      tone(880, 0.5, 'triangle', 0.12, 0.98);
    },
    roar() {
      if (!ac) return;
      bedGain.gain.cancelScheduledValues(ac.currentTime);
      bedGain.gain.setValueAtTime(0.75, ac.currentTime);
      bedGain.gain.setTargetAtTime(0.18, ac.currentTime + 2.5, 1.2);
    },
  };
}
