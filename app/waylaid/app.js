"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const STAND = ["Neutral","Friendly","Honored","Revered","Exalted"];
const REP_AT = {Neutral:0, Friendly:3000, Honored:9000, Revered:21000, Exalted:42000};
const PROFS = ["Alchemy","Blacksmithing","Cooking","Enchanting","Engineering","Leatherworking","Tailoring"];
const CUT = 0.05;
const KEY = "waylaid.v1";
const DEFAULTS = {level:60, favor:0, standing:"Neutral", repin:0, share:15, q:[false,false,false],
  skill:{Alchemy:300, Enchanting:300}, owned:{}, targets:{}, profs:["Alchemy","Enchanting"], kind:"all", standingF:"any",
  crateKind:"all", crateSort:["perFavor",1], recipeSort:["pool",-1]};
let S = structuredClone(DEFAULTS), ST = null, MK = null, BIS = {items:{}}, open = {crate:null, recipe:null}, search = "";

function load(seed){
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e){}
  Object.assign(S, saved || seed || {});
  for (const k in DEFAULTS) if (S[k] === undefined) S[k] = structuredClone(DEFAULTS[k]);
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }

/* ---------- money ---------- */
function money(c){
  if (c == null || !isFinite(c)) return '<span class="small">n/a</span>';
  const neg = c < 0; c = Math.round(Math.abs(c));
  const g = Math.floor(c/10000), s = Math.floor(c/100)%100, k = c%100;
  let h = g ? `${g.toLocaleString()}<i class="g">g</i> ${String(s).padStart(2,"0")}<i class="s">s</i>`
        : s ? `${s}<i class="s">s</i> ${String(k).padStart(2,"0")}<i class="c">c</i>` : `${k}<i class="c">c</i>`;
  return `<span class="m${neg?" neg":""}">${neg?"−":""}${h}</span>`;
}
const plain = c => c == null ? "" : (c/10000).toFixed(4);

/* ---------- pricing ---------- */
const it = id => MK.items[id];
const nm = id => (ST.items[id] && ST.items[id].n) || ("item " + id);
/* cost of `qty` units after `used` units are already taken, walking the price ladder */
function ladderCost(id, qty, used = 0){
  const e = it(id); if (!e) return null;
  if (used + qty > e.qty) return null;
  let cost = 0, from = used, to = used + qty, prevCum = 0;
  for (const [p, cum] of e.lad){
    const a = Math.max(from, prevCum), b = Math.min(to, cum);
    if (b > a) cost += (b - a) * p;
    prevCum = cum;
    if (cum >= to) return cost;
  }
  const last = e.lad[e.lad.length-1];
  return cost + (to - Math.max(from, last[1])) * last[0] * 1.15;   /* past the stored ladder: assume 15% dearer */
}
/* cheapest way to get one unit: auction, vendor or crafting it */
function unitCost(id, depth = 0){
  const opts = [], e = it(id), si = ST.items[id] || {};
  if (e) opts.push({c:e.mkt, src:"auction"});
  if (si.v) opts.push({c:si.v, src:"vendor"});
  if (depth < 2 && si.craft) for (const o of si.craft){
    let t = 0, ok = true;
    for (const m of o.mats){ const u = unitCost(m.id, depth+1); if (!u){ ok = false; break; } t += u.c * m.qty; }
    if (ok) opts.push({c:t/o.y, src:"craft"});
  }
  if (!opts.length) return null;
  return opts.reduce((a,b) => b.c < a.c ? b : a);
}

/* ---------- crates ---------- */
function crateRow(c){
  const e = it(c.id);
  const fills = c.bundles.map(b => ({...b, cost: ladderCost(b.id, b.qty), listed: it(b.id) ? it(b.id).qty : 0}));
  const ok = fills.filter(f => f.cost != null).sort((a,b) => a.cost - b.cost);
  const best = ok[0] || null, silver = c.silver || 0;
  const crate = e ? e.min : null;
  const net = best && crate != null ? crate + best.cost - silver : null;
  const lootNet = best ? best.cost - silver : null;
  return {c, fills, best, crate, listed: e ? e.qty : 0, net, perFavor: net != null ? net / c.favor : null,
    lootPer: lootNet != null ? lootNet / c.favor : null, sellEmpty: crate != null ? crate * (1-CUT) : null,
    sold: soldPerDay(c.id), favor: c.favor, name: c.name, tierN: ["Apprentice","Journeyman","Expert","Artisan"].indexOf(c.tier)};
}
let CR = [], FAVOR_C = null, CHEAPEST = null;
function computeCrates(){
  CR = ST.crates.map(crateRow);
  const avail = CR.filter(r => r.perFavor != null && r.c.lvl <= S.level).sort((a,b) => a.perFavor - b.perFavor);
  CHEAPEST = avail[0] || null;
  FAVOR_C = planFavor(120).perFavor ?? (CHEAPEST ? CHEAPEST.perFavor : null);
}
/* buy `need` Favor as cheaply as the listings allow, one crate at a time */
function planFavor(need){
  const used = {}, lines = new Map(); let got = 0, cost = 0, guard = 0;
  while (got < need && guard++ < 2000){
    let pick = null;
    for (const c of ST.crates){
      if (c.lvl > S.level) continue;
      const crate = ladderCost(c.id, 1, used[c.id] || 0); if (crate == null) continue;
      for (const b of c.bundles){
        const fill = ladderCost(b.id, b.qty, used[b.id] || 0); if (fill == null) continue;
        const tot = crate + fill - (c.silver || 0), per = tot / c.favor;
        if (!pick || per < pick.per) pick = {c, b, tot, per};
      }
    }
    if (!pick) break;
    used[pick.c.id] = (used[pick.c.id] || 0) + 1;
    used[pick.b.id] = (used[pick.b.id] || 0) + pick.b.qty;
    got += pick.c.favor; cost += pick.tot;
    const k = pick.c.id + ":" + pick.b.id, l = lines.get(k) || {c:pick.c, b:pick.b, n:0, cost:0};
    l.n++; l.cost += pick.tot; lines.set(k, l);
  }
  return {got, cost, lines:[...lines.values()], perFavor: got ? cost/got : null, short: got < need};
}

