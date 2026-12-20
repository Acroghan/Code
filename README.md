# Prop Curves

Market-implied fantasy football projections built from Kalshi's NFL player and team markets,
benchmarked against Sleeper and ESPN weekly projections.

Published page: https://claude.ai/artifact/FT28fCA23cVAbqGaJizTax

## Layout

- `app/prop-curves.html` — the page. Static HTML; all curve fitting and simulation runs in the browser.
  It loads `data/kalshi-nfl.json` relative to itself.
- `scripts/snapshot.py` — pulls every open Kalshi NFL player ladder and game market plus the Sleeper and
  ESPN projections for the current week, and writes one compact JSON file.
- `app/data/` — snapshot output (ignored by git; it is published alongside the page instead).

## Refreshing the board

    python3 -I scripts/snapshot.py app/data

Takes about four minutes: Kalshi rate-limits to roughly one request per second. Then republish
`app/prop-curves.html` to the artifact URL above with `app/data/kalshi-nfl.json` attached as the
published file `data/kalshi-nfl.json`.

A scheduled task does the same thing on a fixed cadence (see "Refresh schedule" below). The page shows
an amber dot in the top bar when its snapshot is more than six hours old.

## Refresh schedule

A scheduled task refreshes the board once a day at 8:44am Eastern on Wednesday, Thursday, Friday and
Saturday. There are no automatic runs Sunday through Tuesday, since lineups are locked by then; run the
task by hand from the scheduled tasks list in the Claude app whenever fresher numbers are wanted.

The scheduled task does not use this repository. Its prompt carries a copy of `scripts/snapshot.py`,
because sessions started by a scheduled task are not allowed to run code from a freshly cloned repo. If
the script changes here, update the task's prompt to match.

## Why not live?

Kalshi's API returns 403 to any request carrying a browser `Origin` header, so the page cannot call it
directly. The page's "Refresh live" button works only through a relay set under "Live data settings";
a tiny Cloudflare Worker that forwards to Kalshi and adds CORS headers is enough.

## Method

Each strike's yes price (mid of bid and ask) is read as P(stat >= strike). Strikes quoted wider than 30c
are ignored. Yardage ladders get a Weibull or lognormal survival fit (whichever sits closer under
weighted least squares); count ladders (receptions, touchdowns) are read directly. Fantasy points are
scored from the implied means, and the points distribution and touchdown scenarios come from sampling
each stat independently, which understates the spread a little.

---

# Waylaid ledger

A WoW: Forever tool for Waylaid Crates and Merchant's Favor: what each crate costs per Favor at current
auction prices, every Favor recipe with its standing, materials, sale price, profit and estimated sales
per day, and a personal planner for which crates to buy.

Published page: https://claude.ai/artifact/Ya7Lts11cVVYSDvydr7BtM

## Layout

- `app/waylaid/index.html`, `app.css`, `app.js` — the page. Static files; all pricing and planning runs
  in the browser. It loads `data/static.json` and `data/market.json` relative to itself. Tracker
  entries live in the viewer's browser (`localStorage` key `waylaid.v1`). `index.html` is kept small on
  purpose: the scheduled refresh has to read it and send it back on every run.
- `app/waylaid/tools/waylaid_snapshot.py` — the copy of the snapshot script the scheduled task runs.
- `app/waylaid/data/static.json` — the 30 crates with their fills, the 314 Favor recipes with reagents and
  output items, vendor prices. Built by `scripts/waylaid_static.py`; committed, since it only changes
  with a game patch.
- `app/waylaid/data/bis.json` — hand-curated raid flags for consumables (keyed by output item id) and
  enchants (keyed by recipe name, since an enchant makes no item): `core`
  (a named pick in a spec's raid list), `alt` (situational) or `level` (leveling), with who uses the
  item. Taken from the Wowhead and Icy Veins spec guides as shown in search-engine summaries; both
  sites refuse automated readers. Optional: the page works without it. Edit by hand when guides change.
- `scripts/waylaid_sources.json` — curated inputs for the static build: Favor prices, standing
  requirements and crate bundles, taken from guide sites (named in the file).
- `scripts/waylaid_snapshot.py` — downloads one auction house from Blizzard's API and writes
  `market.json` (prices, price ladders, sales estimates) and `state.json` (the listings it needs to
  compare against next time). Both are ignored by git and published alongside the page.

## Refreshing prices

    python3 -I scripts/waylaid_snapshot.py app/waylaid/data --prev-state app/waylaid/data/state.json

`state.json` comes from the published artifact (file `data/state.json`). Then republish
`data/market.json` and `data/state.json` to the artifact; `static.json` stays as it is.

A scheduled task does this three times each evening, an hour apart (01:24, 02:24 and 03:24 UTC).
The auction data refreshes hourly, and sales can only be counted between runs at most three hours
apart, so each evening adds two one-hour sales windows. Runs further apart refresh prices only.

The task runs the copy of the script stored in the artifact (`tools/waylaid_snapshot.py`,
`app/waylaid/tools/` here) and checks its SHA-256 against the one written in the task's prompt before
running it. After changing `scripts/waylaid_snapshot.py`: copy it to `app/waylaid/tools/`, republish
that file, and put the new hash in the task's prompt.

The task's session can only publish data files together with the page, so it saves the page from the
artifact, passes it through `--page` (which cuts away the outer skeleton that publishing tool adds, so
skeletons cannot pile up) and sends it back unchanged. The page in this repository stays the source of
truth: after editing it, republish the changed files from here.

The script needs `BLIZZARD_CLIENT_ID` and `BLIZZARD_CLIENT_SECRET`. In a cloud session whose
environment holds the Blizzard credential for `oauth.battle.net`, any placeholder value works.

## Sales estimates

Blizzard publishes listings, not sales, and most new listings on this house show under two hours left, so a
listing that disappears has usually expired or been reposted. Between two runs the script counts as
sold only: units missing from a listing that is still up, and listings that vanished from at or below
the current cheapest price with too long left to have expired (stackable goods sell cheapest first).
Units posted and bought inside the same window are never seen, so the figure leans low. The page
stretches the observed hourly pace to 24 hours.

## After a patch

    python3 -I scripts/waylaid_static.py ~/.cache/wow-forever/recipes-us.json app/waylaid/data
    python3 -I scripts/waylaid_snapshot.py app/waylaid/data --prev-state STATE --static app/waylaid/data/static.json

The first command needs a fresh recipe dump from the wow-forever skill (`forever_api.py recipes Alchemy
--refresh` rebuilds it). The second keeps the sales history while taking the new item lists. Republish
all three data files.
