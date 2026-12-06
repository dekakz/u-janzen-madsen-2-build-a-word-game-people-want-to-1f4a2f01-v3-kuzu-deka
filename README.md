# Word Echo III — Chain, Rhyme & Mirror

[![Competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dekakz/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-v3-kuzu-deka/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/dekakz/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-v3-kuzu-deka/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)

Word Echo III is a chain game for the make.fun bounty "Build a Word Game People Want to Play". Every word you play must **echo the last letter** of the word before it — and belong to the round's category. New in v3: a **mirror bonus** (a palindrome — LEVEL, RADAR, KAYAK, MADAM — reads the same backwards and pays ×5), a **Mirror Hunt** mode (only palindromes count), and **five new categories** (School & Learning, Money & Business, Time & Calendar, People & Family, Cinema & Stories) for **24 categories and ~5,000 words**.

## The twists

- **Echo chain** — every word starts with the last letter of the word before it.
- **Rhyme ×3** — end your word with the same two letters the last word ended with and it pays triple.
- **Wild ×2** — on the 5th, 10th, 15th… word, any category counts if the word is 7+ letters, and it pays double.
- **Mirror ×5** — a palindrome pays five times. Mirror Hunt takes only palindromes.

## Scale

- 24 categories, ~5,000 distinct words (v2: 18 categories, 2,074 words)
- 6 modes: Classic Chain, Blitz 90, Daily Echo, Zen Chain, Tower Run, Mirror Hunt
- 28 trophies, 8-region journey (Verdant Vale → Starfield), dead-letter auto-rotate

## Play

```sh
node serve.ts --port 8097
# open http://localhost:8097
```

No install, no network, no build step: static files under `game/`, served by any static HTTP server.

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output dir and writes `dossier.json` with the kit's vendored builder. Screenshots live in `screenshots/` (first by name is the cover); `shots.json` lists the four staged scenes.