const daysText = d => d < 1 ? "under a day" : d < 1.5 ? "1 day" : d.toFixed(0) + " days";
/* ---------- sales ---------- */
function soldPerDay(id){
  const s = MK.sales && MK.sales[id];
  if (!s || s.h < 0.9) return null;
  return {perDay: s.u / s.h * 24, hours: s.h, units: s.u};
}

/* ---------- recipes ---------- */
const rkey = r => r.prof + "|" + r.name;
const BIS_TAG = {core:["bis","BiS"], alt:["alt","situational"], level:["","leveling"]};
const bisTag = x => x.bis ? ` <span class="tag ${BIS_TAG[x.bis.tier][0]}" title="${esc(x.bis.who)}">${BIS_TAG[x.bis.tier][1]}</span>` : "";
let RC = [];
function computeRecipes(){
  RC = ST.recipes.map(r => {
    const o = r.out ? (ST.items[r.out] || {}) : null;
    const kind = !r.out ? "ench" : (o.bind === "ON_ACQUIRE" ? "self" : "sell");
    let mats = 0, ok = true;
    const ml = r.mats.map(m => { const u = unitCost(m.id); if (!u) ok = false; else mats += u.c * m.qty; return {...m, u}; });
    const e = r.out ? it(r.out) : null;
    const price = kind === "sell" && e ? e.min : null;
    const profit = price != null && ok ? price * (1-CUT) * r.y - mats : null;
    const sold = kind === "sell" && r.out ? soldPerDay(r.out) : null;
    const favorGold = FAVOR_C != null ? r.favor * FAVOR_C : null;
    const pool = profit != null && sold ? Math.max(profit,0) * sold.perDay / r.y : (profit != null ? -1 : -2);
    const payCrafts = profit > 0 && favorGold != null ? favorGold / profit : null;
    const perDayMine = profit > 0 && sold ? profit * sold.perDay / r.y * S.share / 100 : null;
    const payDays = perDayMine > 0 && favorGold != null ? favorGold / perDayMine : null;
    const bis = (r.out ? BIS.items[r.out] : BIS.enchants && BIS.enchants[r.name]) || null;
    return {r, o, kind, bis, mats: ok ? mats : null, ml, price, profit, sold, favorGold, pool, payCrafts, payDays,
      listed: e ? e.qty : 0, sellers: e ? e.n : 0, key: rkey(r), name: r.name, favor: r.favor, skill: r.skill,
      repN: r.rep ? REP_AT[r.rep] : 0, soldN: sold ? sold.perDay : -1};
  });
}
const myRep = () => REP_AT[S.standing] + (+S.repin || 0);
const canBuy = x => myRep() >= x.repN;

/* ---------- render: tiles ---------- */
function tiles(){
  const t = [];
  if (CHEAPEST){
    t.push(`<div class="tile"><span class="k">Cheapest Favor now</span><span class="v">${money(CHEAPEST.perFavor)}</span><span class="d">per Favor with ${esc(CHEAPEST.name)}, filled with ${CHEAPEST.best.qty} ${esc(CHEAPEST.best.name)}</span></div>`);
    const p = planFavor(180);
    t.push(`<div class="tile"><span class="k">A 180-Favor recipe costs</span><span class="v">${money(p.cost)}</span><span class="d">in crates and fills at level ${S.level}, buying the cheapest listings first</span></div>`);
  }
  const best = buyFirstList()[0];
  if (best) t.push(`<div class="tile"><span class="k">Buy first</span><span class="v">${esc(best.name)}</span><span class="d">${best.favor} Favor, ${money(best.profit)} profit a craft, about ${best.sold.perDay.toFixed(0)} sold a day</span></div>`);
  else t.push(`<div class="tile"><span class="k">Buy first</span><span class="v">Not enough data</span><span class="d">Sales estimates need a second price snapshot</span></div>`);
  const tg = RC.filter(x => S.targets[x.key] && !S.owned[x.key]);
  const need = tg.reduce((a,x) => a + x.favor, 0);
  t.push(`<div class="tile"><span class="k">My targets</span><span class="v">${Math.max(0, need - (+S.favor||0))} Favor to go</span><span class="d">${tg.length} recipe${tg.length===1?"":"s"} starred, ${+S.favor||0} Favor on hand</span></div>`);
  $("tiles").innerHTML = t.join("");
}

