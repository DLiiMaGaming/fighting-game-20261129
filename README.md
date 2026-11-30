[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/DLiiMaGaming/fighting-game-20261129/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/DLiiMaGaming/fighting-game-20261129/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

An original two-player fighting game built for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) (also listed at https://make.fun/c/best-two-player-fighting-game-20261129-1200). Two fighters on one keyboard, best-of-3 rounds, health bars, a timer, and a round that ends with a winner. No network requests, no assets to download — plain static files under `game/`, playable offline in desktop Chrome.

## v2 — what changed from v1

- **Silhouettes:** Ember now wears pointed flame pauldrons and a tattered flame cape; Tide has a broad wave shoulder bar and a diagonal wave sash — the two read apart at a glance, even in a thumbnail.
- **Fixed Tide's heavy hook:** v1 rotated the hook without mirroring, so Tide's hook swung backwards, away from Ember. The hook now always swings toward the opponent.
- **Hits read bigger:** the impact flash core is ~70% larger, a shockwave ring expands from every hit, and damage numbers are larger.
- **CPU variety:** the CPU now mixes in dash-ins (jump in, knee, heavy on landing), cross-ups (jump over you, sweep from behind) and baits (step back, then jump in) instead of only walking in and poking.
- **Crash fix:** a diving knee that landed mid-attack nulled the active move while the fighter was still in `attack` state, so the next frame read `move.startup` of null and the whole game loop died (the match froze). Landing now keeps the attack timeline, with a guard in the attack case.

## The fighters

- **Ember** — tall, slim, flame crest. Fast feet, faster fists.
- **Tide** — broad, heavy, wave crest. Slow as the deep sea, heavy as the whole ocean behind one punch.

## How to play

Open `game/index.html` (or run `node serve.ts` and open http://localhost:8080).

- **1** — two players on one keyboard · **2** — versus the CPU
- **P1:** A/D move · W jump · S block · F jab · G heavy · R uppercut · V sweep
- **P2:** ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; uppercut · , sweep
- **M** mute · **P** pause · **R** rematch after the match ends

## The moves

| Move | Reach | Damage | Character |
| --- | --- | --- | --- |
| Jab | short | 5 | fast, safe, pokes |
| Heavy hook | long | 11 | slow, big pushback |
| Skyburst uppercut | short | 14 | launches the opponent |
| Low sweep | long | 8 | knocks down |
| Diving knee (air) | medium | 7 | jump-in attack |

Blocking (hold S / ↓) soaks a hit for 1–2 chip damage instead of the full hit. Hits freeze the action for a few frames (hitstop), sparks burst where they land, and a heavy or uppercut shakes the screen.

## Layout

- `game/index.html` — the page; `game/src/main.js` boots the 60 fps loop
- `game/src/config.js` — tuning: speeds, fighters, controls
- `game/src/moves.js` — the move table (reach / damage / startup / recovery)
- `game/src/fighter.js` — fighter state machine and attack timeline
- `game/src/combat.js` — hit resolution, blocking, hitstop
- `game/src/ai.js` — the CPU opponent
- `game/src/effects.js` — hit sparks, block sparks, damage numbers
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/render.js` — stage, vector fighters, HUD
- `game/src/game.js` — match flow: title, rounds, K.O., match end
- `game/src/shots.js` — deterministic screenshot staging (`?shot=`)
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
- `screenshots/` — 4 real renders of the game (cover first)

## License

MIT — see [LICENSE](LICENSE).
