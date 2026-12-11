/* Highglass: an incremental game about a mountaintop observatory.
   No build step. State lives in one object, `S`. `calc` derives every rate from it and from the
   phase of the sky, so a Work that rewrites a rule is one extra term in `calc`, `flip` or `tap`. */
(() => {
  'use strict';

  const SAVE_KEY = 'highglass-save-v1';
  const MILESTONES = [10, 25, 50, 100, 200];  // owning this many doubles that building's output
  const COMET_COST = 50;            // Starlight spent at dusk to draw a comet
  // What the patrons of one comet will buy. Each good has its own order, and every
  // Telescope makes the comet brighter and the crowd bigger.
  const ORDER = { blocks: [30, 10], lenses: [10, 5] }; // [base, extra per Telescope]
  const FROST_DEMAND = 60;          // Frost they will buy as well, with Ice Trade
  const PRICE = { blocks: 2, lenses: 8, frost: 1 };
  const BELL_WINDOW = 5;            // seconds either side of dawn or dusk
  const BELL_SECONDS = 20;          // Miner output the bell grants
  const HOLD_COST = 100;            // Starlight to hold the phase
  const HOLD_SECONDS = 30;
  const GREAT_COST = { blocks: 600, lenses: 250, coin: 1500 };
  const GREAT_REVEAL = 1000;        // Coin ever earned before the foundation shows
  const STAR_BONUS = 0.02;          // output per Constellation ever charted, kept on every peak
  const OFFLINE_CAP = 12 * 60 * 60;

  // A mountain sets how long a climb takes. `phase` is seconds of day, then of night. `scale`
  // multiplies the Great Telescope and every Work paid in Coin. `mods` multiply building output.
  const MOUNTAINS = [
    { id: 'knoll', name: 'Outcrop', time: 'about 40 minutes', phase: 60, scale: 0.35, reward: 2, mods: {}, text: 'A quick scramble with short days and a small telescope.' },
    { id: 'hill', name: 'Foothill', time: 'about 1 hour', phase: 75, scale: 1, reward: 3, mods: {}, text: 'A gentle summit.' },
    { id: 'ridge', name: 'Long Ridge', time: 'about 2 hours', phase: 100, scale: 4, reward: 8, mods: {}, text: 'Longer days and nights, and a far bigger telescope to raise.' },
    { id: 'high', name: 'High Peak', time: '4 to 5 hours', phase: 150, scale: 12, reward: 20, mods: { trap: 1.5, miner: 0.75 }, text: 'Bitter cold: Frost Traps catch 50% more, Miners dig 25% slower.' },
    { id: 'crown', name: 'Cloud Crown', time: 'about 8 hours', phase: 200, scale: 22, reward: 36, mods: { scope: 0.5, mason: 1.25 }, text: 'Broken cloud: Telescopes gather half the Starlight. Good stone: Masons work 25% faster.' },
    { id: 'roof', name: 'The Roof', time: '12 to 16 hours', phase: 240, scale: 40, reward: 60, mods: { miner: 0.75, mason: 0.75, scope: 2 }, text: 'Thin air: Miners and Masons work 25% slower. Clear sky: Telescopes gather twice the Starlight.' },
  ];
  const M = Object.fromEntries(MOUNTAINS.map((m) => [m.id, m]));
  const mtn = (s) => M[s.mt] || M.hill;

  const RES = {
    stone: { name: 'Stone', ico: '◆' },
    frost: { name: 'Frost', ico: '❄' },
    blocks: { name: 'Blocks', ico: '▣' },
    lenses: { name: 'Lenses', ico: '◉' },
    starlight: { name: 'Starlight', ico: '✦' },
    coin: { name: 'Coin', ico: '●' },
    stars: { name: 'Constellations', ico: '✧' },
  };
  const RES_ORDER = ['stone', 'frost', 'blocks', 'lenses', 'starlight', 'coin'];

  const BUILDINGS = [
    { id: 'miner', name: 'Miner', cost: { stone: 10 }, growth: 1.15, show: (s) => s.total.stone >= 5, line: 'Picks ring on the slope.' },
    { id: 'trap', name: 'Frost Trap', cost: { stone: 50 }, growth: 1.15, show: (s) => s.total.stone >= 50, line: 'The nights up here are sharp enough to harvest.' },
    { id: 'mason', name: 'Mason', cost: { stone: 100, frost: 40 }, growth: 1.15, show: (s) => s.total.frost >= 40, line: 'A mason climbs up, asking what you plan to build.', toggle: true },
    { id: 'grinder', name: 'Grinder', cost: { stone: 150, blocks: 30 }, growth: 1.15, show: (s) => s.total.blocks >= 30, line: 'Clear ice and patient stone make glass of a kind.', toggle: true },
    { id: 'scope', name: 'Telescope', cost: { blocks: 20, lenses: 20 }, growth: 1.25, show: (s) => s.total.lenses >= 5, line: 'Enough lenses to point one at the sky.' },
  ];
  const B = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

  // Works are one-time purchases. `rule` marks the seven that replace a rule; the rest are filler.
  const WORKS = [
    { id: 'picks', name: 'Steel Picks', text: 'Miners and your own pick dig twice as fast.', cost: { stone: 250 }, req: (s) => s.b.miner >= 5 },
    { id: 'bell', rule: true, name: 'Twilight Bell', text: `Quarry within ${BELL_WINDOW} seconds of dawn or dusk to ring the bell: ${BELL_SECONDS} seconds of Miner output at once.`, cost: { frost: 60, blocks: 15 }, req: (s) => s.b.mason >= 1 },
    { id: 'nets', name: 'Wide Nets', text: 'Frost Traps catch twice as much.', cost: { frost: 80, blocks: 20 }, req: (s) => s.b.trap >= 5 && s.b.mason >= 1 },
    { id: 'shade', rule: true, name: 'Shade Cloths', text: 'Frost Traps keep collecting through the day at half rate.', cost: { lenses: 40 }, req: (s) => s.total.lenses >= 1 },
    { id: 'steward', flat: true, name: 'Steward', text: 'Sells to patrons for you, and never sells what the Great Telescope still needs.', cost: { coin: 120 }, req: (s) => s.comets >= 2 },
    { id: 'nightshift', rule: true, name: 'Night Shift', text: 'At night each Miner also tends the Traps: +2% Frost per Miner.', cost: { coin: 150 }, req: (s) => s.comets >= 1 },
    { id: 'coolant', rule: true, name: 'Coolant Loop', text: 'Cold runoff from each running Grinder keeps one Frost Trap at full rate through the day.', cost: { coin: 200 }, req: (s) => s.comets >= 1 },
    { id: 'wedging', rule: true, name: 'Frost Wedging', text: 'Masons split Stone along the frost. They make 1% more Blocks from the same Stone for every 50 Frost you hold, up to double.', cost: { coin: 300 }, req: (s) => s.comets >= 1 },
    { id: 'icetrade', rule: true, name: 'Ice Trade', text: `Patrons also order ${FROST_DEMAND} Frost per comet.`, cost: { coin: 450 }, req: (s) => s.comets >= 1 },
    { id: 'rope', name: 'Rope Teams', text: 'Each Mason makes Miners 2% faster.', cost: { coin: 250 }, req: (s) => s.comets >= 3 },
    { id: 'forge', name: 'Cold Forge', text: 'Each Frost Trap makes Grinders 1% faster.', cost: { coin: 400 }, req: (s) => s.comets >= 4 },
    { id: 'guild', name: 'Guild Charter', text: 'Patrons pay 50% more for everything.', cost: { coin: 900 }, req: (s) => s.comets >= 6 },
    { id: 'orrery', rule: true, name: 'Orrery', text: `Spend ${HOLD_COST} Starlight to hold the day or the night for ${HOLD_SECONDS} more seconds.`, cost: { coin: 700, lenses: 100 }, req: (s) => s.comets >= 1 },
  ];
  const W = Object.fromEntries(WORKS.map((w) => [w.id, w]));

  const PERKS = [
    { id: 'oldhands', name: 'Old Hands', text: 'Every peak starts with Twilight Bell and Shade Cloths already built.', cost: 1 },
    { id: 'longtail', name: 'Long Tail', text: 'Patrons stay through the next day and buy a second time.', cost: 2 },
    { id: 'ledger', name: "Steward's Ledger", text: 'Every peak starts with the Steward already hired.', cost: 2 },
    { id: 'midsummer', name: 'Midsummer', text: 'Every fourth day triples Stone, and a comet drawn that night brings twice the patrons.', cost: 3 },
    { id: 'basecamp', name: 'Base Camp', text: 'Every peak starts with 5 Miners and 3 Frost Traps.', cost: 4 },
    { id: 'secondbell', name: 'Second Bell', text: 'The Twilight Bell grants twice as much Stone.', cost: 5 },
    { id: 'deepsky', name: 'Deep Sky', text: 'Every comet brings half again as many patrons.', cost: 6 },
  ];
  const P = Object.fromEntries(PERKS.map((p) => [p.id, p]));

  function fresh(mt) {
    const phase = (M[mt] || M.hill).phase;
    const zero = () => ({ stone: 0, frost: 0, blocks: 0, lenses: 0, starlight: 0, coin: 0 });
    return {
      res: zero(), total: zero(),
      b: { miner: 0, trap: 0, mason: 0, grinder: 0, scope: 0 },
      on: { mason: true, grinder: true },
      w: {}, seenB: {}, seenW: {}, seenGreat: false, great: false,
      mt: M[mt] ? mt : 'hill', auto: { blocks: true, lenses: true, frost: true },
      phase: 'day', left: phase, len: phase, day: 1, trans: 0, bellAt: -1,
      market: null, orders: { blocks: 0, lenses: 0, frost: 0 }, ordersFull: { blocks: 0, lenses: 0, frost: 0 }, comets: 0,
      effM: 1, effG: 1,
      stars: 0, starsEarned: 0, perks: {}, peak: 1,
      buyN: 1, savedAt: Date.now(),
    };
  }
  let S = fresh();

  // ---------- rules ----------

  function milestoneMult(n) {
    let m = 1;
    for (const t of MILESTONES) if (n >= t) m *= 2;
    return m;
  }
  const nextMilestone = (n) => MILESTONES.find((t) => n < t) || null;
  const isMidsummer = (s) => !!s.perks.midsummer && s.day % 4 === 0;
  const wedgeBonus = (s) => (s.w.wedging ? Math.min(1, 0.01 * Math.floor(s.res.frost / 50)) : 0);

  // Everything per second for the current phase, before converters run short of inputs.
  function calc(s) {
    const b = s.b, w = s.w, night = s.phase === 'night';
    const sun = isMidsummer(s) && !night ? 3 : 1;
    const mods = mtn(s).mods, lift = 1 + STAR_BONUS * s.starsEarned;
    const minerDay = 0.5 * milestoneMult(b.miner) * (w.picks ? 2 : 1) * (w.rope ? 1 + 0.02 * b.mason : 1) * (mods.miner || 1) * lift;
    const trapNight = 0.3 * milestoneMult(b.trap) * (w.nets ? 2 : 1) * (mods.trap || 1) * lift;
    const trapNow = trapNight * (night && w.nightshift ? 1 + 0.02 * b.miner : 1);
    const running = s.on.grinder ? b.grinder : 0;
    // By day a trap is idle, unless shaded (half rate) or cooled by a grinder (full rate).
    const cooled = !night && w.coolant ? Math.min(b.trap, running) : 0;
    const trapShare = night ? b.trap : cooled + (b.trap - cooled) * (w.shade ? 0.5 : 0);
    const masonPer = 0.05 * milestoneMult(b.mason) * (mods.mason || 1) * lift;
    const masons = s.on.mason ? b.mason : 0;
    const lensPer = 0.02 * milestoneMult(b.grinder) * (w.forge ? 1 + 0.01 * b.trap : 1) * lift;
    const scopePer = 2 * milestoneMult(b.scope) * (mods.scope || 1) * lift;
    return {
      night, sun, minerDay, trapNight, masonEach: masonPer, masonPer: masonPer * (1 + wedgeBonus(s)), lensPer, scopePer,
      stone: minerDay * b.miner * (night ? 0.5 : sun),
      frost: trapNow * trapShare,
      star: night ? scopePer * b.scope : 0,
      masonStone: 4 * masonPer * masons,
      blocks: masonPer * (1 + wedgeBonus(s)) * masons,
      grindStone: 2 * lensPer * running,
      grindFrost: 3 * lensPer * running,
      lenses: lensPer * running,
      tapValue: (w.picks ? 2 : 1) * sun,
    };
  }

  function gain(s, r, amount) {
    s.res[r] += amount;
    s.total[r] += amount;
  }

  function step(s, dt) {
    const c = calc(s);
    gain(s, 'stone', c.stone * dt);
    gain(s, 'frost', c.frost * dt);
    gain(s, 'starlight', c.star * dt);
    // Masons take their Stone first, then Grinders.
    let need = c.masonStone * dt;
    let eff = need > 0 ? Math.min(1, s.res.stone / need) : 1;
    s.res.stone -= need * eff;
    gain(s, 'blocks', c.blocks * dt * eff);
    s.effM = eff;
    const needS = c.grindStone * dt, needF = c.grindFrost * dt;
    eff = needS > 0 ? Math.min(1, s.res.stone / needS, s.res.frost / needF) : 1;
    s.res.stone -= needS * eff;
    s.res.frost -= needF * eff;
    gain(s, 'lenses', c.lenses * dt * eff);
    s.effG = eff;
    if (s.market && s.w.steward) {
      for (const good of ['lenses', 'blocks', 'frost']) if (s.auto[good]) sell(good, Infinity, s, true);
    }
    s.left -= dt;
    if (s.left <= 0) flip(s);
  }

  function orderSize(s, twice) {
    const size = (g) => Math.round((ORDER[g][0] + ORDER[g][1] * s.b.scope) * twice * (s.perks.deepsky ? 1.5 : 1));
    return { blocks: size('blocks'), lenses: size('lenses'), frost: s.w.icetrade ? FROST_DEMAND * twice : 0 };
  }

  // Dawn or dusk. Dusk is when Starlight draws a comet and patrons climb up.
  function flip(s) {
    s.trans++;
    if (s.phase === 'day') {
      s.phase = 'night';
      if (s.b.scope > 0 && s.res.starlight >= COMET_COST) {
        s.res.starlight -= COMET_COST;
        const twice = isMidsummer(s) ? 2 : 1;
        s.ordersFull = orderSize(s, twice);
        s.orders = { ...s.ordersFull };
        s.market = 'night';
        s.comets++;
        if (s === S) say(s.comets === 1 ? 'A comet! Patrons climb the path with full purses. Sell them Blocks and Lenses before dawn.' : twice > 1 ? 'A midsummer comet. Twice the patrons are on the path.' : 'A comet crosses the peak. Patrons are here until dawn.');
      } else {
        s.market = null;
      }
    } else {
      s.phase = 'day';
      s.day++;
      if (s.market === 'night' && s.perks.longtail) {
        s.market = 'day';
        s.orders = { ...s.ordersFull };
        if (s.w.icetrade && !s.orders.frost) s.orders.frost = FROST_DEMAND;
      } else {
        s.market = null;
      }
    }
    if (!s.market) s.orders = { blocks: 0, lenses: 0, frost: 0 };
    s.len = mtn(s).phase;
    s.left += s.len;
  }

  function advance(s, seconds) {
    let left = Math.min(seconds, OFFLINE_CAP);
    while (left > 0) {
      const dt = Math.min(1, left);
      step(s, dt);
      left -= dt;
    }
    reveal(s);
  }

  function buildingCost(s, id, count) {
    const g = B[id].growth;
    const k = Math.pow(g, s.b[id]) * (Math.pow(g, count) - 1) / (g - 1);
    const out = {};
    for (const [r, base] of Object.entries(B[id].cost)) out[r] = Math.ceil(base * k);
    return out;
  }
  // Works paid in Coin, and the Great Telescope, cost more on bigger mountains.
  function workCost(s, id) {
    const out = { ...W[id].cost };
    if (out.coin && !W[id].flat) out.coin = Math.ceil(out.coin * mtn(s).scale);
    return out;
  }
  function greatCost(s) {
    const out = {};
    for (const [r, n] of Object.entries(GREAT_COST)) out[r] = Math.ceil(n * mtn(s).scale);
    return out;
  }
  const price = (s, good) => PRICE[good] * (s.w.guild ? 1.5 : 1);
  const have = (s, r) => (r === 'stars' ? s.stars : s.res[r]);
  const canPay = (s, cost) => Object.entries(cost).every(([r, n]) => have(s, r) >= n);
  function pay(s, cost) {
    for (const [r, n] of Object.entries(cost)) s.res[r] -= n;
  }

  function buyBuilding(id) {
    const cost = buildingCost(S, id, S.buyN);
    if (!canPay(S, cost)) return false;
    pay(S, cost);
    const before = S.b[id];
    S.b[id] += S.buyN;
    const crossed = MILESTONES.filter((t) => before < t && S.b[id] >= t).pop();
    if (crossed) say(`${crossed} ${B[id].name}s. They find their rhythm and work twice as fast.`);
    reveal(S);
    return true;
  }
  function buyWork(id) {
    if (S.w[id] || !canPay(S, workCost(S, id))) return false;
    pay(S, workCost(S, id));
    S.w[id] = true;
    say(`Built ${W[id].name}.`);
    reveal(S);
    return true;
  }
  function buildGreat() {
    if (S.great || !canPay(S, greatCost(S))) return false;
    pay(S, greatCost(S));
    S.great = true;
    const won = mtn(S).reward;
    S.stars += won;
    S.starsEarned += won;
    say(`The Great Telescope opens its eye. You chart ${won} Constellations. Spend them, then choose your next mountain.`);
    return true;
  }
  function buyPerk(id) {
    if (S.perks[id] || S.stars < P[id].cost) return false;
    S.stars -= P[id].cost;
    S.perks[id] = true;
    say(`${P[id].name} is charted. It holds on every peak from now on.`);
    return true;
  }
  // Prestige: a new mountain. Constellations and what they bought carry over.
  function climb(mt) {
    if (!S.great || !M[mt]) return false;
    const next = fresh(mt);
    next.stars = S.stars;
    next.starsEarned = S.starsEarned;
    next.perks = S.perks;
    next.peak = S.peak + 1;
    next.buyN = S.buyN;
    next.auto = S.auto;
    if (next.perks.oldhands) next.w.bell = next.w.shade = true;
    if (next.perks.ledger) next.w.steward = true;
    if (next.perks.basecamp) { next.b.miner = 5; next.b.trap = 3; next.seenB.miner = next.seenB.trap = true; }
    S = next;
    resetDrawing();
    say(`${M[mt].name}, peak ${S.peak}. Everything you charted comes with you.`);
    save();
    return true;
  }

  // The transition a bell strike would belong to right now, or null outside the window.
  function bellSlot(s) {
    if (!s.w.bell) return null;
    if (s.len - s.left < BELL_WINDOW) return s.trans;
    if (s.left < BELL_WINDOW) return s.trans + 1;
    return null;
  }
  const bellReady = (s) => { const slot = bellSlot(s); return slot !== null && slot !== s.bellAt; };

  function tap(x, y) {
    const c = calc(S);
    gain(S, 'stone', c.tapValue);
    floater('+' + fmt(c.tapValue), x, y, false);
    if (bellReady(S)) {
      S.bellAt = bellSlot(S);
      const burst = c.minerDay * S.b.miner * c.sun * BELL_SECONDS * (S.perks.secondbell ? 2 : 1);
      gain(S, 'stone', burst);
      floater('Bell! +' + fmt(burst), x, y - 26, true);
    }
    reveal(S);
  }

  // `steward` sales hold back whatever the Great Telescope still needs.
  function sell(good, n, s = S, steward = false) {
    if (!s.market) return 0;
    const keep = steward && s.seenGreat && !s.great ? greatCost(s)[good] || 0 : 0;
    n = Math.max(0, Math.min(n, s.orders[good], Math.floor(s.res[good] - keep)));
    if (!n) return 0;
    s.res[good] -= n;
    s.orders[good] -= n;
    gain(s, 'coin', n * price(s, good));
    if (s === S && !steward) reveal(s);
    return n;
  }

  function hold() {
    if (!S.w.orrery || S.res.starlight < HOLD_COST) return false;
    S.res.starlight -= HOLD_COST;
    S.left += HOLD_SECONDS;
    S.len += HOLD_SECONDS;
    say(S.phase === 'day' ? 'The Orrery turns. The sun waits.' : 'The Orrery turns. The night lingers.');
    return true;
  }

  function reveal(s) {
    for (const b of BUILDINGS) {
      if (!s.seenB[b.id] && b.show(s)) {
        s.seenB[b.id] = true;
        if (s === S) say(b.line);
      }
    }
    for (const w of WORKS) if (!s.seenW[w.id] && !s.w[w.id] && w.req(s)) s.seenW[w.id] = true;
    if (!s.seenGreat && s.total.coin >= GREAT_REVEAL * mtn(s).scale) {
      s.seenGreat = true;
      if (s === S) say('Surveyors stake out a foundation on the summit. The Great Telescope could stand here.');
    }
  }

  // ---------- formatting ----------

  const SUFFIX = ['', 'K', 'M', 'B', 'T'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return n >= 100 || Number.isInteger(n) ? String(Math.floor(n)) : n.toFixed(n < 10 ? 2 : 1).replace(/\.?0+$/, '');
    const tier = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3));
    const v = n / Math.pow(1000, tier);
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[tier];
  }
  const whole = (n) => (n < 1000 ? String(Math.floor(n + 1e-9)) : fmt(n));
  const signed = (n) => (n < 0 ? '−' : '+') + fmt(Math.abs(n));

  // ---------- drawing ----------

  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const ui = {};
  for (const id of ['scene', 'hint', 'cycleFill', 'cycleLabel', 'hold', 'market', 'marketHead', 'marketRows', 'status', 'log',
    'inv', 'steward', 'stewardBtns', 'buildings', 'works', 'built', 'builtHead', 'perks', 'starsHead', 'peak', 'saveNote', 'skyNight', 'skyDusk', 'stars', 'sun', 'moon',
    'comet', 'dome', 'great', 'artBell', 'artTraps', 'artShade', 'artHut', 'artOrrery']) ui[id] = $(id);
  let bRefs = {}, wRefs = {}, chipRefs = {}, pRefs = {}, mRefs = {}, greatRef = null;
  let bSig = '', wSig = '', chipSig = '', pSig = '';
  let mtRefs = {}, sRefs = {}, armedMt = null, armedAt = 0;
  function resetDrawing() {
    bSig = wSig = chipSig = pSig = '';
  }

  function say(text) {
    ui.log.textContent = text;
    ui.log.classList.remove('fresh');
    void ui.log.offsetWidth; // restart the fade
    ui.log.classList.add('fresh');
  }
  function floater(text, x, y, big) {
    if (ui.scene.querySelectorAll('.floater').length > 14) return;
    const f = el('span', 'floater' + (big ? ' big' : ''), text);
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    f.addEventListener('animationend', () => f.remove());
    ui.scene.appendChild(f);
  }

  function costRow(cost) {
    const row = el('div', 'costs');
    const parts = {};
    for (const r of Object.keys(cost)) {
      const span = el('span');
      const num = document.createTextNode('');
      span.append(el('i', 'ico ' + r, RES[r].ico), ' ', num, ' ' + RES[r].name);
      row.appendChild(span);
      parts[r] = { span, num };
    }
    return { row, parts };
  }
  function paintCost(parts, cost) {
    for (const [r, n] of Object.entries(cost)) {
      parts[r].num.nodeValue = whole(n);
      parts[r].span.classList.toggle('short', have(S, r) < n);
    }
  }
  function card(cls, name, text, cost, onClick) {
    const box = el('div', 'card ' + cls);
    const btn = el('button', 'buy');
    btn.type = 'button';
    const nameEl = el('span', 'name full', name);
    const desc = el('span', 'desc full', text);
    const { row, parts } = costRow(cost);
    btn.append(nameEl, desc, row);
    btn.addEventListener('click', onClick);
    box.appendChild(btn);
    return { box, btn, nameEl, desc, parts };
  }

  function buildBuildings() {
    ui.buildings.textContent = '';
    bRefs = {};
    greatRef = null;
    for (const b of BUILDINGS) {
      if (!S.seenB[b.id]) continue;
      const box = el('div', 'card');
      const btn = el('button', 'buy');
      btn.type = 'button';
      const count = el('span', 'count', '0');
      const head = el('span', 'head');
      head.append(el('span', 'name', b.name), count);
      const flow = el('span', 'flow');
      const desc = el('span', 'desc full');
      const { row, parts } = costRow(b.cost);
      const next = el('span', 'next');
      row.appendChild(next);
      btn.append(head, flow, desc, row);
      btn.addEventListener('click', () => buyBuilding(b.id));
      box.appendChild(btn);
      const ref = { box, count, flow, desc, parts, next };
      if (b.toggle) {
        ref.toggle = el('button', 'toggle');
        ref.toggle.type = 'button';
        ref.toggle.addEventListener('click', () => { S.on[b.id] = !S.on[b.id]; });
        box.appendChild(ref.toggle);
      }
      ui.buildings.appendChild(box);
      bRefs[b.id] = ref;
    }
    mtRefs = {};
    if (S.great) {
      ui.buildings.appendChild(el('h3', 'sub-head', 'The Great Telescope is finished. Choose your next mountain.'));
      for (const m of MOUNTAINS) {
        const c = card('goal can', m.name, '', { stars: m.reward }, () => {
          if (armedMt === m.id && Date.now() - armedAt < 4000) { climb(m.id); return; }
          armedMt = m.id;
          armedAt = Date.now();
        });
        c.text = `Takes ${m.time}. ${m.text}${m.scale > 1 ? ` The Great Telescope and Coin Works cost ${m.scale} times as much as on the Foothill.` : ''} Charts:`;
        ui.buildings.appendChild(c.box);
        mtRefs[m.id] = c;
      }
    } else if (S.seenGreat) {
      greatRef = card('goal', 'The Great Telescope', '', greatCost(S), () => buildGreat());
      ui.buildings.appendChild(greatRef.box);
    } else if (BUILDINGS.some((b) => !S.seenB[b.id]) || S.comets > 0) {
      ui.buildings.appendChild(el('div', 'card mystery', S.seenB.scope ? 'The summit is still bare. Coin might change that.' : 'There is room on the slope for more. Keep working.'));
    }
  }

  function buildWorks() {
    ui.works.textContent = '';
    ui.built.textContent = '';
    wRefs = {};
    let open = 0, known = 0;
    for (const w of WORKS) {
      if (S.w[w.id]) {
        const li = el('li');
        li.append(el('b', null, w.name), ' ' + w.text);
        ui.built.appendChild(li);
        known++;
      } else if (S.seenW[w.id]) {
        const c = card('work', w.name, w.text, workCost(S, w.id), () => buyWork(w.id));
        ui.works.appendChild(c.box);
        wRefs[w.id] = c;
        open++;
      }
    }
    if (!open) ui.works.appendChild(el('p', 'empty', known ? 'No new Works to build yet. The peak will suggest more as it grows.' : 'Works change the rules of the peak. The first ideas come once you have a few Miners.'));
    ui.builtHead.hidden = !known;
  }

  function buildPerks() {
    ui.perks.textContent = '';
    pRefs = {};
    const show = S.stars > 0 || Object.keys(S.perks).length > 0;
    ui.starsHead.hidden = !show;
    if (!show) return;
    for (const p of PERKS) {
      if (S.perks[p.id]) {
        const done = el('div', 'card mystery');
        done.style.fontStyle = 'normal';
        done.append(el('b', null, p.name), ' ' + p.text);
        ui.perks.appendChild(done);
      } else {
        const c = card('perk', p.name, p.text, { stars: p.cost }, () => buyPerk(p.id));
        ui.perks.appendChild(c.box);
        pRefs[p.id] = c;
      }
    }
  }

  // The inventory: one row per resource, with what you hold and how fast it is changing.
  function buildChips() {
    ui.inv.textContent = '';
    chipRefs = {};
    for (const r of RES_ORDER) {
      if (r !== 'stone' && !(S.total[r] > 0)) continue;
      const row = el('tr');
      const label = el('th');
      label.scope = 'row';
      label.append(el('i', 'ico ' + r, RES[r].ico), ' ' + RES[r].name);
      const num = el('td', 'num', '0');
      const rate = el('td', 'rate');
      row.append(label, num, rate);
      ui.inv.appendChild(row);
      chipRefs[r] = { num, rate };
    }
  }

  function buildSteward() {
    for (const good of ['blocks', 'lenses', 'frost']) {
      const b = el('button');
      b.type = 'button';
      b.addEventListener('click', () => { S.auto[good] = !S.auto[good]; });
      ui.stewardBtns.appendChild(b);
      sRefs[good] = b;
    }
  }

  function buildMarket() {
    for (const good of ['blocks', 'lenses', 'frost']) {
      const row = el('div', 'market-row');
      const what = el('span', 'what');
      row.appendChild(what);
      const btns = [1, 10, Infinity].map((n) => {
        const b = el('button', null, n === Infinity ? 'All' : 'Sell ' + n);
        b.type = 'button';
        b.addEventListener('click', () => sell(good, n));
        row.appendChild(b);
        return b;
      });
      ui.marketRows.appendChild(row);
      mRefs[good] = { row, what, btns };
    }
  }

  function buildStars() {
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 46; i++) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', (Math.random() * 400).toFixed(1));
      c.setAttribute('cy', (Math.random() * 150).toFixed(1));
      c.setAttribute('r', (0.6 + Math.random() * 1.1).toFixed(2));
      c.setAttribute('fill', '#fff');
      c.style.animationDelay = (-Math.random() * 3).toFixed(2) + 's';
      ui.stars.appendChild(c);
    }
  }

  function drawSky() {
    const night = S.phase === 'night';
    const since = S.len - S.left, edge = Math.min(since, S.left);
    const blend = 0.5 * Math.max(0, 1 - since / 3) + 0.5 * Math.max(0, 1 - S.left / 3);
    const dark = night ? 1 - blend : blend;
    ui.skyNight.setAttribute('opacity', dark.toFixed(3));
    ui.skyDusk.setAttribute('opacity', (0.75 * Math.max(0, 1 - edge / 6)).toFixed(3));
    ui.stars.setAttribute('opacity', Math.max(0, dark * 1.4 - 0.4).toFixed(3));
    const p = Math.min(1, Math.max(0, since / S.len));
    const x = 30 + 340 * p, y = 150 - Math.sin(Math.PI * p) * 118;
    const away = 'translate(-60 -60)';
    ui.sun.setAttribute('transform', night ? away : `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    ui.moon.setAttribute('transform', night ? `translate(${x.toFixed(1)} ${y.toFixed(1)})` : away);
    ui.comet.setAttribute('opacity', S.market === 'night' ? '1' : '0');
    ui.dome.setAttribute('opacity', S.b.scope > 0 && !S.great ? '1' : '0');
    ui.artBell.setAttribute('opacity', S.w.bell ? '1' : '0');
    ui.artTraps.setAttribute('opacity', S.b.trap > 0 ? '1' : '0');
    ui.artShade.setAttribute('opacity', S.w.shade ? '1' : '0');
    ui.artHut.setAttribute('opacity', S.b.miner > 0 ? '1' : '0');
    ui.artOrrery.setAttribute('opacity', S.w.orrery ? '1' : '0');
    ui.great.setAttribute('opacity', S.great ? '1' : '0');
    document.body.classList.toggle('night', night);
    ui.cycleFill.style.width = (100 * p).toFixed(1) + '%';
    const mid = isMidsummer(S) ? (night ? 'Midsummer night' : 'Midsummer day') : (night ? 'Night' : 'Day');
    ui.cycleLabel.textContent = `${mid} ${S.day} · ${night ? 'dawn' : 'dusk'} in ${Math.ceil(S.left)}s`;
    const ring = bellReady(S);
    ui.scene.classList.toggle('bell', ring);
    ui.hint.textContent = ring ? 'Ring the bell now' : 'Quarry the slope';
  }

  // What all of one building make and use right now, shown on its own card.
  function paintFlow(node, id, c) {
    const n = S.b[id];
    let parts = [];
    if (n > 0) {
      const paused = (id === 'mason' || id === 'grinder') && !S.on[id];
      if (paused) parts = [['', 'paused']];
      else if (id === 'miner') parts = [['stone', '+' + fmt(c.stone)]];
      else if (id === 'trap') parts = c.frost > 0 ? [['frost', '+' + fmt(c.frost)]] : [['', 'waiting for night']];
      else if (id === 'mason') parts = [['blocks', '+' + fmt(c.blocks * S.effM)], ['stone', '−' + fmt(c.masonStone * S.effM)]];
      else if (id === 'grinder') parts = [['lenses', '+' + fmt(c.lenses * S.effG)], ['stone', '−' + fmt(c.grindStone * S.effG)], ['frost', '−' + fmt(c.grindFrost * S.effG)]];
      else parts = c.star > 0 ? [['starlight', '+' + fmt(c.star)]] : [['', 'waiting for night']];
    }
    const key = parts.map((p) => p.join(':')).join('|');
    if (node.dataset.key === key) return;
    node.dataset.key = key;
    node.textContent = '';
    parts.forEach(([r, text], i) => {
      const span = el('span', i === 0 ? 'out' : 'use');
      if (r) span.append(el('i', 'ico ' + r, RES[r].ico), ' ' + text + '/s');
      else span.textContent = text;
      node.appendChild(span);
    });
  }

  function buildingText(id, c) {
    switch (id) {
      case 'miner': return `Each digs ${fmt(c.minerDay)} Stone/s by day, half at night.`;
      case 'trap': return `Each catches ${fmt(c.trapNight)} Frost/s at night${S.w.shade ? ', half by day' : ', nothing by day'}.`;
      case 'mason': return `Each cuts ${fmt(c.masonEach * 4)} Stone into ${fmt(c.masonPer)} Blocks/s${wedgeBonus(S) > 0 ? ` (+${Math.round(wedgeBonus(S) * 100)}% from Frost Wedging)` : ''}.`;
      case 'grinder': return `Each grinds 2 Stone and 3 Frost into a Lens, ${fmt(c.lensPer)} Lenses/s.`;
      default: return `Each gathers ${fmt(c.scopePer)} Starlight/s at night. ${COMET_COST} at dusk draws a comet, and more Telescopes bring more patrons.`;
    }
  }

  function draw() {
    const c = calc(S);
    const sigB = BUILDINGS.map((b) => (S.seenB[b.id] ? 1 : 0)).join('') + (S.seenGreat ? 'g' : '') + (S.great ? 'G' : '') + (S.comets > 0 ? 'c' : '') + S.mt;
    if (sigB !== bSig) { bSig = sigB; buildBuildings(); }
    const sigW = WORKS.map((w) => (S.w[w.id] ? 2 : S.seenW[w.id] ? 1 : 0)).join('') + S.mt;
    if (sigW !== wSig) { wSig = sigW; buildWorks(); }
    const sigP = (S.stars > 0 ? 's' : '') + PERKS.map((p) => (S.perks[p.id] ? 1 : 0)).join('');
    if (sigP !== pSig) { pSig = sigP; buildPerks(); }
    const sigC = RES_ORDER.map((r) => (S.total[r] > 0 ? 1 : 0)).join('');
    if (sigC !== chipSig) { chipSig = sigC; buildChips(); }

    drawSky();
    ui.peak.textContent = `${mtn(S).name}, peak ${S.peak}`
      + (S.starsEarned > 0 ? ` · +${Math.round(STAR_BONUS * S.starsEarned * 100)}% output from ${S.starsEarned} charted Constellations` : '')
      + (S.stars > 0 ? ` · ${S.stars} to spend` : '');

    const rates = {
      stone: c.stone - c.masonStone * S.effM - c.grindStone * S.effG,
      frost: c.frost - c.grindFrost * S.effG,
      blocks: c.blocks * S.effM,
      lenses: c.lenses * S.effG,
      starlight: c.star,
    };
    for (const [r, ref] of Object.entries(chipRefs)) {
      ref.num.textContent = whole(S.res[r]);
      ref.rate.textContent = r === 'coin' ? 'from patrons' : signed(rates[r]) + '/s';
      ref.rate.classList.toggle('neg', rates[r] < 0);
    }

    ui.hold.hidden = !S.w.orrery;
    if (S.w.orrery) {
      ui.hold.textContent = `Hold the ${S.phase} for ${HOLD_SECONDS} more seconds (${HOLD_COST} Starlight)`;
      ui.hold.disabled = S.res.starlight < HOLD_COST;
    }

    ui.steward.hidden = !S.w.steward;
    if (S.w.steward) {
      for (const [good, b] of Object.entries(sRefs)) {
        b.hidden = good === 'frost' && !S.w.icetrade;
        b.textContent = RES[good].name;
        b.classList.toggle('on', !!S.auto[good]);
        b.setAttribute('aria-pressed', S.auto[good] ? 'true' : 'false');
      }
    }
    ui.market.hidden = !S.market;
    if (S.market) {
      ui.marketHead.textContent = `A comet is overhead. Patrons are buying until ${S.market === 'night' ? 'dawn' : 'dusk'}.`;
      for (const [good, ref] of Object.entries(mRefs)) {
        ref.row.hidden = good === 'frost' && !S.w.icetrade;
        const left = S.orders[good];
        const can = Math.min(left, Math.floor(S.res[good]));
        ref.what.textContent = left > 0 ? `${RES[good].name}: want ${left} more at ${fmt(price(S, good))} Coin` : `${RES[good].name}: order filled`;
        ref.btns[0].disabled = can < 1;
        ref.btns[1].disabled = can < 10;
        ref.btns[2].disabled = can < 1;
        ref.btns[2].textContent = can > 0 ? `Sell ${can}` : 'Sell all';
      }
    }

    const notes = [];
    if (isMidsummer(S) && !c.night) notes.push('Midsummer: Stone is tripled today.');
    
    if (S.b.scope > 0 && !c.night && !S.market) notes.push(S.res.starlight >= COMET_COST ? 'Enough Starlight for a comet at dusk.' : `A comet needs ${COMET_COST} Starlight at dusk.`);
    ui.status.textContent = notes.join(' ');
    const warn = [];
    if (S.b.mason > 0 && S.on.mason && S.effM < 0.999) warn.push('Masons are short of Stone.');
    if (S.b.grinder > 0 && S.on.grinder && S.effG < 0.999) warn.push(`Grinders are short of ${S.res.frost < 1 ? 'Frost' : 'Stone'}.`);
    if (warn.length) ui.status.appendChild(el('span', 'warn', ' ' + warn.join(' ')));

    for (const b of BUILDINGS) {
      const ref = bRefs[b.id];
      if (!ref) continue;
      const cost = buildingCost(S, b.id, S.buyN);
      const ok = canPay(S, cost);
      ref.box.classList.toggle('can', ok);
      ref.box.classList.toggle('cant', !ok);
      ref.count.textContent = '×' + S.b[b.id];
      ref.desc.textContent = buildingText(b.id, c);
      paintFlow(ref.flow, b.id, c);
      paintCost(ref.parts, cost);
      const nm = nextMilestone(S.b[b.id]);
      ref.next.textContent = S.b[b.id] > 0 && nm ? `doubles at ${nm}` : '';
      if (ref.toggle) ref.toggle.textContent = S.on[b.id] ? `Working. Pause the ${b.name}s to save their inputs.` : `Paused. Start the ${b.name}s again.`;
    }
    for (const [id, ref] of Object.entries(wRefs)) {
      const ok = canPay(S, workCost(S, id));
      ref.box.classList.toggle('can', ok);
      ref.box.classList.toggle('cant', !ok);
      paintCost(ref.parts, workCost(S, id));
    }
    for (const [id, ref] of Object.entries(pRefs)) {
      const ok = S.stars >= P[id].cost;
      ref.box.classList.toggle('can', ok);
      ref.box.classList.toggle('cant', !ok);
      paintCost(ref.parts, { stars: P[id].cost });
    }
    if (greatRef && !S.great) {
      const ok = canPay(S, greatCost(S));
      greatRef.box.classList.toggle('can', ok);
      greatRef.box.classList.toggle('cant', !ok);
      greatRef.desc.textContent = `Finish it to chart ${mtn(S).reward} Constellations. Each one lifts all output by ${Math.round(STAR_BONUS * 100)}% on every peak, and they buy rule changes that last.`;
      paintCost(greatRef.parts, greatCost(S));
    }
    for (const [id, ref] of Object.entries(mtRefs)) {
      const armed = armedMt === id && Date.now() - armedAt < 4000;
      ref.btn.classList.toggle('danger', armed);
      ref.nameEl.textContent = armed ? `Tap again to leave for ${M[id].name}` : M[id].name;
      ref.desc.textContent = ref.text;
      ref.parts.stars.num.nodeValue = M[id].reward;
    }
  }

  // ---------- saving ----------

  function save() {
    S.savedAt = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(S));
      return true;
    } catch (e) {
      ui.saveNote.textContent = 'This browser is not letting the game save, so progress lasts only while the page is open.';
      return false;
    }
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return; }
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      const s = fresh();
      for (const k of Object.keys(s)) {
        if (d[k] === undefined || d[k] === null && k !== 'market') continue;
        if (s[k] && typeof s[k] === 'object') Object.assign(s[k], d[k]);
        else if (typeof d[k] === typeof s[k] || k === 'market') s[k] = d[k];
      }
      if (s.phase !== 'day' && s.phase !== 'night') s.phase = 'day';
      if (!M[s.mt]) s.mt = 'hill';
      if (d.starsEarned === undefined) s.starsEarned = s.stars + PERKS.reduce((n, p) => n + (s.perks[p.id] ? p.cost : 0), 0);
      S = s;
      const away = Math.max(0, (Date.now() - S.savedAt) / 1000);
      if (away > 30) {
        const before = S.total.stone;
        advance(S, away);
        say(`While you were away the peak kept working: ${fmt(S.total.stone - before)} Stone quarried.`);
      } else if (S.total.stone > 0) {
        say('The peak is as you left it. Welcome back.');
      }
    } catch (e) {
      S = fresh();
    }
  }

  // ---------- wiring ----------

  ui.scene.addEventListener('click', (ev) => {
    const box = ui.scene.getBoundingClientRect();
    const keyboard = ev.detail === 0;
    const x = keyboard ? box.width / 2 : ev.clientX - box.left;
    const y = keyboard ? box.height / 2 : ev.clientY - box.top - 10;
    tap(x + (Math.random() * 30 - 15), y);
  });
  ui.hold.addEventListener('click', hold);

  function setBuyN(n) {
    S.buyN = n;
    $('buy1').classList.toggle('on', n === 1);
    $('buy10').classList.toggle('on', n === 10);
  }
  $('buy1').addEventListener('click', () => setBuyN(1));
  $('buy10').addEventListener('click', () => setBuyN(10));
  $('saveNow').addEventListener('click', () => { if (save()) say('Saved.'); });

  let resetArmed = 0;
  $('reset').addEventListener('click', (ev) => {
    const btn = ev.currentTarget;
    const disarm = () => { btn.textContent = 'Start over'; btn.classList.remove('danger'); resetArmed = 0; };
    if (Date.now() - resetArmed < 4000) {
      S = fresh();
      resetDrawing();
      setBuyN(1);
      save();
      say('A bare slope and a clear sky. Start quarrying.');
      disarm();
    } else {
      resetArmed = Date.now();
      btn.textContent = 'Tap again to erase everything, Constellations too';
      btn.classList.add('danger');
      setTimeout(() => { if (resetArmed && Date.now() - resetArmed >= 3900) disarm(); }, 4000);
    }
  });

  buildStars();
  buildMarket();
  buildSteward();
  load();
  setBuyN(S.buyN === 10 ? 10 : 1);
  reveal(S);

  let last = performance.now();
  function frame(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (dt > 0) advance(S, dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setInterval(save, 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  // For playtesting from the console.
  window.highglass = {
    get state() { return S; },
    calc: () => calc(S), advance: (sec) => advance(S, sec), tap: () => tap(100, 100), bellReady: () => bellReady(S),
    buyBuilding, buyWork, buildGreat, buyPerk, climb, sell, hold,
    buildingCost: (id, n) => buildingCost(S, id, n || 1), canPay: (cost) => canPay(S, cost),
    BUILDINGS, WORKS, PERKS, MOUNTAINS,
    greatCost: () => greatCost(S), workCost: (id) => workCost(S, id),
    start: (mt) => { S = fresh(mt); resetDrawing(); },
  };
})();
