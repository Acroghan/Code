# Lantern Marsh

An incremental game prototype. Open `index.html` in a browser; there is no build step.

- `game.js` holds the rules. Buildings and upgrades are plain data at the top, and `calc()` derives
  every rate from the state, so an upgrade that links two systems is one extra term there.
- `style.css` holds the look. `index.html` is the page shell.

Four resources: glow (tapping and most buildings), nectar (Night Blooms), silk (Moth Looms, which
drink nectar) and lore (Owl Scribes). Owning 10, 25, 50 and 100 of a building doubles its output.
The game saves to `localStorage` and grants up to two hours of progress while the page is closed.

`window.marsh` exposes the state and `advance(seconds)` for playtesting from the console.
