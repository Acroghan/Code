# Highglass

An incremental game about building a mountaintop observatory, built from the project's progression
map. Open `index.html` in a browser; there is no build step.

- `game.js` holds the rules. Buildings, Works and Constellations are plain data at the top. `calc()`
  derives every rate from the state and the phase of the sky, `flip()` handles dawn and dusk, and
  the tuning constants sit in the first lines of the file.
- `style.css` holds the look. `index.html` is the page shell and the sky scene.

The sky runs an 80 second cycle. Miners dig Stone (full rate by day, half at night), Frost Traps
collect only at night, Masons cut 4 Stone into a Block, Grinders turn 2 Stone and 3 Frost into a
Lens, and Telescopes gather Starlight at night. 50 Starlight at dusk draws a comet, whose patrons
buy up to 30 Blocks or Lenses for Coin. Seven Works each replace one of those rules. Finishing the
Great Telescope earns Constellations, which buy rule changes that carry over to the next peak.

Differences from the progression map, all open to change:

- Ice Trade adds a separate Frost order of 60 per comet at 1 Coin each. The falling and recovering
  prices are not built, because with a fixed demand of 30 they made the Work a loss.
- Twilight Bell rings once per dawn or dusk.
- Two filler Works (Steel Picks, Wide Nets) and output doubling at 10, 25 and 50 of a building.
- Constellation prices are 1, 2 and 3. The game saves and grants up to two hours of offline progress.

`window.highglass` exposes the state and `advance(seconds)` for playtesting from the console.
