# Astral Drift — Expedition to the Veil Nebula

[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/leosweet/space-exploration-game-entry/rank.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=space-exploration-game-entry)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/leosweet/space-exploration-game-entry/reward.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=space-exploration-game-entry)
[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/r/zhhxa80s)

A complete, original space exploration game that plays offline in a desktop browser — an entry for the [make.fun best space exploration game bounty](https://make.fun/competitions/best-space-exploration-game-20261204-1200).

## The game

You fly the survey ship **SS Wayfarer** through the Veil system, six worlds around the star Helios Prime. Chart all six worlds, bring home **40 ore**, and dock at Meridian Station before the six-minute mission clock runs out.

- **Fly with inertia** — WASD / arrow keys thrust, the mouse aims the nose, click a world to autopilot there. Thrust burns fuel, and fuel is a decision: the belt bites, the star scorches, and only the cryo-ice of Korrigan refines into more.
- **Scan and harvest** — press Q to chart a world in range (a held scan beam), E to harvest its ore. Every discovery lands in the **discovery log** with a mission timestamp.
- **A secret worth the trip** — something broadcasts from the Veil anomaly, and it only answers once five worlds are charted.
- **Complete loop** — title screen, live HUD (fuel, hull, ore, data, artifacts, charted worlds, score, mission clock, star chart minimap), pause, and a victory/defeat debrief with the full expedition log.
- **Original art and sound** — every planet, the ship and the starfield are drawn in code on canvas; every sound is synthesized with WebAudio. No files are loaded over the network.

## Play it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome, press **LAUNCH EXPEDITION**, and fly.

## How it is built

```
game/
  index.html        page shell + HUD DOM
  style.css         interface styling
  src/
    config.js       mission numbers, planets, scoring
    random.js       seeded RNG — one system, every run
    galaxy.js       planets, station, asteroid belt, starfield
    ship.js         inertia, thrust, autopilot, collisions
    scan.js         scanning, harvesting, discovery log
    audio.js        synthesized WebAudio sounds
    render.js       canvas drawing + minimap
    hud.js          HUD figures, log panel, screens
    shots.js        deterministic screenshot scenes (?scene=…)
    main.js         game object, loop, state machine, input
main.ts             program/v1 entrypoint — writes /output + dossier.json
vendor/
  makefun-game.ts   the kit's dossier library, unchanged
screenshots/       real renders of the game's own code
```

`main.ts` runs on Node 22, standard library only:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
