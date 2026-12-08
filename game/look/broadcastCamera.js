// The TV gantry camera. Pitch metres (x along the 105 m length, y across the 68 m width from the
// near touchline, z up) are projected in perspective onto the 1280x800 screen. The camera only
// pans along x, so the whole width of the pitch is always in view, far stand at the top.

export const PITCH = { L: 105, W: 68, goalHalf: 3.66, barZ: 2.44 };

export function makeCamera(lens = 'match') {
  const cam = { x: 52.5, aimX: 52.5, F: 1150, D: 56, H: 40, horizon: 0, w: 1280, h: 800, shake: 0, sx: 0, sy: 0 };
  setLens(cam, lens);
  return cam;
}

// A lens fixes how much of the pitch fills the screen: near touchline at nearY, far one at farY.
export function setLens(cam, lens) {
  const L = LENSES[lens] ?? LENSES.match;
  cam.F = L.F;
  cam.D = L.D;
  const span = cam.F * (1 / cam.D - 1 / (cam.D + PITCH.W));
  cam.H = (L.nearY - L.farY) / span;
  cam.horizon = L.nearY - (cam.H * cam.F) / cam.D;
  cam.lens = lens;
}

const LENSES = {
  match: { F: 1150, D: 56, nearY: 760, farY: 262 },
  wide: { F: 980, D: 62, nearY: 748, farY: 250 },
  close: { F: 1500, D: 48, nearY: 900, farY: 300 },
};

export function project(cam, x, y, z = 0) {
  const d = Math.max(4, y + cam.D);
  const s = cam.F / d;
  return { x: cam.w / 2 + (x - cam.x) * s + cam.sx, y: cam.horizon + (cam.H - z) * s + cam.sy, s };
}

// Screen point back to the grass (z = 0): how a mouse click becomes a spot on the pitch.
export function screenToPitch(cam, sx, sy) {
  const dy = sy - cam.horizon - cam.sy;
  if (dy <= 1) return null;
  const d = (cam.H * cam.F) / dy;
  return { x: cam.x + ((sx - cam.w / 2 - cam.sx) * d) / cam.F, y: d - cam.D };
}

// Follow the ball, leaning ahead of where it is travelling; a goal shakes the gantry.
export function followBall(cam, ball, dt) {
  const lead = ball.owner ? 4 : 0.55;
  const want = Math.max(24, Math.min(81, ball.x + ball.vx * lead));
  cam.aimX = want;
  cam.x += (cam.aimX - cam.x) * Math.min(1, dt * 2.4);
  if (cam.shake > 0) {
    cam.shake = Math.max(0, cam.shake - dt * 1.6);
    cam.sx = (Math.random() - 0.5) * 14 * cam.shake;
    cam.sy = (Math.random() - 0.5) * 10 * cam.shake;
  } else {
    cam.sx = 0;
    cam.sy = 0;
  }
}

export function polyOnGround(ctx, cam, pts) {
  ctx.beginPath();
  pts.forEach(([x, y, z = 0], i) => {
    const p = project(cam, x, y, z);
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
}
