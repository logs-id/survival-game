# Emberfall Hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/logs-id/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/logs-id/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A lone survivor in a forest meadow. Gather by day, build a campfire before
dark, and live through three nights of wolves — then light the signal fire
and be rescued at dawn.

## How to play

- **WASD / arrow keys** — walk
- **E** — gather wood, stone, berries or fibre from a nearby tree, rock, bush or herb
- **Click** — strike toward the pointer (with a spear, wolves fall fast)
- **Q** — eat berries or meat to restore hunger
- **C** or **1–5** — open crafting / build: Campfire, Torch, Spike Wall, Spear, Signal Fire
- **P / Esc** — pause
- **R** — restart after game over or victory

Hunger drains over time; at zero it eats your health. Rest by a lit campfire
to heal. Wolves come out at dusk — they fear firelight, chew through spike
walls, and grow bolder each night. Survive 3 nights, then build the Signal
Fire (20 wood + 5 stone) to win.

## Run it

Serve `game/` with any static server and open `index.html` in desktop Chrome,
for example:

```
cd game && python3 -m http.server 8124
```

then open http://localhost:8124/ — no network requests, no build step.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game staged
with `?shot=day|night|craft|dawn`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=20mk1hsy&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
