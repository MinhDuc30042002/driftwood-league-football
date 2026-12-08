// Stamina: every one of the 22 has a tank. Sprinting and pressing drain it, walking refills it,
// and a tired player is slower, turns wider and passes and shoots less accurately. Chasing the
// ball all match empties a team; keeping it and moving it on saves legs.

export const DRAIN = {
  sprint: 0.0075, // per second at full sprint, at the 6-minute match's pace
  run: 0.0012,
  press: 0.003, // on top, while assigned to press
  recover: 0.0105, // walking or standing
};

export const PRESS_COST = [0.6, 1, 1.55]; // HOLD, PRESS, TRAP multiply every drain

export function drainStamina(p, dt, pressMode) {
  const cost = PRESS_COST[pressMode] ?? 1;
  let d = 0;
  if (p.sprinting && p.speed > 4.5) d += DRAIN.sprint;
  else if (p.speed > 2.2) d += DRAIN.run;
  if (p.pressing) d += DRAIN.press;
  if (d > 0) p.stamina = Math.max(0.05, p.stamina - d * cost * dt);
  else p.stamina = Math.min(1, p.stamina + DRAIN.recover * dt);
  p.distance += p.speed * dt;
}

// Top speed: 8.2 m/s fresh, about 6.1 m/s empty.
export function topSpeed(p, sprinting) {
  const base = sprinting ? 8.2 : 5.6;
  return base * staminaFactor(p) * (p.role === 'GK' ? 0.85 : 1);
}

export function staminaFactor(p) {
  return 0.74 + 0.26 * Math.min(1, p.stamina / 0.6);
}

// How much wider a tired player's passes and shots spray: x1.0 fresh, up to x2.3 empty.
export function tiredError(p) {
  const t = 1 - p.stamina;
  return 1 + t * t * 1.6;
}

export function turnRate(p) {
  return 7 * (0.55 + 0.45 * p.stamina);
}

export function halfTimeRest(players) {
  for (const p of players) p.stamina = Math.min(1, p.stamina + 0.28);
}

export function teamStamina(players, team) {
  const mine = players.filter((p) => p.team === team && p.role !== 'GK');
  return mine.reduce((s, p) => s + p.stamina, 0) / Math.max(1, mine.length);
}