/* ---------- render: crates ---------- */
const sortBy = (rows, [k, dir]) => rows.sort((a,b) => {
  const x = a[k], y = b[k];
  if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
  return (typeof x === "string" ? x.localeCompare(y) : x - y) * dir;
});
function th(cols, sort, table){
  return "<thead><tr>" + cols.map(([k, label, num, tip]) => k
    ? `<th class="${num?"num":""}" ${sort[0]===k?`aria-sort="${sort[1]>0?"ascending":"descending"}"`:""} ${tip?`title="${esc(tip)}"`:""}><button type="button" data-sort="${k}" data-table="${table}">${label}</button></th>`
    : `<th class="${num?"num":""}">${label}</th>`).join("") + "</tr></thead>";
}
function renderCrates(){
  let rows = CR.filter(r => S.crateKind === "all" || r.c.kind === S.crateKind);
  sortBy(rows, S.crateSort);
  const max = Math.max(...rows.map(r => r.perFavor || 0), 1);
  const cols = [["name","Crate"],["favor","Favor",1],["crate","Empty crate",1,"Cheapest listing of the empty crate"],[null,"Cheapest fill"],[null,"Fill cost",1],
    ["net","All in",1,"Crate plus fill, less the silver the turn-in pays"],["perFavor","Per Favor",1],["lootPer","If looted",1,"Cost per Favor when the crate dropped for you and you only buy the fill"],["sellEmpty","Or sell empty",1,"What the empty crate nets after the 5% auction cut"]];
  let h = th(cols, S.crateSort, "crate") + "<tbody>";
  for (const r of rows){
    const c = r.c, locked = c.lvl > S.level;
    h += `<tr class="row" data-crate="${c.id}" tabindex="0" aria-expanded="${open.crate===c.id}">
      <td><span class="name">${esc(c.name)}</span> ${c.kind==="crafted"?'<span class="tag x2">double</span>':""} ${locked?`<span class="tag warn">level ${c.lvl}</span>`:""} ${c.tier==="Artisan"?'<span class="tag" title="Artisan payouts are player-reported, and the silver is unknown">unconfirmed</span>':""}</td>
      <td class="num">${c.favor}</td>
      <td class="num">${money(r.crate)}<div class="small">${r.listed.toLocaleString()} listed</div></td>
      <td>${r.best ? `${r.best.qty} × ${esc(r.best.name)}<div class="small">${r.best.listed.toLocaleString()} listed</div>` : '<span class="small">nothing listed</span>'}</td>
      <td class="num">${r.best ? money(r.best.cost) : ""}</td>
      <td class="num">${money(r.net)}</td>
      <td class="num">${money(r.perFavor)}${r.perFavor!=null?`<div class="meter" style="width:${Math.round(r.perFavor/max*100)}%;margin-left:auto"></div>`:""}</td>
      <td class="num">${money(r.lootPer)}</td>
      <td class="num">${money(r.sellEmpty)}</td></tr>`;
    if (open.crate === c.id){
      h += `<tr class="detail"><td colspan="9"><div class="detailgrid"><div><h3>Every fill it accepts</h3><ul>` +
        r.fills.map(f => `<li>${f.qty} × ${esc(f.name)}: ${f.cost!=null ? money(f.cost) : "not enough listed"} <span class="small">(${f.listed.toLocaleString()} listed${craftNote(f)})</span></li>`).join("") +
        `</ul></div><div><h3>Turn-in</h3><ul><li>${c.favor} Favor${c.silver?` and ${money(c.silver)}`:", silver not published"}</li><li>Needs level ${c.lvl} to open</li><li>${c.kind==="crafted"?"Crafted goods, double Favor":"Gathered goods"}</li>` +
        (r.sold ? `<li>About ${r.sold.perDay.toFixed(0)} empty crates leave the auction house a day</li>` : "") + `</ul></div></div></td></tr>`;
    }
  }
  $("crateTable").innerHTML = h + "</tbody>";
}
function craftNote(f){
  const si = ST.items[f.id]; if (!si || !si.craft) return "";
  const u = unitCost(f.id); if (!u || u.src !== "craft") return "";
  return `; crafting them yourself costs about ${money(u.c * f.qty)}`;
}

