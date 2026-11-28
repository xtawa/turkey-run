[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/xtawa/turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/xtawa/turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — make.fun turkey-run-game-01

A turkey escape game: the bird is running from becoming Thanksgiving dinner.
The farmer chases from behind, carving knives arc overhead, and the oven waits
in the kitchen. Run 1,500 m through the farmyard, the barn and the kitchen to
reach the woods — or get caught.

## Play

Open `game/index.html` in a desktop browser (any static server, no network).
- **Space / ↑ / Click** — jump (hold for a higher hop)
- **← / →** — shuffle left and right (dodge a knife's landing spot, chase corn)
- **Shift** — dash (a burst of speed that shoves the farmer back)
- **Enter** — start / restart, **M** — mute

HUD: score, distance with a progress bar to the woods, lives (hearts), and a
farmer meter — red means he's right behind you. Corn is points, pumpkins heal.
A hit costs a life and the farmer gains ground; three hits and you're caught.

## Files

- `game/src/main.js` — boot, game loop, title/play/over screens
- `game/src/world.js` — the run: distance, score, lives, spawn director, collisions
- `game/src/turkey.js` — the player: run, jump, dash, squash and stretch
- `game/src/farmer.js` — the chaser: gap, knife throws, grabs, taunts
- `game/src/obstacles.js` — fences, hay bales, crates, the oven, rollers, puddles, knives
- `game/src/pickups.js` — corn and pumpkins
- `game/src/stages.js` — farmyard, barn, kitchen: palettes, backgrounds, difficulty
- `game/src/render.js` — all drawing: world, HUD, title and end screens
- `game/src/audio.js` — synthesized WebAudio sound (no audio files)
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/config.js` — tuning, `game/src/random.js` — seeded RNG

## Screenshots

`screenshots-b64/` holds the rendered captures as base64 text so the repo stays
plain text; `main.ts` decodes them byte-identically into `/output/screenshots/`
at build time.

## Entry

make.fun competition `turkey-run-game-01`. MIT licensed.
