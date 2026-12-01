# LAMPU TERAKHIR — 7 Malam di Pulau Karang Api

[![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dockerhack/lampu-terakhir-survival/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dockerhack/lampu-terakhir-survival/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200/leaderboard)

Pak Darma is the last keeper of the lighthouse on Pulau Karang Api, a tiny Indonesian island. He must keep the lamp burning for seven nights: by day he gathers driftwood, oil and fish from the beach and the jetty; by night the lamp's beam is the only thing holding back the sea wraiths. Every litre of oil is either light or a cooked meal — never both. Mbak Sari, the mainland radio operator, calls each dawn with the forecast and the countdown to the rescue boat KM Cahaya, and on the seventh night Ratu Laut herself rises from the sea.

The game is a complete survival loop in one 1280×720 canvas: a day/night cycle, hunger and health, a four-slot inventory with a big oil gauge, fishing with a strike window, cooking at the campfire, four crafting recipes, two storm nights, wraith AI that the mouse-aimed beam pushes back and dissolves, and a night-seven boss who splits into three wraiths. All art is flat hand-painted canvas drawing and all sound is WebAudio synth — no files loaded from outside the game.

## Run it

Serve `game/` with any static server and open `game/index.html` in a desktop browser, for example:

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080. Move with WASD or the arrow keys, aim the lamp beam with the mouse, E to interact, gather, fish, cook and repair, Q to eat, B for the build menu, Space to dash, P to pause, M to mute.

---

Built for [make.fun](https://make.fun/?ref=tp952n5s) — "Make the best survival game" (best-survival-game-20261130-2200).
