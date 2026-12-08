// The full-time card (final score, scorers and the match in numbers: possession, passes, longest
// move, shots, expected goals, presses won, distance run, legs left) and the half-time card.

import { CLUBS } from '../look/clubsAndKits.js';
import { drawCrest } from '../look/clubCrests.js';
import { roundRect } from '../look/drawFootballer.js';
import { teamStamina } from '../play/staminaDrain.js';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function text(ctx, s, x, y, size, colour = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function card(ctx, x, y, w, h, a = 0.9) {
  ctx.fillStyle = `rgba(9,14,30,${a})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// The numbers both cards show, home and away side by side.
export function matchNumbers(game) {
  const [a, b] = game.stats;
  const pos = a.possession + b.possession || 1;
  const run = (t) => game.players.filter((p) => p.team === t).reduce((s, p) => s + p.distance, 0) / 1000;
  return [
    ['POSSESSION', `${Math.round((a.possession / pos) * 100)}%`, `${Math.round((b.possession / pos) * 100)}%`, a.possession / pos],
    ['PASSES COMPLETED', `${a.passes}/${a.passTries}`, `${b.passes}/${b.passTries}`, ratio(a.passes, b.passes)],
    ['LONGEST MOVE', `${a.longestMove} passes`, `${b.longestMove} passes`, ratio(a.longestMove, b.longestMove)],
    ['SHOTS (ON TARGET)', `${a.shots} (${a.onTarget})`, `${b.shots} (${b.onTarget})`, ratio(a.shots, b.shots)],
    ['EXPECTED GOALS', a.xg.toFixed(2), b.xg.toFixed(2), ratio(a.xg, b.xg)],
    ['PRESSES WON', `${a.pressesWon}`, `${b.pressesWon}`, ratio(a.pressesWon, b.pressesWon)],
    ['DISTANCE RUN', `${run(0).toFixed(1)} km`, `${run(1).toFixed(1)} km`, ratio(run(0), run(1))],
    ['LEGS LEFT', `${Math.round(teamStamina(game.players, 0) * 100)}%`, `${Math.round(teamStamina(game.players, 1) * 100)}%`, ratio(teamStamina(game.players, 0), teamStamina(game.players, 1))],
  ];
}

function ratio(a, b) {
  return a + b > 0 ? a / (a + b) : 0.5;
}

// Full time: the final score, who scored when, and the match in numbers.
export function drawFullTime(ctx, game) {
  const ui = [];
  ctx.fillStyle = 'rgba(4,8,20,0.5)';
  ctx.fillRect(0, 0, 1280, 800);
  card(ctx, 170, 54, 940, 692, 0.93);
  const [h, a] = game.teams;
  text(ctx, 'FULL TIME', 640, 98, 40, '#ffd34a', 'center', 900);
  text(ctx, `${game.ground.name.toUpperCase()} · ${game.ground.weather} · DRIFTWOOD LEAGUE`, 640, 134, 16, '#9fb3da', 'center', 700);
  drawCrest(ctx, h.club, 300, 210, 86);
  drawCrest(ctx, a.club, 980, 210, 86);
  ctx.font = `900 18px ${FONT}`;
  text(ctx, CLUBS[h.club].name.toUpperCase(), 300, 272, 18, '#fff', 'center', 900);
  text(ctx, CLUBS[a.club].name.toUpperCase(), 980, 272, 18, '#fff', 'center', 900);
  ctx.fillStyle = '#f4f1e8';
  roundRect(ctx, 560, 172, 160, 74, 12);
  ctx.fill();
  text(ctx, `${h.score} – ${a.score}`, 640, 210, 52, '#0b1430', 'center', 900);
  [0, 1].forEach((t) => {
    const goals = game.goals.filter((g) => g.team === t).slice(0, 4);
    goals.forEach((g, i) => text(ctx, `${g.scorer} ${g.minute}' ⚽`.replace(/^(.*) ⚽$/, t ? '⚽ $1' : '$1 ⚽'), t ? 744 : 536, 176 + i * 22, 16, '#dfe6f5', t ? 'left' : 'right', 700));
  });
  const rows = matchNumbers(game);
  rows.forEach(([label, l, r, share], i) => {
    const y = 312 + i * 45;
    text(ctx, label, 640, y, 16, '#9fb3da', 'center', 800);
    text(ctx, l, 300, y + 4, 22, '#fff', 'left', 900);
    text(ctx, r, 980, y + 4, 22, '#fff', 'right', 900);
    const bx = 440;
    const bw = 400;
    ctx.fillStyle = CLUBS[h.club].shirt;
    ctx.fillRect(bx, y + 14, bw * share, 9);
    ctx.fillStyle = game.kits[1].shirt;
    ctx.fillRect(bx + bw * share, y + 14, bw * (1 - share), 9);
  });
  const motm = playerOfTheMatch(game);
  if (motm) text(ctx, `PLAYER OF THE MATCH  ${motm.num} ${motm.name.toUpperCase()} (${CLUBS[game.teams[motm.team].club].short})`, 640, 690, 19, '#ffd34a', 'center', 900);
  text(ctx, 'ENTER rematch · M new fixture · click anywhere to continue', 640, 722, 16, '#b9c6e4', 'center', 700);
  ui.push({ key: 'rematch', x: 170, y: 54, w: 940, h: 692 });
  return ui;
}

function playerOfTheMatch(game) {
  let best = null;
  let score = -1;
  for (const p of game.players) {
    const s = (game.goals.filter((g) => g.by === p).length * 3 + (p.passesMade ?? 0) * 0.05 + (p.wins ?? 0) * 0.4 + p.distance / 3000) * (game.teams[p.team].score >= game.teams[1 - p.team].score ? 1.2 : 1);
    if (s > score) {
      score = s;
      best = p;
    }
  }
  return best;
}

// Half time: the score and three numbers, then the teams change ends.
export function drawHalfTime(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.4)';
  ctx.fillRect(0, 0, 1280, 800);
  card(ctx, 340, 210, 600, 330, 0.92);
  const [h, a] = game.teams;
  text(ctx, 'HALF TIME', 640, 252, 36, '#ffd34a', 'center', 900);
  drawCrest(ctx, h.club, 470, 318, 64);
  drawCrest(ctx, a.club, 810, 318, 64);
  text(ctx, `${h.score} – ${a.score}`, 640, 318, 50, '#fff', 'center', 900);
  matchNumbers(game).filter((r) => ['POSSESSION', 'SHOTS (ON TARGET)', 'LEGS LEFT'].includes(r[0])).forEach(([label, l, r], i) => {
    const y = 392 + i * 36;
    text(ctx, l, 420, y, 20, '#fff', 'left', 900);
    text(ctx, label, 640, y, 15, '#9fb3da', 'center');
    text(ctx, r, 860, y, 20, '#fff', 'right', 900);
  });
  text(ctx, 'Legs recover 28% · teams change ends · ENTER to restart', 640, 510, 15, '#b9c6e4', 'center', 700);
}
