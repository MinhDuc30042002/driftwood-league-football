# Driftwood League Football

An 11-a-side football game for a desktop browser. Plain static files with no library and no network request:
every player, pitch, crowd and stadium is drawn on a canvas, and every sound is made with Web Audio.

![A shot rising toward goal at the Kiln Yard](screenshots/1-shot-rising-at-the-kiln-yard.jpg)

| ![Goal at Gullhaven](screenshots/2-goal-at-gullhaven.jpg) | ![The full-time card](screenshots/3-full-time.jpg) | ![Pick your club: 12 clubs, 24 kits](screenshots/4-pick-your-club.jpg) |
|---|---|---|
| Goal at Gullhaven | The full-time card | Pick your club: 12 clubs, 24 kits |

- 12 clubs with 24 kits and their own crests, 6 grounds (snow, dusk and sea fog among them), and 3 formations on the matchday menu.
- Passes show their odds before you play them. Pressing traps, passing lanes and stamina drain are visible on the pitch.
- Shots rise and dip in flight, keepers dive at full stretch, and a telestrator replays the move behind every goal.
- The full-time card shows the score, the longest passing move, xG, presses won and legs left, in type you can read across a room.

Run it: `node serve.ts`, then open http://localhost:8080.

## make.fun result
Entered in make.fun's [best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty (7–8 December 2026).
It placed **23rd of 18,713** in the final, judged by an AI model, and won a $1 USDC prize.
The entry was commit `f12f475` in the history submitted to make.fun. This public copy has the same files,
with every commit signed by MinhDuc30042002 and the contest's anchor file (`.makefun/freshness.json`) left out,
so its commit hashes differ.

`main.ts` hands the game in with make.fun's kit library, vendored at `vendor/makefun-game.ts`.
