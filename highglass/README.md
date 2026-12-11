# Highglass

An incremental game about building a mountaintop observatory, built from the project's progression
map. Open `index.html` in a browser; there is no build step.

- `game.js` holds the rules. Buildings, Works and Constellations are plain data at the top. `calc()`
  derives every rate from the state and the phase of the sky, `flip()` handles dawn and dusk, and
  the tuning constants sit in the first lines of the file.
- `style.css` holds the look. `index.html` is the page shell and the sky scene.

The sky runs a 120 second cycle. Miners dig Stone (full rate by day, half at night), Frost Traps
collect only at night, Masons cut 4 Stone into a Block, Grinders turn 2 Stone and 3 Frost into a
Lens, and Telescopes gather Starlight at night. 50 Starlight at dusk draws a comet, whose patrons
place separate orders for Blocks and Lenses and pay Coin. Seven Works each replace one of those
rules. Finishing the Great Telescope earns Constellations, which buy rule changes that carry over
to the next peak.

Differences from the progression map, all open to change:

- The cycle is 60 seconds of day and 60 of night instead of 40 and 40, after playtest feedback that
  80 seconds felt rushed. The Orrery holds a phase for 30 seconds.
- Patrons order Blocks and Lenses separately (30 Blocks and 10 Lenses, plus 10 and 5 for every
  Telescope) instead of 30 goods in total, so cheap Blocks cannot fill the whole order.
- Ice Trade adds a Frost order of 60 per comet at 1 Coin each. The falling and recovering prices
  are not built.
- Twilight Bell rings once per dawn or dusk.
- Frost was piling up unused while Stone ran short, so Traps catch 0.3 a second, Night Shift adds
  2% per Miner, and Frost Wedging gives 1% per 50 Frost held, up to double.
- Two filler Works (Steel Picks, Wide Nets) and output doubling at 10, 25 and 50 of a building.
- Constellation prices are 1, 2 and 3. The game saves and grants up to two hours of offline progress.

`window.highglass` exposes the state and `advance(seconds)` for playtesting from the console.