/* ---------- render: recipes ---------- */
function recipeRows(){
  const q = search.trim().toLowerCase();
  return RC.filter(x => (!S.profs.length || S.profs.includes(x.r.prof))
    && (S.kind === "all" || (S.kind === "bis" ? !!x.bis : x.kind === S.kind))
    && (S.standingF === "any" || canBuy(x))
    && (!q || x.name.toLowerCase().includes(q) || x.r.mats.some(m => nm(m.id).toLowerCase().includes(q)) || (x.bis && x.bis.who.toLowerCase().includes(q))));
}
function soldCell(x){
  if (x.kind !== "sell") return "";
  if (!x.sold) return '<span class="small">no data yet</span>';
  const early = x.sold.hours < 8 ? ` <span class="tag warn" title="Only ${x.sold.hours.toFixed(1)} hours observed so far">early</span>` : "";
  return `${x.sold.perDay >= 10 ? x.sold.perDay.toFixed(0) : x.sold.perDay.toFixed(1)}${early}`;
}
function renderRecipes(){
  const base = recipeRows();
  /* until sales estimates exist, the profit pool is empty: fall back to profit a craft */
  const rows = sortBy(base, S.recipeSort[0] === "pool" && !base.some(x => x.pool > 0) ? ["profit", -1] : S.recipeSort);
  const cols = [["name","Recipe"],["skill","Skill",1],["repN","Standing"],["favor","Favor",1,"Favor price, and what that Favor costs in gold through the cheapest crates"],
    ["mats","Materials",1,"Cheapest of auction, vendor or crafting the reagent"],["price","Sells for",1,"Cheapest listing on the auction house"],
    ["profit","Profit a craft",1,"Sale price less the 5% auction cut, less materials"],["soldN","Sold a day",1,"Units bought from the cheapest listings between hourly evening snapshots, stretched to a day"],
    ["listed","Listed",1,"Units listed and number of listings"],["payDays","Pays back in",1,"Days for the Favor cost to come back at your share of daily sales"],["pool","Daily profit pool",1,"Profit a craft times estimated units sold a day, across all sellers"],[null,""]];
  let h = th(cols, S.recipeSort, "recipe") + "<tbody>";
  if (!rows.length) h += `<tr><td colspan="12" class="empty">No recipe matches these filters.</td></tr>`;
  for (const x of rows){
    const r = x.r, tgt = !!S.targets[x.key], own = !!S.owned[x.key];
    const sub = x.kind === "ench" ? "Enchant, sold as a service" : x.kind === "self" ? `Binds when made · ${esc(x.o.inv || x.o.cls || "gear")}` : esc(x.o.effect || r.desc || "");
    h += `<tr class="row" data-recipe="${esc(x.key)}" tabindex="0" aria-expanded="${open.recipe===x.key}">
      <td class="wrapc"><span class="name">${esc(r.name)}</span>${bisTag(x)} ${own?'<span class="tag good">owned</span>':""}<div class="small">${esc(r.prof)} · ${sub.length>90?sub.slice(0,88)+"…":sub}</div></td>
      <td class="num">${r.skill}</td>
      <td>${r.rep ? `<span class="tag ${canBuy(x)?"":"warn"}">${r.rep}</span>` : '<span class="small">none</span>'}</td>
      <td class="num">${r.favor}<div class="small">${x.favorGold!=null?money(x.favorGold):""}</div></td>
      <td class="num">${money(x.mats)}</td>
      <td class="num">${x.kind==="sell" ? (x.price!=null?money(x.price):'<span class="small">none listed</span>') : ""}</td>
      <td class="num">${x.profit!=null ? `<span class="${x.profit>0?"pos":"neg"}">${money(x.profit).replace(' neg','')}</span>` : ""}</td>
      <td class="num">${soldCell(x)}</td>
      <td class="num">${x.kind==="sell" ? `${x.listed.toLocaleString()}<div class="small">${x.sellers} listing${x.sellers===1?"":"s"}</div>` : ""}</td>
      <td class="num">${x.payDays!=null ? (daysText(x.payDays)) : (x.payCrafts!=null?`<span class="small">${Math.ceil(x.payCrafts)} crafts</span>`:"")}</td>
      <td class="num">${x.pool>0?money(x.pool):""}</td>
      <td><button class="icon" type="button" data-target="${esc(x.key)}" aria-pressed="${tgt}" aria-label="${tgt?"Remove from":"Add to"} targets: ${esc(r.name)}" title="Target">${tgt?"★":"☆"}</button><button class="icon" type="button" data-own="${esc(x.key)}" aria-pressed="${own}" aria-label="${own?"Unmark":"Mark"} as owned: ${esc(r.name)}" title="Owned">✓</button></td></tr>`;
    if (open.recipe === x.key) h += `<tr class="detail"><td colspan="12">${recipeDetail(x)}</td></tr>`;
  }
  $("recipeTable").innerHTML = h + "</tbody>";
  const seen = Math.max(0, ...Object.values(MK.sales || {}).map(s => s.h || 0));
  $("recipeNote").textContent = `Showing ${rows.length} of ${RC.length} recipes. Sold a day comes from ${seen.toFixed(0)} hour${seen < 1.5 ? "" : "s"} of watching the cheapest listings get bought, stretched to a full day at that pace. It misses anything posted and sold inside the same hour, so it leans low. Give it a week before trusting the slow sellers.`;
}
function recipeDetail(x){
  const r = x.r;
  let h = `<div class="detailgrid"><div><h3>Reagents for ${r.y>1?r.y+" ":""}${esc(r.name)}</h3><ul>` +
    x.ml.map(m => `<li>${m.qty} × ${esc(nm(m.id))}: ${m.u ? `${money(m.u.c*m.qty)} <span class="small">(${money(m.u.c)} each, ${m.u.src})</span>` : '<span class="small">no price, not on the auction house</span>'}</li>`).join("") + `</ul></div>`;
  h += `<div><h3>What it makes</h3><ul>`;
  const bisLi = x.bis ? `<li><strong>${x.bis.tier==="core"?"Raid pick":x.bis.tier==="alt"?"Situational":"Leveling"}:</strong> ${esc(x.bis.who)}.${x.bis.note?" "+esc(x.bis.note):""}</li>` : "";
  if (x.kind === "ench") h += `<li>${esc(r.desc || "An enchant applied straight to a customer's item.")}</li>${bisLi}<li>Cannot be listed. Income is whatever you charge on top of ${money(x.mats)} of materials.</li>`;
  else {
    if (x.o.effect) h += `<li>${esc(x.o.effect)}</li>`;
    h += bisLi;
    if (x.o.stats) h += `<li>${x.o.stats.map(esc).join(", ")}</li>`;
    if (x.kind === "self") h += `<li>Binds when picked up: only the crafter can use it.${x.o.req?` Requires level ${x.o.req}.`:""}</li>`;
    else {
      const e = it(r.out);
      if (e) h += `<li>Cheapest listings: ${e.lad.slice(0,4).map(([p,c],i,a) => `${money(p)} × ${c-(i?a[i-1][1]:0)}`).join(", ")}</li>`;
      if (x.sold) h += `<li>${x.sold.units} left the auction house in ${x.sold.hours.toFixed(1)} h observed</li>`;
      const px = MK.px && MK.px[r.out]; const days = px ? Object.keys(px).sort() : [];
      if (days.length > 1) h += `<li>Lowest price by day: ${days.slice(-7).map(d => `${d.slice(5)} ${money(px[d])}`).join(" · ")}</li>`;
      if (x.o.sell) h += `<li>Vendors pay ${money(x.o.sell)}</li>`;
    }
  }
  h += `</ul></div><div><h3>To buy the recipe</h3><ul><li>${r.favor} Favor${x.favorGold!=null?`, about ${money(x.favorGold)} in crates`:""}</li><li>${r.rep ? `${r.rep} with the camp` : "No reputation needed"}</li><li>${esc(r.prof)} ${r.skill}</li>` +
    (x.payCrafts!=null ? `<li>Pays back after ${Math.ceil(x.payCrafts)} crafts sold</li>` : "") + `</ul></div></div>`;
  return h;
}

