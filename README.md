# glacier-pass

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/vivivexa/glacier-pass/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/vivivexa/glacier-pass/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**GLACIER PASS: a racing game** — pseudo-3D chase-cam racing over a high alpine pass at noon. Snowfields and dark pines flash past, a turquoise glacier lake glitters at the horizon, and eight rivals fight you for every apex. Brake early for the yellow chevrons, slide the hairpins with the handbrake to charge your boost, then light the nitro down the home straight — past the FINISH gantry, three laps, nine racers, no mercy from the snowbanks.

Three circuits, each with a shape you can read on the minimap: **Glacier Pass** climbs to a hairpin above the lake and dives home through an S-chicane; **Ember Coast** sweeps along dusk-lit cliffs over a copper sea; **Pine Hollow** threads dawn-fog switchbacks where the greedy end up in the trees. Three car classes told apart by silhouette: the winged **Rally Hatch** (drifts on a thought, charges boost fastest), the planted **GT Coupe**, and the open-cage **Ice Buggy** that shrugs off snowbanks and wins flat out. The AI brakes for corners from the road's own curvature, picks the free side to overtake, and rubber-bands so the pack stays a race to the flag. Championship points (25-18-15-12-10-8-6-4-2) stack across races.

Controls: arrow keys / WASD to drive, SPACE to drift, SHIFT for nitro, P pause, R restart, M mute, ENTER to confirm. On-screen pedals work with mouse and touch. Sound is synthesized live with WebAudio — no audio files, no network requests, one static page.

## Run it

```sh
node serve.ts --port 8092
```

Then open http://localhost:8092 in a browser. To produce the submission dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged deterministically with `?shot=cover|start|select|results&seed=7` (see `shots.json`).

---
Built for [make.fun](https://make.fun/c/best-racing-game-20261202-2000) by vivivexa.
