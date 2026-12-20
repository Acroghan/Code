#!/usr/bin/env python3
"""Snapshot one WoW: Forever auction house for the Waylaid ledger page.

Usage:
  python3 -I waylaid_snapshot.py OUT_DIR --prev-state STATE.json      routine run
  python3 -I waylaid_snapshot.py OUT_DIR --init --static static.json  first run, or after static.json changed
  (both --prev-state and --static: keep the sales history but take the item lists from static.json)
  --page SAVED.html   also write OUT_DIR/index.html: the page as saved from the artifact, cut back to
                      its own document in case a publishing tool wrapped it in an outer skeleton

Writes OUT_DIR/market.json (what the page reads) and OUT_DIR/state.json (pass it back as --prev-state
next time). Sales are counted between two runs up to three hours apart (the data refreshes hourly):
units that left at or below the cheapest listing still standing, since stackable goods sell cheapest
first. Runs further apart refresh the prices only.
Needs BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET (placeholders work where a proxy injects them).
"""
import base64, gzip, json, os, sys, time, urllib.parse, urllib.request
from email.utils import parsedate_to_datetime

API = "https://us.api.blizzard.com"
TL = {"SHORT": 0, "MEDIUM": 1, "LONG": 2, "VERY_LONG": 3}
TL_MIN_HOURS = {0: 0, 1: 0.5, 2: 2, 3: 8}    # least time an auction of each class still has left
MAX_GAP_HOURS = 3                            # further apart, too much is posted and sold unseen
NEAR_FLOOR = 1.2                             # "priced to sell": within 20% of the cheap end
KEEP_DAYS = 21


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def token():
    cid = os.environ.get("BLIZZARD_CLIENT_ID", "proxy-injected")
    sec = os.environ.get("BLIZZARD_CLIENT_SECRET", "proxy-injected")
    req = urllib.request.Request(
        "https://oauth.battle.net/token", data=b"grant_type=client_credentials",
        headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{sec}".encode()).decode(),
                 "Content-Type": "application/x-www-form-urlencoded"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read())["access_token"]


def fetch(tok, path):
    url = f"{API}{path}?" + urllib.parse.urlencode({"namespace": "dynamic-forever-us", "locale": "en_US"})
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"Authorization": "Bearer " + tok, "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return json.loads(raw), r.headers.get("Last-Modified")
        except Exception:
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))


def download(house):
    tok = token()
    h, lm = fetch(tok, f"/data/wow/ruleset/2/auctions/{house}")
    c, _ = fetch(tok, f"/data/wow/ruleset/2/auctions/{house}/commodities")
    rows = [(a["id"], a["item"]["id"], round(a["buyout"] / (a.get("quantity") or 1)), a.get("quantity") or 1,
             a.get("time_left")) for a in h.get("auctions") or [] if a.get("buyout")]
    rows += [(a["id"], a["item"]["id"], a["unit_price"], a["quantity"], a.get("time_left"))
             for a in c.get("auctions") or []]
    t = parsedate_to_datetime(lm).timestamp() if lm else time.time()
    return rows, int(t)


def summarize(ls):
    """ls: sorted [(unit_price, qty)] -> min, market (mean of the cheapest 15% of units), qty, n, price ladder."""
    total = sum(q for _, q in ls)
    target, taken, acc = max(1, round(total * 0.15)), 0, 0
    for p, q in ls:
        take = min(q, target - taken)
        if take <= 0:
            break
        acc += p * take
        taken += take
    lad, cum = [], 0
    for p, q in ls:
        cum += q
        if lad and lad[-1][0] == p:
            lad[-1][1] = cum
        else:
            if len(lad) >= 24 or (lad and lad[-1][1] >= 2000):
                break
            lad.append([p, cum])
    return {"min": ls[0][0], "mkt": round(acc / taken), "qty": total, "n": len(ls), "lad": lad}


def sold_between(old, now, gap):
    """Units of one item bought between two snapshots -> (units, value), or None if nothing could be
    judged. old, now: the item's listings then and now, [[auction, unit_price, qty, time_left]].

    Counted as bought: units missing from a listing that is still up (an auction cannot be partly
    cancelled), and listings that vanished from at or below today's cheapest price with too much time
    left to have expired. Stackable goods sell cheapest first, and most auctions here are short, so a
    listing that vanished from higher up was undercut and reposted, cancelled, or ran out. Units
    posted and bought between the two snapshots are never seen, and short auctions that may have
    expired are not counted, so the result leans low."""
    now_q = {a[0]: a[2] for a in now}
    floor = min(a[1] for a in now) if now else summarize(sorted((a[1], a[2]) for a in old))["mkt"] * NEAR_FLOOR
    sold = [(a[2] - now_q[a[0]], a[1]) for a in old if a[0] in now_q and now_q[a[0]] < a[2]]
    sold += [(a[2], a[1]) for a in old if a[0] not in now_q and a[1] <= floor and TL_MIN_HOURS[a[3]] > gap]
    if not sold and not any(a[0] in now_q or TL_MIN_HOURS[a[3]] > gap for a in old):
        return None
    return sum(n for n, _ in sold), sum(n * p for n, p in sold)