/* ---------- render: plan ---------- */
function buyFirstList(){
  return RC.filter(x => x.kind === "sell" && S.skill[x.r.prof] != null && !S.owned[x.key] && x.payDays != null && x.skill <= (+S.skill[x.r.prof]||0))
    .sort((a,b) => a.payDays - b.payDays);
}
function renderPlan(){
  $("profForm").innerHTML = PROFS.map(p => `<label class="check"><input type="checkbox" data-prof="${p}" id="pf-${p}" ${S.skill[p]!=null?"checked":""}> ${p}</label>
    <input type="number" min="1" max="300" id="sk-${p}" data-skill="${p}" value="${S.skill[p] ?? ""}" aria-label="${p} skill" ${S.skill[p]==null?"disabled":""}>`).join("");
  const bf = buyFirstList().slice(0, 6);
  $("buyFirst").innerHTML = bf.length ? `<ol class="list">` + bf.map(x => `<li><span class="name">${esc(x.name)}</span>${bisTag(x)} <span class="small">${esc(x.r.prof)}</span>${canBuy(x)?"":` <span class="tag warn">needs ${x.r.rep}</span>`}<div class="small">${x.favor} Favor (${money(x.favorGold)}), ${money(x.profit)} a craft, about ${x.sold.perDay.toFixed(0)} sold a day, back in ${daysText(x.payDays)}</div></li>`).join("") + `</ol>`
    : `<p class="small">Nothing to rank yet: tick your professions, or wait for the next price snapshot so sales can be estimated.</p>`;
  const tg = RC.filter(x => S.targets[x.key]);
  $("targets").innerHTML = tg.length ? `<ul class="list" style="list-style:none;padding:0">` + tg.map(x => `<li class="check"><input type="checkbox" id="own-${esc(x.key)}" data-own="${esc(x.key)}" ${S.owned[x.key]?"checked":""}><label for="own-${esc(x.key)}"><span class="name">${esc(x.name)}</span> <span class="small">${x.favor} Favor${x.r.rep?", "+x.r.rep:""}</span></label><button class="icon" type="button" data-target="${esc(x.key)}" aria-label="Remove ${esc(x.name)} from targets" title="Remove">×</button></li>`).join("") + `</ul>`
    : `<p class="small">No targets yet.</p>`;
  const open_ = tg.filter(x => !S.owned[x.key]);
  const need = open_.reduce((a,x) => a + x.favor, 0), gap = Math.max(0, need - (+S.favor||0));
  if (!open_.length) $("shopping").innerHTML = `<p class="small">Star a recipe to see which crates to buy for it.</p>`;
  else if (!gap) $("shopping").innerHTML = `<p>You already hold the ${need} Favor these targets cost.</p>`;
  else {
    const p = planFavor(gap);
    $("shopping").innerHTML = `<p>${need} Favor for ${open_.length} recipe${open_.length===1?"":"s"}, ${gap} still to earn. Cheapest way right now: <strong>${money(p.cost)}</strong> for ${p.got} Favor.</p>
      <ul class="list">` + p.lines.sort((a,b) => b.n - a.n).map(l => `<li>${l.n} × ${esc(l.c.name)} filled with ${l.b.qty*l.n} ${esc(l.b.name)} <span class="small">${money(l.cost)}, ${l.c.favor*l.n} Favor</span></li>`).join("") + `</ul>` +
      (p.short ? `<p class="small">Listings ran out before the full amount: the plan covers ${p.got} of ${gap} Favor.</p>` : "");
  }
  /* reputation */
  const rep = myRep(), want = Math.max(0, ...open_.map(x => x.repN));
  const quests = [[2000,"Shipping Label (seal your first crate)"],[3000,"You're Hired! (3 more crates)"],[4000,"Special Deliveries (3 Craftsman's Writs)"]];
  let h = `<p>You are at ${rep.toLocaleString()} reputation (${S.standing}). ` + (want > rep ? `Your targets need ${STAND.find(s => REP_AT[s]===want)}: ${(want-rep).toLocaleString()} more.` : want ? "That covers every starred recipe." : "Friendly is 3,000, Honored 9,000, Revered 21,000, Exalted 42,000.") + `</p>`;
  const left = quests.filter((_,i) => !S.q[i]);
  if (left.length) h += `<p class="small">One-time quests still open: ${left.map(([n,l]) => `${l} for ${n.toLocaleString()}`).join("; ")}. Together the three give 9,000, exactly Honored.</p>`;
  const goal = want > rep ? want : STAND.map(s => REP_AT[s]).find(v => v > rep);
  if (goal){
    let g = goal - rep - left.reduce((a,[n]) => a + n, 0);
    if (g > 0 && CHEAPEST){
      const n = Math.ceil(g/50), emptyId = cheapestEmpty();
      const crates = emptyId ? ladderCost(emptyId, Math.min(n, it(emptyId).qty)) : null;
      h += `<p>After the open quests, ${g.toLocaleString()} more reputation to reach ${STAND.find(s => REP_AT[s]===goal)} takes ${n} Forged Delivery Receipts: ${(n*15).toLocaleString()} Favor (about ${money(n*15*FAVOR_C)}) plus ${n} of the cheapest empty crates${emptyId?` (${esc(nm(emptyId))}, about ${money(crates)})`:""}. Craftsman's Writs are the other route: 175, 225 or 300 reputation each, once per writ.</p>`;
    } else if (g <= 0) h += `<p>The open quests alone get you to ${STAND.find(s => REP_AT[s]===goal)}.</p>`;
  }
  const w = [[262888,"Journeyman",175],[262889,"Expert",225],[262890,"Artisan",300]].filter(([id]) => it(id));
  if (w.length) h += `<p class="small">Sealed writs on the auction house: ` + w.map(([id,l,r]) => `${l} ${money(it(id).min)} for ${r} rep`).join(" · ") + `. You still have to supply the crafted item each writ asks for.</p>`;
  $("repPlan").innerHTML = h;
}
function cheapestEmpty(){
  let best = null;
  for (const c of ST.crates){ const e = it(c.id); if (e && e.qty > 20 && (!best || e.min < it(best).min)) best = c.id; }
  return best;
}

