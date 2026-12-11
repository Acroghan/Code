# Highglass

An incremental game about building a mountaintop observatory, built from the project's progression
map. Open `index.html` in a browser; there is no build step.

- `game.js` holds the rules. Buildings, Works and Constellations are plain data at the top. `calc()`
  derives every rate from the state and the phase of the sky, `flip()` handles dawn and dusk, and
  the tuning constants sit in the first lines of the file.
- `style.css` holds the look. `index.html` is the page shell and the sky scene.

Miners dig Stone (full rate by day, half at night), Frost Traps collect only at night, Masons cut
4 Stone into a Block, Grinders turn 2 Stone and 3 Frost into a Lens, and Telescopes gather Starlight
at night. 50 Starlight at dusk draws a comet, whose patrons place separate orders for Blocks and
Lenses and pay Coin. Works each replace or bend one of those rules. Finishing the Great Telescope
earns Constellations and lets you choose the next mountain.

## Mountains

A new game starts on the Foothill. After that you pick the mountain, which sets the length of the
climb. Times are from a scripted bot that buys sensibly and barely clicks.

| Mountain | Bot time | Day and night | Cost scale | Constellations | Modifier |
| --- | --- | --- | --- | --- | --- |
| Outcrop | 33 min | 60 s each | x0.35 | 2 | none |
| Foothill | 1 h | 75 s each | x1 | 3 | none |
| Long Ridge | 2 h | 100 s each | x4 | 8 | none |
| High Peak | 4 h 40 | 150 s each | x12 | 20 | Traps +50%, Miners -25% |
| Cloud Crown | 8 h | 200 s each | x22 | 36 | Telescopes -50%, Masons +25% |
| The Roof | 14 h 20 | 240 s each | x40 | 60 | Miners and Masons -25%, Telescopes x2 |

Cost scale multiplies the Great Telescope and every Work paid in Coin. Every Constellation ever
earned lifts all building output by 2% on every later peak, spent or not. Constellations also buy
seven lasting rule changes. The Steward (a Work) sells to patrons automatically, so long mountains
can run unattended, and offline progress covers up to 12 hours.

Differences from the progression map, all open to change:

- The cycle length depends on the mountain (see above) instead of a fixed 80 seconds, after
  playtest feedback that 80 felt rushed. The Orrery holds a phase for 30 seconds.
- Peak length, mountain choice, the 2% carry-over and four extra Constellations are new.
- Patrons order Blocks and Lenses separately (30 Blocks and 10 Lenses, plus 10 and 5 for every
  Telescope) instead of 30 goods in total, so cheap Blocks cannot fill the whole order.
- Ice Trade adds a Frost order of 60 per comet at 1 Coin each. The falling and recovering prices
  are not built.
- Twilight Bell rings once per dawn or dusk.
- Frost was piling up unused while Stone ran short, so Traps catch 0.3 a second, Night Shift adds
  2% per Miner, and Frost Wedging gives 1% per 50 Frost held, up to double.
- Extra Works: Steel Picks, Wide Nets, Steward, Rope Teams, Cold Forge and Guild Charter. Output
  doubles at 10, 25, 50, 100 and 200 of a building.
- The first three Constellation prices are 1, 2 and 3.

`window.highglass` exposes the state and `advance(seconds)` for playtesting from the console.
