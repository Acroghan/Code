#!/usr/bin/env python3
"""Build app/waylaid/data/static.json: every Waylaid Crate and every Merchant's Favor recipe
with reagents, output item and vendor prices. Run again after a patch changes recipes.

Usage: python3 -I scripts/waylaid_static.py RECIPE_CACHE OUT_DIR
  RECIPE_CACHE  Blizzard recipe dump {recipe_id: {name, profession, makes, qty, reagents}}
                (the wow-forever skill's forever_api.py writes ~/.cache/wow-forever/recipes-us.json)
Needs BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET (placeholders work where a proxy injects them).
"""
import base64, gzip, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
API = "https://us.api.blizzard.com"
ITEM_NS = ("static-forever", "static-classic", "static-classic1x", "static")
_tok = None


def token():
    global _tok
    if not _tok:
        cid = os.environ.get("BLIZZARD_CLIENT_ID", "proxy-injected")
        sec = os.environ.get("BLIZZARD_CLIENT_SECRET", "proxy-injected")
        req = urllib.request.Request(
            "https://oauth.battle.net/token", data=b"grant_type=client_credentials",
            headers={"Authorization": "Basic " + base64.b64encode(f"{cid}:{sec}".encode()).decode(),
                     "Content-Type": "application/x-www-form-urlencoded"})
        with urllib.request.urlopen(req, timeout=30) as r:
            _tok = json.loads(r.read())["access_token"]
    return _tok


def get(path, ns, params=None):
    q = {"namespace": ns + "-us", "locale": "en_US", **(params or {})}
    url = f"{API}{path}?{urllib.parse.urlencode(q)}"
    for attempt in range(4):
        req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token(), "Accept-Encoding": "gzip"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return json.loads(raw)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code in (429, 500, 502, 503, 504) and attempt < 3:
                time.sleep(2 ** attempt)
                continue
            raise


def vendor_each(d):
    """Vendor price of one unit: purchase_price is for a stack of purchase_quantity (vials and drinks sell in fives)."""
    p, q = d.get("purchase_price"), d.get("purchase_quantity") or 1
    if not p:
        return p
    return p // q if p % q == 0 else round(p / q, 2)


def item(item_id):
    for ns in ITEM_NS:
        d = get(f"/data/wow/item/{item_id}", ns)
        if d:
            prev = d.get("preview_item") or {}
            return {"name": d.get("name"), "sell": d.get("sell_price"), "buy": vendor_each(d),
                    "bind": (prev.get("binding") or {}).get("type"),
                    "cls": (d.get("item_class") or {}).get("name"),
                    "inv": (d.get("inventory_type") or {}).get("name"),
                    "ilvl": d.get("level"), "req": d.get("required_level"),
                    "effect": next((s.get("description") for s in prev.get("spells") or [] if s.get("description")), None),
                    "stats": [(s.get("display") or {}).get("display_string") for s in prev.get("stats") or []]}
    return {}


def norm(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def main():
    cache_path, out_dir = sys.argv[1], sys.argv[2]
    src = json.load(open(os.path.join(HERE, "waylaid_sources.json"), encoding="utf-8"))
    rec = json.load(open(cache_path, encoding="utf-8"))
    by_name, name2id, makes = {}, {}, {}
    for r in rec.values():
        by_name.setdefault((r["profession"], norm(r["name"])), r)
        if r.get("makes") and r["makes"].get("id"):
            name2id[r["makes"]["name"].lower()] = r["makes"]["id"]
            makes.setdefault(r["makes"]["id"], []).append(r)
        for x in r["reagents"]:
            name2id[x["name"].lower()] = x["id"]

    def resolve(name):
        if name.lower() in name2id:
            return name2id[name.lower()]
        d = get("/data/wow/search/item", "static-forever", {"name.en_US": name, "_pageSize": 50}) or {}
        for r in d.get("results", []):
            if (r["data"]["name"].get("en_US") or "").lower() == name.lower():
                return r["data"]["id"]
        sys.exit(f"cannot resolve item {name!r}")

    crates = []
    for c in src["crates"]:
        crates.append({**c, "bundles": [{"qty": q, "id": resolve(n), "name": n} for q, n in c["bundles"]]})

    recipes, missing = [], []
    for f in src["recipes"]:
        r = by_name.get((f["prof"], norm(f["name"]))) or by_name.get((f["prof"], norm(f["name"] + "s"))) \
            or by_name.get((f["prof"], norm(f["name"].rstrip("s"))))
        if not r:
            missing.append(f["name"])
            continue
        recipes.append({**f, "y": r.get("qty") or 1, "cat": r.get("category"),
                        "out": (r.get("makes") or {}).get("id"),
                        "mats": [{"id": x["id"], "qty": x["qty"]} for x in r["reagents"]]})
    if missing:
        print("not in Blizzard recipe data:", missing, file=sys.stderr)

    # every item the page prices: fills, reagents, and one level of sub-reagents for craftable reagents
    need = {b["id"] for c in crates for b in c["bundles"]} | {m["id"] for r in recipes for m in r["mats"]}
    craft = {}
    for i in sorted(need):
        opts = [{"y": r.get("qty") or 1, "mats": [{"id": x["id"], "qty": x["qty"]} for x in r["reagents"]]}
                for r in makes.get(i, []) if r["reagents"]]
        if opts:
            craft[i] = opts[:2]
    sub = {m["id"] for opts in craft.values() for o in opts for m in o["mats"]}
    outs = {r["out"] for r in recipes if r["out"]}
    ids = sorted(need | sub | outs | {c["id"] for c in crates} | set(src["extra_price_items"]))
    with ThreadPoolExecutor(12) as ex:
        info = dict(zip(ids, ex.map(item, ids)))
    vendor = set(src["vendor_items"])
    items = {}
    for i in ids:
        it = info[i]
        e = {"n": it.get("name")}
        if i in vendor and it.get("buy"):
            e["v"] = it["buy"]
        if i in craft:
            e["craft"] = craft[i]
        if i in outs:
            e.update({k: it.get(k) for k in ("bind", "cls", "inv", "ilvl", "req", "sell", "effect") if it.get(k) is not None})
            if it.get("stats"):
                e["stats"] = [s for s in it["stats"] if s]
        items[i] = e
    sale_ids = sorted({r["out"] for r in recipes if r["out"] and info[r["out"]].get("bind") != "ON_ACQUIRE"}
                      | {c["id"] for c in crates})
    out = {"built": time.strftime("%Y-%m-%d", time.gmtime()), "note": src["note"], "crates": crates, "recipes": recipes,
           "items": items, "price_ids": ids, "sale_ids": sale_ids}
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "static.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
    print(f"wrote {len(crates)} crates, {len(recipes)} recipes, {len(ids)} priced items, {len(sale_ids)} sale-tracked")


if __name__ == "__main__":
    main()