/* ---------- render: rules ---------- */
function renderRules(){
  $("v-rules").innerHTML = `
  <div class="cols">
    <div class="card"><h2>How a crate becomes Favor</h2>
      <ol class="list"><li>Get an empty Waylaid Crate. They drop from creatures of level 10 and up and in dungeons, and they trade freely, so most players buy them.</li>
      <li>Fill it with any one of the bundles on its label. It becomes a Sealed Crate bound to you.</li>
      <li>Hand it to Marcy Baker at Three Corners, Redridge (Alliance) or Dokimi west of the Crossroads (Horde) for Merchant's Favor and some silver.</li>
      <li>Spend Favor at the profession vendors in the same camp. Favor is per character.</li></ol></div>
    <div class="card"><h2>What each crate pays</h2>
      <div class="tablewrap"><table><thead><tr><th>Tier</th><th>Opens at</th><th class="num">Herbs, Ore, Textiles, Curiosities</th><th class="num">Fabrics, Ingots, Parts</th><th class="num">Silver</th></tr></thead><tbody>
      <tr><td>Apprentice</td><td>level 10</td><td class="num">5</td><td class="num">10</td><td class="num">2s 50c / 5s</td></tr>
      <tr><td>Journeyman</td><td>level 10</td><td class="num">10</td><td class="num">20</td><td class="num">5s / 10s</td></tr>
      <tr><td>Expert</td><td>level 20</td><td class="num">15</td><td class="num">30</td><td class="num">7s 50c / 15s</td></tr>
      <tr><td>Artisan <span class="tag">unconfirmed</span></td><td>level 35</td><td class="num">20</td><td class="num">40</td><td class="num">unknown</td></tr></tbody></table></div>
      <p class="small">Crafted-goods crates pay double. Artisan payouts come from player guides; Blizzard has published none, and this page counts Artisan silver as zero.</p></div>
  </div>
  <div class="cols">
    <div class="card"><h2>Reputation</h2>
      <div class="tablewrap"><table><thead><tr><th>Source</th><th class="num">Reputation</th><th>How often</th></tr></thead><tbody>
      <tr><td>Shipping Label, from sealing your first crate (also 50 Favor)</td><td class="num">2,000</td><td>once</td></tr>
      <tr><td>You're Hired!, 3 more crates (also 25 Favor and a sealed writ)</td><td class="num">3,000</td><td>once</td></tr>
      <tr><td>Special Deliveries, 3 Craftsman's Writs (also 30 Favor)</td><td class="num">4,000</td><td>once</td></tr>
      <tr><td>Craftsman's Writ: Journeyman / Expert / Artisan</td><td class="num">175 / 225 / 300</td><td>once per writ, 150 writs exist</td></tr>
      <tr><td>Forged Delivery Receipt (15 Favor, sold at Friendly) used on an empty crate</td><td class="num">50</td><td>no limit</td></tr>
      <tr><td>Filled crates after the first</td><td class="num">0</td><td></td></tr></tbody></table></div>
      <p class="small">Friendly at 3,000, Honored at 9,000, Revered at 21,000, Exalted at 42,000. Four crates and three writs make you Honored, which is all any recipe asks. Revered and Exalted only gate the Minimule pet (1,500 Favor), the tabard (200) and the Pack Kodo (6,000).</p></div>
    <div class="card"><h2>What the 314 recipes are</h2>
      <ul class="list"><li><strong>${RC.filter(x=>x.kind==="sell").length} make something you can auction:</strong> every Alchemy and Cooking recipe, some Engineering gadgets and parts, two Leatherworking armor kits and two Tailoring reagent bags.</li>
      <li><strong>${RC.filter(x=>x.kind==="ench").length} are enchants</strong>, which go straight onto an item. No scroll exists in Blizzard's item data, so they earn only as a service.</li>
      <li><strong>${RC.filter(x=>x.kind==="self").length} are gear that binds when made</strong>: armor sets, relics, staves, goggles. Useful to wear, never to sell.</li>
      <li>30 and 45 Favor recipes need no reputation, 60 needs Friendly, 90 and up need Honored (120 and 180 can be either).</li>
      <li>Each crafting vendor also sells a 1,000 Favor certification (skill 300) for an account-wide title.</li></ul></div>
  </div>
  <div class="cols">
    <div class="card"><h2>How the numbers are made</h2>
      <ul class="list"><li>Prices are Blizzard's auction data for house ${MK.house}, refreshed by a scheduled snapshot. Fill and crate costs walk the real listings, cheapest first.</li>
      <li>Materials use the cheapest of auction, vendor or crafting the reagent from its own parts.</li>
      <li>Profit a craft is the cheapest listing less the 5% auction cut, less materials. Deposits are not counted.</li>
      <li>Sold a day comes from snapshots an hour apart in the US evening. It counts units missing from listings that are still up, and listings that vanished from at or below the current cheapest price with too long left to have expired. Most new listings here show under two hours left, so anything that vanished from higher up was undercut and reposted, cancelled, or ran out. Units posted and bought inside the same hour are never seen, so the figure leans low; stretching the evening pace to 24 hours pulls the other way.</li>
      <li>A recipe's gold cost is its Favor priced through the cheapest crates you can open at your level.</li></ul></div>
    <div class="card"><h2>Check in game</h2>
      <ul class="list"><li>What an Artisan crate actually pays in Favor and silver.</li>
      <li>Whether a recipe's tooltip reagents match this page: the 8 and 11 December hotfixes cut the materials of 139 Favor recipes, and Blizzard's data can lag.</li>
      <li>Whether Wool and Silk fills still produce a Journeyman crate, which the 8 December hotfix corrected.</li>
      <li>The Legacy perks Performance Bonus (up to 15% chance of double Favor) and Diplomat (up to 10% more reputation), reported by guides.</li>
      <li>Blue and Elite sealed crates exist in the game files; nobody has reported one.</li></ul></div>
  </div>
  ${bisCard()}
  <div class="card"><h2>Sources</h2>
    <p class="small">Recipe reagents, items and prices: Blizzard's game data and auction APIs. Favor prices, standing requirements and crate bundles: <a href="https://metammo.com/wow-forever/merchants-favor">metammo.com</a> (checked against client build 1.60.1.71427 on 17 December 2026), <a href="https://www.wow-professions.com/forever/merchants-favor-durotar-supply-azeroth-commerce">wow-professions.com</a>, <a href="https://timesaver.gg/tools/wow-forever/merchants-favor/waylaid-crates">timesaver.gg</a>, <a href="https://talentsforever.com/waylaid-crates">talentsforever.com</a> and <a href="https://foreverchanges.pro/merchants-favor">foreverchanges.pro</a>. The first four agree on every payout and requirement; foreverchanges.pro says recipes need no reputation, which the others contradict. Static data built ${esc(ST.built)}.</p></div>`;
}

