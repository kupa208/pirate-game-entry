# Blacktide

[![Bounty](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Rank](https://make.fun/badge/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Repo rank](https://make.fun/badge/best-pirate-game-20261130-1000/kupa208/pirate-game-entry/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![Reward](https://make.fun/badge/best-pirate-game-20261130-1000/kupa208/pirate-game-entry/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

A pirate game for the make.fun bounty
[Make the best pirate game](https://make.fun/bounty/best-pirate-game-20261130-1000).

Captain Mara Voss and the sloop **Saltwind** sail a charted sea. The
wind decides your speed — run before it, never into it. Aim with the
mouse: the gold arc on the water is your broadside. Sink two raiders
to draw out the flagship **Crimson Wake**, then bring home 300 gold.

## What's in the game

- **Real sailing**: W/S trim the sails, A/D work the helm. The wind
  turns and gusts; sailing downwind is fast, beating into it is slow,
  and a hold full of plunder or an extra pair of guns costs speed.
- **Cannon combat**: aim with the mouse — a firing arc is drawn on
  the water — click or Space to fire a broadside. Enemy sloops chase
  and shoot back; island forts open fire when you sail too close.
- **A sea worth exploring**: three charted islands (Skull Rock, Turtle
  Isle, Coral Cay), drifting treasure chests and gold coins, a compass
  rose and sea monsters drawn on the chart, and a minimap that shows
  every sail on the horizon.
- **Cargo and crew**: gold buys repairs, crew (faster reloads),
  cannons (broader broadsides) and hold space at Turtle Isle's port —
  every purchase trades against speed.
- **Win and lose**: sink the Crimson Wake and hoist 300 gold to win;
  lose the Saltwind and the sea keeps your gold.
- **Synthesized WebAudio sound**: cannon fire, splashes, coins,
  creaks and a wind bed that follows the weather. No audio files.

## Layout

- `main.ts` — the hand-in program (Node 22): copies the game into the
  output directory and writes the dossier via the kit's
  `vendor/makefun-game.ts`, which is byte-for-byte the kit's own file.
- `game/` — the playable game: `index.html` plus one file per job in
  `src/`: `config.js` (tuning), `random.js` (seeded RNG), `input.js`
  (keyboard and mouse), `audio.js` (synthesized sound), `wind.js`
  (wind model), `sea.js` (charted sea and compass roses), `ships.js`
  (ships and sailing), `combat.js` (cannonballs, arcs and forts),
  `world.js` (islands, treasure, objectives), `hud.js` (crew panel,
  compass, minimap), `render.js` (camera and layers), `shots.js`
  (deterministic screenshot scenes), `main.js` (loop and screens).
- `screenshots/` — four renders of the game's own deterministic `?shot=`
  scenes: the cover under sail, a broadside battle, treasure at Coral
  Cay, and the victory.
- `serve.ts` — a tiny local server for playing the game.

## Play it locally

```sh
node serve.ts        # then open http://localhost:8080
```

W/S trim sails · A/D steer · mouse aims · click or Space fires ·
E trades at Turtle Isle · P pauses · R restarts.

## License

MIT — see `LICENSE`.