def own_page(path):
    """The page's own document, from its doctype to its closing tag, without any outer wrapper."""
    s = open(path, encoding="utf-8").read()
    a = s.find("<!DOCTYPE html>")
    b = s.find("</html>", a)
    if a < 0 or b < 0 or "<title>Waylaid ledger</title>" not in s[a:b] or 'src="app.js"' not in s[a:b]:
        sys.exit("the saved page does not look like the Waylaid ledger page; not writing anything")
    return s[a:b + 7] + "\n"


def main():
    out_dir = sys.argv[1]
    page = own_page(opt("--page")) if opt("--page") else None
    house = int(opt("--house", 110))
    prev = json.load(open(opt("--prev-state"), encoding="utf-8")) if opt("--prev-state") else None
    static = json.load(open(opt("--static"), encoding="utf-8")) if opt("--static") else None
    if not prev and not ("--init" in sys.argv and static):
        sys.exit("need --prev-state STATE.json, or --init --static static.json for a first run")
    src = static or prev
    price_ids, sale_ids = set(src["price_ids"]), set(src["sale_ids"])

    if opt("--raw"):                       # test hook: a saved download instead of a live one
        raw = json.load(open(opt("--raw"), encoding="utf-8"))
        rows, t = raw["rows"], int(parsedate_to_datetime(raw["last_modified"][0]).timestamp())
    else:
        rows, t = download(house)
    if len(rows) < 1000:
        sys.exit(f"only {len(rows)} auctions returned for house {house}; not writing anything")

    by_item, listings = {}, {}
    for aid, iid, p, q, tl in rows:
        if iid in price_ids:
            by_item.setdefault(iid, []).append((p, q))
        if iid in sale_ids:
            listings.setdefault(str(iid), []).append([aid, p, q, TL.get(tl, 0)])
    items = {str(i): summarize(sorted(ls)) for i, ls in by_item.items()}

    sales = (prev or {}).get("sales", {})
    px = (prev or {}).get("px", {})
    runs = (prev or {}).get("runs", [])
    day = time.strftime("%Y-%m-%d", time.gmtime(t))
    note = "first snapshot"
    if prev and prev.get("house") == house:
        gap = (t - prev["t"]) / 3600
        if gap < 0.25:
            note = "auction data has not refreshed since the last run; nothing added to sales"
        elif gap > MAX_GAP_HOURS:
            note = f"{gap:.1f}h since the last run: prices refreshed, too long apart to count sales"
        else:
            for iid, old in prev.get("listings", {}).items():
                got = sold_between(old, listings.get(iid, []), gap) if int(iid) in sale_ids and old else None
                if not got:
                    continue                      # nothing we could have seen sell: no observation
                s = sales.setdefault(iid, {"h": 0, "u": 0, "v": 0, "d": {}})
                s["h"] = round(s["h"] + gap, 2)
                s["u"] += got[0]
                s["v"] += got[1]
                if got[0]:
                    s["d"][day] = s["d"].get(day, 0) + got[0]
            note = f"sales window {gap:.1f}h"
    for iid in sale_ids:
        it = items.get(str(iid))
        if it:
            px.setdefault(str(iid), {})[day] = it["min"]
    cutoff = time.strftime("%Y-%m-%d", time.gmtime(t - KEEP_DAYS * 86400))
    for book in list(px.values()) + [s["d"] for s in sales.values()]:
        for d in [d for d in book if d < cutoff]:
            del book[d]
    runs = (runs + [{"t": t, "note": note}])[-40:]

    os.makedirs(out_dir, exist_ok=True)
    if page:
        with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
            f.write(page)
    stamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(t))
    market = {"house": house, "t": t, "data_time": stamp, "items": items, "sales": sales, "px": px, "runs": runs}
    state = {"house": house, "t": t, "price_ids": sorted(price_ids), "sale_ids": sorted(sale_ids),
             "listings": listings, "sales": sales, "px": px, "runs": runs}
    for name, doc in (("market.json", market), ("state.json", state)):
        with open(os.path.join(out_dir, name), "w", encoding="utf-8") as f:
            json.dump(doc, f, separators=(",", ":"))
    print(f"wrote {len(items)} priced items, data time {stamp}, {note}")


if __name__ == "__main__":
    main()
