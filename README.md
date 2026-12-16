# LOWTIDE

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/fknabila439-crypto/makefun-spot-difference-2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/fknabila439-crypto/makefun-spot-difference-2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**The sea drains one step per find, uncovering drowned clues — a wrong tap floods it back.**

Spot-the-difference where the water level is the clock, the map and the score.
Two near-identical harbor dioramas sit side by side. Every difference you find
drains one tide row, exposing the harbor floor and the wreck relics drowned
under it. Every wrong tap lets the tide back in at an escalating price —
+18s, +32s, +52s — printed in the forecast strip before you click, next to
exactly what the next find will reveal and what it will pay.

- 60 seeded harbors across 6 coasts (night harbors and storm tide included),
  every scene and difference set generated, every difference real
- 12 costed tide tools (Lens, Sonar Ping, Drain Pump, Freeze Tide, Lantern,
  Echo, Gull Scout, Anchor Mark, Silt Sieve, Harbor Bell, Old Chart,
  Moon Pull) — points buy information, never the answer
- 36 wreck relics hidden under the tide rows, 24 medals, atlas chart %
- Forecast strip prices every decision; harbor log explains every event
- Keyboard + mouse, offline static files, no network

Play: serve `game/` with any static server and open `index.html`.
Click a difference on either picture. Keys 1-0/Q/W tools, H hint, A atlas,
N next harbor, R replay, M mute.

Entry for the make.fun bounty "Make the best spot the difference game".
MIT licensed.

v3 adds the ECHO GHOST (the last find keeps rippling on both twins) and a
TIDE FORECAST GAUGE on the meter: FIND → ROW n and WRONG +32s → ROW n+2
arrows print where the water goes on your next two moves before you click.
The mid-course proof pass makes every number thumbnail-readable: the
forecast total and flood price are set large, gauge callouts sit in the
gaps beside the meter (FIND +610 ↓ ROW 3 / WRONG +32s ↑ ROW 5), the last
find carries a big +pts · ROW a→b result label, all picture labels are
laid out clamped and de-collided so nothing is clipped or overlapped,
tool cards and the harbor log fit instead of truncating, the atlas codex
names every recovered relic and the medal shelf names earned and next
medals with conditions, and the result screen prints the full score
ledger (find points, relic clues, tools spent, clear bonus), the medal
rule, medals total and the next harbor.
