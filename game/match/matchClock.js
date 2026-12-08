// The match clock: two halves of 45 minutes squeezed into a few real minutes, stoppage time shown
// on the board, a whistle for half time and three for full time. The match always ends.

export const LENGTHS = [
  { name: '4 MIN', half: 120 },
  { name: '6 MIN', half: 180 },
  { name: '10 MIN', half: 300 },
];

export function makeClock(lengthIndex = 1, rand = Math.random) {
  const L = LENGTHS[lengthIndex] ?? LENGTHS[1];
  return {
    half: 1,
    sec: 0, // match seconds, 0 .. 5400 plus stoppage
    rate: 2700 / L.half, // match seconds per real second
    added: [1 + Math.floor(rand() * 3), 2 + Math.floor(rand() * 4)],
    running: false,
    over: false,
  };
}

// Advance; returns 'halftime', 'fulltime' or null.
export function tickClock(clock, dt) {
  if (!clock.running || clock.over) return null;
  clock.sec += dt * clock.rate;
  const end = clock.half === 1 ? 2700 + clock.added[0] * 60 : 5400 + clock.added[1] * 60;
  if (clock.sec >= end) {
    clock.running = false;
    if (clock.half === 1) {
      clock.half = 2;
      clock.sec = 2700;
      return 'halftime';
    }
    clock.over = true;
    return 'fulltime';
  }
  return null;
}

export function minute(clock) {
  return Math.floor(clock.sec / 60) + 1;
}

// "63:12", or "45:00 +2" in stoppage time.
export function clockText(clock) {
  const base = clock.half === 1 ? 2700 : 5400;
  const s = Math.min(clock.sec, base);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(Math.floor(s % 60)).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function stoppageText(clock) {
  const base = clock.half === 1 ? 2700 : 5400;
  return clock.sec >= base ? `+${clock.added[clock.half - 1]}` : '';
}

export function halfText(clock) {
  if (clock.over) return 'FULL TIME';
  return clock.half === 1 ? '1ST HALF' : '2ND HALF';
}