function bisCard(){
  if (!BIS.checked) return "";
  const pick = (t, ench) => RC.filter(x => x.bis && x.bis.tier === t && (x.kind === "ench") === ench).map(x => esc(x.name.replace(/^Enchant /, ""))).join(", ");
  const names = t => pick(t, false) + (pick(t, true) ? `. <strong>Enchants:</strong> ${pick(t, true)}` : "");
  return `<div class="cols">
    <div class="card"><h2>Raid consumables and enchants</h2>
      <p class="small">Tags on the Recipes tab show what the Wowhead and Icy Veins spec guides tell raiders to bring. Hover a tag, or open the row, for who uses it. Pick "raid picks" under Show to see only these, or type a class in Find.</p>
      <ul class="list"><li><span class="tag bis">BiS</span> A named pick in a spec's raid list: ${names("core")}.</li>
      <li><span class="tag alt">situational</span> An alternative, or good on some fights only: ${names("alt")}.</li>
      <li><span class="tag">leveling</span> Recommended while leveling: ${names("level")}.</li>
      <li>A tag means raiders want the item. It does not mean the recipe pays: check Profit a craft and Sold a day beside it. Enchants are sold as a service, so they have no auction price to check.</li>
      <li>One flask, one elixir per kind of bonus, one food and one potion every two minutes. Only one +2% crit elixir counts, so Owl, Sages, Whale and Grizzly compete with each other and with Elixir of the Mongoose.</li></ul>
      <p class="small">Both sites refuse automated readers, so their guides were read through search-engine summaries on ${esc(BIS.checked)}, not the pages themselves. Spot-check a spec you care about: ${BIS.sources.map(([t,u]) => `<a href="${esc(u)}">${esc(t)}</a>`).join(", ")}.</p></div>
    <div class="card"><h2>Raid staples Favor does not sell</h2>
      <p class="small">The guides' other first picks come from ordinary trainers, drops and vendors, so they are not on this page.</p>
      <div class="tablewrap"><table><thead><tr><th>Who</th><th>Picks</th></tr></thead><tbody>${BIS.elsewhere.map(e => `<tr><td>${esc(e.role)}</td><td class="wrapc">${esc(e.picks)}</td></tr>`).join("")}</tbody></table></div></div>
  </div>`;
}

/* ---------- wiring ---------- */
function renderAll(){
  computeCrates(); computeRecipes(); tiles(); renderCrates(); renderRecipes(); renderPlan();
}
function route(){
  const h = (location.hash || "#crates").slice(1), id = ["crates","recipes","plan","rules"].includes(h) ? h : "crates";
  document.querySelectorAll("section.view").forEach(s => s.classList.toggle("on", s.id === "v-" + id));
  document.querySelectorAll("nav.tabs a").forEach(a => a.getAttribute("href") === "#" + id ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
}
function chips(){
  $("profChips").innerHTML = PROFS.map(p => `<button class="chip" type="button" data-pchip="${p}" aria-pressed="${S.profs.includes(p)}">${p}</button>`).join("") +
    `<button class="chip" type="button" data-pchip="*" aria-pressed="${!S.profs.length}">All</button>`;
  $("crateKind").innerHTML = [["all","All crates"],["gathered","Gathered goods"],["crafted","Crafted goods (double)"]].map(([k,l]) => `<button class="chip" type="button" data-ckind="${k}" aria-pressed="${S.crateKind===k}">${l}</button>`).join("");
}
function fillInputs(){
  $("level").value = S.level; $("favor").value = S.favor; $("standing").value = S.standing; $("repin").value = S.repin; $("share").value = S.share;
  $("kind").value = S.kind; $("standingF").value = S.standingF; S.q.forEach((v,i) => $("q"+(i+1)).checked = v);
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-sort],[data-pchip],[data-ckind],[data-target],[data-own],tr.row,#copyState");
  if (!t) return;
  if (t.dataset.sort){ const k = t.dataset.table === "crate" ? "crateSort" : "recipeSort"; S[k] = [t.dataset.sort, S[k][0] === t.dataset.sort ? -S[k][1] : (["name"].includes(t.dataset.sort) ? 1 : (t.dataset.table==="crate"?1:-1))]; }
  else if (t.dataset.pchip){ const p = t.dataset.pchip; S.profs = p === "*" ? [] : S.profs.includes(p) ? S.profs.filter(x => x !== p) : [...S.profs, p]; chips(); }
  else if (t.dataset.ckind){ S.crateKind = t.dataset.ckind; chips(); }
  else if (t.dataset.target){ const k = t.dataset.target; S.targets[k] ? delete S.targets[k] : S.targets[k] = 1; }
  else if (t.dataset.own && t.tagName === "BUTTON"){ const k = t.dataset.own; S.owned[k] ? delete S.owned[k] : S.owned[k] = 1; }
  else if (t.dataset.own) return;
  else if (t.id === "copyState"){ navigator.clipboard.writeText(JSON.stringify(S)).then(() => $("copyMsg").textContent = "Copied.", () => $("copyMsg").textContent = "Copy was blocked by the browser."); return; }
  else if (t.dataset.crate){ const id = +t.dataset.crate; open.crate = open.crate === id ? null : id; renderCrates(); return; }
  else if (t.dataset.recipe){ const k = t.dataset.recipe; open.recipe = open.recipe === k ? null : k; renderRecipes(); return; }
  save(); renderAll();
});
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr.row")){ e.preventDefault(); e.target.click(); } });
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "level") S.level = Math.max(1, Math.min(60, +t.value || 1));
  else if (t.id === "favor") S.favor = Math.max(0, +t.value || 0);
  else if (t.id === "standing") S.standing = t.value;
  else if (t.id === "repin") S.repin = Math.max(0, +t.value || 0);
  else if (t.id === "share") S.share = Math.max(1, Math.min(100, +t.value || 15));
  else if (t.id === "kind") S.kind = t.value;
  else if (t.id === "standingF") S.standingF = t.value;
  else if (/^q[123]$/.test(t.id)) S.q[+t.id[1]-1] = t.checked;
  else if (t.dataset.prof){ t.checked ? S.skill[t.dataset.prof] = 300 : delete S.skill[t.dataset.prof]; }
  else if (t.dataset.skill) S.skill[t.dataset.skill] = Math.max(1, Math.min(300, +t.value || 1));
  else if (t.dataset.own){ t.checked ? S.owned[t.dataset.own] = 1 : delete S.owned[t.dataset.own]; }
  else if (t.id === "pasteState"){ try { const d = JSON.parse(t.value); if (d && typeof d === "object"){ Object.assign(S, d); t.value = ""; fillInputs(); chips(); $("copyMsg").textContent = "Entries restored."; } } catch(err){ $("copyMsg").textContent = "That is not a copied tracker."; return; } }
  else return;
  save(); renderAll();
});
$("q").addEventListener("input", e => { search = e.target.value; renderRecipes(); });
addEventListener("hashchange", route);
addEventListener("claude:export", e => {
  e.detail.setRows("#crateTable", CR.map(r => ({Crate:r.name, Favor:r.favor, "Empty crate (g)":plain(r.crate), "Cheapest fill":r.best?`${r.best.qty} x ${r.best.name}`:"", "Fill cost (g)":plain(r.best&&r.best.cost), "Per Favor (g)":plain(r.perFavor)})));
  e.detail.setRows("#recipeTable", RC.map(x => ({Recipe:x.name, Profession:x.r.prof, Skill:x.skill, Standing:x.r.rep||"none", Favor:x.favor, "Materials (g)":plain(x.mats), "Sells for (g)":plain(x.price), "Profit a craft (g)":plain(x.profit), "Sold a day":x.sold?x.sold.perDay.toFixed(1):"", Listed:x.listed, Type:x.kind, "Raid use":x.bis?BIS_TAG[x.bis.tier][1]:"", "Used by":x.bis?x.bis.who:""})));
});

async function start(seed){
  load(seed && seed.S);
  window.claude?.hot?.snapshot?.(() => ({S}));
  fillInputs(); chips(); route();
  try {
    const [a, b] = await Promise.all([fetch("data/static.json"), fetch("data/market.json")]);
    if (!a.ok || !b.ok) throw new Error("data files missing");
    ST = await a.json(); MK = await b.json();
    /* optional: the raid-consumable flags. The page works without them. */
    try { const c = await fetch("data/bis.json"); if (c.ok){ const d = await c.json(); if (d && d.items) BIS = d; } } catch(e){}
  } catch(err){
    $("fresh").textContent = "Could not load the price files. Republish the page with data/static.json and data/market.json.";
    $("dot").classList.add("old"); return;
  }
  const age = (Date.now()/1000 - MK.t) / 3600;
  $("fresh").textContent = `House ${MK.house} · prices from ${new Date(MK.t*1000).toLocaleString([], {month:"short", day:"numeric", hour:"numeric", minute:"2-digit"})} (${age < 1 ? "under an hour" : age.toFixed(0) + " h"} ago)`;
  $("dot").classList.toggle("old", age > 26);
  renderAll(); renderRules();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
