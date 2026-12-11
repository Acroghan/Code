/* Lantern Marsh: an incremental game prototype.
   No build step. State lives in one object, `S`; `calc` derives every rate from it,
   so an upgrade that links two systems is one extra term in `calc`. */
(() => {
  'use strict';

  const SAVE_KEY = 'lantern-marsh-save-v1';
  const GROWTH = 1.15;                 // each building costs 15% more than the last
  const MILESTONES = [10, 25, 50, 100]; // owning this many doubles that building's output
  const FLARE_TAPS = 40;
  const FLARE_SECONDS = 10;
  const AFTERGLOW_SECONDS = 6;
  const OFFLINE_CAP = 2 * 60 * 60;     // seconds of progress granted while away

  const RES = {
    glow: { name: 'Glow', ico: '✦' },
    nectar: { name: 'Nectar', ico: '❀' },
    silk: { name: 'Silk', ico: '∿' },
    lore: { name: 'Lore', ico: '☾' },
  };

  const BUILDINGS = [
    { id: 'jar', name: 'Firefly Jar', desc: 'Drowsy fireflies, glowing for their supper.', cost: { glow: 15 }, makes: 'glow' },
    { id: 'bloom', name: 'Night Bloom', desc: 'Opens after dusk and drips nectar.', cost: { glow: 100 }, makes: 'nectar' },
    { id: 'cavern', name: 'Glowworm Hollow', desc: 'A damp hollow strung with living lights.', cost: { glow: 1100, nectar: 30 }, makes: 'glow' },
    { id: 'loom', name: 'Moth Loom', desc: 'Moths drink nectar and spin silk.', cost: { glow: 2500, nectar: 150 }, makes: 'silk' },
    { id: 'owl', name: 'Owl Scribe', desc: 'Writes down what the marsh whispers.', cost: { glow: 20000, nectar: 500, silk: 40 }, makes: 'lore' },
    { id: 'well', name: 'Moon Well', desc: 'Still water that holds the moon.', cost: { glow: 250000, silk: 300, lore: 5 }, makes: 'glow' },
  ];
  const B = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

  // Upgrades. `req` decides when one appears. The effect itself lives in `calc` or `tap`.
  const UPGRADES = [
    { id: 'warmhands', name: 'Warm Hands', text: 'Taps give twice the glow.', cost: { glow: 60 }, req: (s) => s.total.glow >= 30 },
    { id: 'polished', name: 'Polished Glass', text: 'Firefly Jars make twice the glow.', cost: { glow: 150 }, req: (s) => s.b.jar >= 3 },
    { id: 'dew', name: 'Dew Collectors', text: 'Night Blooms make twice the nectar.', cost: { glow: 500 }, req: (s) => s.b.bloom >= 3 },
    { id: 'kindled', name: 'Kindled Touch', text: 'Every Firefly Jar adds 0.5 glow to each tap.', cost: { glow: 600 }, req: (s) => s.b.jar >= 10 },
    { id: 'pollination', name: 'Pollination', text: 'Fireflies visit the flowers. Each Firefly Jar raises Night Bloom output by 2%.', cost: { glow: 1500, nectar: 40 }, req: (s) => s.b.jar >= 10 && s.b.bloom >= 5 },
    { id: 'sweetlight', name: 'Sweet Light', text: 'Stored nectar feeds the light. The more nectar you hold, the more glow everything makes.', cost: { glow: 4000, nectar: 300 }, req: (s) => s.b.cavern >= 1 },
    { id: 'deepburrow', name: 'Deep Burrows', text: 'Glowworm Hollows make twice the glow.', cost: { glow: 6000 }, req: (s) => s.b.cavern >= 5 },
    { id: 'silkwicks', name: 'Silk Wicks', text: `Taps charge a flare. Every ${FLARE_TAPS}th tap releases ${FLARE_SECONDS} seconds of glow at once.`, cost: { glow: 8000, silk: 20 }, req: (s) => s.b.loom >= 1 },
    { id: 'thrifty', name: 'Thrifty Moths', text: 'Moth Looms drink half as much nectar.', cost: { nectar: 800, silk: 60 }, req: (s) => s.b.loom >= 3 },
    { id: 'borrowed', name: 'Borrowed Light', text: 'Each tap also gives 3% of your glow per second.', cost: { silk: 50, lore: 1 }, req: (s) => s.b.owl >= 1 },
    { id: 'symbiosis', name: 'Symbiosis', text: 'The flowers return the favour. Each Night Bloom raises Firefly Jar output by 2%.', cost: { glow: 25000, lore: 2 }, req: (s) => s.b.owl >= 1 && !!s.u.pollination },
    { id: 'afterglow', name: 'Afterglow', text: `After a flare, every building works twice as fast for ${AFTERGLOW_SECONDS} seconds.`, cost: { silk: 80, lore: 5 }, req: (s) => !!s.u.silkwicks && s.b.owl >= 1 },
    { id: 'silknets', name: 'Silk Nets', text: 'Each Moth Loom raises Glowworm Hollow output by 5%.', cost: { glow: 40000, silk: 120 }, req: (s) => s.b.loom >= 5 },
    { id: 'owlwisdom', name: 'Owl Wisdom', text: 'Each Owl Scribe lowers the glow cost of every building by 1.5%, up to 30%.', cost: { lore: 12 }, req: (s) => s.b.owl >= 2 },
    { id: 'nightschool', name: 'Night School', text: 'Owl Scribes write twice as fast.', cost: { glow: 80000, nectar: 3000, silk: 200 }, req: (s) => s.b.owl >= 3 },
    { id: 'moontide', name: 'Moon Tide', text: 'Each Moon Well also draws up 1.5 nectar per second.', cost: { lore: 40 }, req: (s) => s.b.well >= 1 },
    { id: 'starmap', name: 'Star Map', text: 'Moon Wells gain 1% for every building you own.', cost: { silk: 1500, lore: 150 }, req: (s) => s.b.well >= 3 },
    { id: 'moonwake', name: 'Wake the Moon', text: 'The marsh grows bright enough for the moon to answer. All glow is tripled. This is as far as the prototype goes.', cost: { glow: 3e7, nectar: 40000, silk: 2500, lore: 3000 }, req: (s) => s.b.well >= 5 },
  ];
  const U = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

  function fresh() {
    return {
      res: { glow: 0, nectar: 0, silk: 0, lore: 0 },
      total: { glow: 0, nectar: 0, silk: 0, lore: 0 },
      b: { jar: 0, bloom: 0, cavern: 0, loom: 0, owl: 0, well: 0 },
      u: {},
      seenB: { jar: true },
      seenU: {},
      taps: 0,
      flare: 0,
      afterglow: 0,
      loomsOn: true,
      loomEff: 1,
      buyN: 1,
      savedAt: Date.now(),
    };
  }
  let S = fresh();

  // ---------- rules ----------

  function milestoneMult(n) {
    let m = 1;
    for (const t of MILESTONES) if (n >= t) m *= 2;
    return m;
  }
  function nextMilestone(n) {
    return MILESTONES.find((t) => n < t) || null;
  }
  function totalBuildings(s) {
    return BUILDINGS.reduce((sum, b) => sum + s.b[b.id], 0);
  }
  function sweetBonus(s) {
    return s.u.sweetlight ? 0.12 * Math.log2(1 + s.res.nectar / 20) : 0;
  }

  // Everything per second, before the afterglow speed-up and before looms run short of nectar.
  function calc(s) {
    const b = s.b, u = s.u;
    const per = {
      jar: 0.5 * milestoneMult(b.jar) * (u.polished ? 2 : 1) * (u.symbiosis ? 1 + 0.02 * b.bloom : 1),
      bloom: 0.15 * milestoneMult(b.bloom) * (u.dew ? 2 : 1) * (u.pollination ? 1 + 0.02 * b.jar : 1),
      cavern: 8 * milestoneMult(b.cavern) * (u.deepburrow ? 2 : 1) * (u.silknets ? 1 + 0.05 * b.loom : 1),
      loom: 0.1 * milestoneMult(b.loom),
      owl: 0.02 * milestoneMult(b.owl) * (u.nightschool ? 2 : 1),
      well: 400 * milestoneMult(b.well) * (u.starmap ? 1 + 0.01 * totalBuildings(s) : 1),
    };
    const sweet = (1 + sweetBonus(s)) * (u.moonwake ? 3 : 1);
    per.jar *= sweet; per.cavern *= sweet; per.well *= sweet;
    const glow = per.jar * b.jar + per.cavern * b.cavern + per.well * b.well;
    const nectar = per.bloom * b.bloom + (u.moontide ? 1.5 * b.well : 0);
    const eatPer = 1.5 * milestoneMult(b.loom) * (u.thrifty ? 0.5 : 1); // harder-working looms drink more
    const eat = s.loomsOn ? eatPer * b.loom : 0;
    const silk = s.loomsOn ? per.loom * b.loom : 0;
    const lore = per.owl * b.owl;
    const tapValue = (1 + (u.kindled ? 0.5 * b.jar : 0)) * (u.warmhands ? 2 : 1) + (u.borrowed ? 0.03 * glow : 0);
    return { per, glow, nectar, eat, eatPer, silk, lore, tapValue, speed: s.afterglow > 0 ? 2 : 1 };
  }

  function gain(s, r, amount) {
    s.res[r] += amount;
    s.total[r] += amount;
  }

  function step(s, dt) {
    const c = calc(s);
    const t = dt * c.speed;
    gain(s, 'glow', c.glow * t);
    gain(s, 'lore', c.lore * t);
    // Looms drink first from what the blooms just made, then from the store.
    const made = c.nectar * t;
    const need = c.eat * t;
    const have = s.res.nectar + made;
    const eff = need > 0 ? Math.min(1, have / need) : 1;
    s.total.nectar += made;
    s.res.nectar = Math.max(0, have - need * eff);
    gain(s, 'silk', c.silk * t * eff);
    s.loomEff = eff;
    s.afterglow = Math.max(0, s.afterglow - dt);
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

  function glowDiscount(s) {
    return s.u.owlwisdom ? 1 - Math.min(0.3, 0.015 * s.b.owl) : 1;
  }
  // Cost of the next `count` of a building, as { resource: amount }.
  function buildingCost(s, id, count) {
    const owned = s.b[id];
    const k = Math.pow(GROWTH, owned) * (Math.pow(GROWTH, count) - 1) / (GROWTH - 1);
    const out = {};
    for (const [r, base] of Object.entries(B[id].cost)) {
      out[r] = Math.ceil(base * k * (r === 'glow' ? glowDiscount(s) : 1));
    }
    return out;
  }
  function canPay(s, cost) {
    return Object.entries(cost).every(([r, n]) => s.res[r] >= n);
  }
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
    if (crossed) say(`${crossed} ${plural(B[id].name)}. They settle in and work twice as hard.`);
    reveal(S);
    return true;
  }
  function buyUpgrade(id) {
    if (S.u[id] || !canPay(S, U[id].cost)) return false;
    pay(S, U[id].cost);
    S.u[id] = true;
    say(id === 'moonwake' ? 'The moon opens one silver eye. The whole marsh is shining.' : `Learned ${U[id].name}.`);
    reveal(S);
    return true;
  }

  function tap(x, y) {
    const c = calc(S);
    gain(S, 'glow', c.tapValue);
    S.taps++;
    floater('+' + fmt(c.tapValue), x, y, false);
    if (S.u.silkwicks) {
      S.flare++;
      if (S.flare >= FLARE_TAPS) {
        S.flare = 0;
        const burst = c.glow * FLARE_SECONDS;
        gain(S, 'glow', burst);
        if (S.u.afterglow) S.afterglow = AFTERGLOW_SECONDS;
        floater('Flare! +' + fmt(burst), x, y - 26, true);
      }
    }
  }

  const UNLOCK_LINES = {
    bloom: 'Pale buds push up through the mud.',
    cavern: 'Something glimmers under the roots.',
    loom: 'Moths gather, drawn to the sweetness.',
    owl: 'An owl lands, quill tucked behind one ear.',
    well: 'The water goes still. The moon looks back.',
  };
  // Show a building once the one before it is owned and half its glow cost has ever been earned.
  function reveal(s) {
    BUILDINGS.forEach((b, i) => {
      if (s.seenB[b.id]) return;
      const prev = BUILDINGS[i - 1];
      if (s.b[prev.id] >= 1 && s.total.glow >= b.cost.glow * 0.5) {
        s.seenB[b.id] = true;
        if (s === S && UNLOCK_LINES[b.id]) say(UNLOCK_LINES[b.id]);
      }
    });
    for (const u of UPGRADES) if (!s.seenU[u.id] && u.req(s)) s.seenU[u.id] = true;
  }

  // ---------- formatting ----------

  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return n >= 100 || Number.isInteger(n) ? String(Math.floor(n)) : trim(n.toFixed(n < 10 ? 2 : 1));
    const tier = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3));
    const v = n / Math.pow(1000, tier);
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[tier];
  }
  function fmtWhole(n) {
    return n < 1000 ? String(Math.floor(n)) : fmt(n);
  }
  function trim(str) {
    return str.replace(/\.?0+$/, '');
  }
  function plural(name) {
    return name + 's';
  }

  // ---------- drawing ----------

  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const ui = {
    glow: $('glow'), gps: $('gps'), tapv: $('tapv'), stage: $('stage'), halo: $('halo'), flies: $('flies'),
    lantern: $('lantern'), flare: $('flare'), flareFill: $('flareFill'), flareLabel: $('flareLabel'),
    chips: $('chips'), status: $('status'), log: $('log'), buildings: $('buildings'), upgrades: $('upgrades'),
    learned: $('learned'), learnedHead: $('learnedHead'), saveNote: $('saveNote'),
  };
  let bRefs = {}, uRefs = {}, chipRefs = {};
  let bSig = '', uSig = '', chipSig = '', flyCount = -1;

  function say(text) {
    ui.log.textContent = text;
    ui.log.classList.remove('fresh');
    void ui.log.offsetWidth; // restart the fade
    ui.log.classList.add('fresh');
  }

  function floater(text, x, y, big) {
    if (ui.stage.querySelectorAll('.floater').length > 14) return;
    const f = el('span', 'floater' + (big ? ' big' : ''), text);
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    f.addEventListener('animationend', () => f.remove());
    ui.stage.appendChild(f);
  }

  function costRow(cost) {
    const row = el('div', 'costs');
    const parts = {};
    for (const r of Object.keys(cost)) {
      const span = el('span');
      const ico = el('i', 'ico ' + r, RES[r].ico);
      const num = document.createTextNode('');
      span.append(ico, ' ', num);
      span.title = RES[r].name;
      row.appendChild(span);
      parts[r] = { span, num };
    }
    return { row, parts };
  }
  function paintCost(parts, cost) {
    for (const [r, n] of Object.entries(cost)) {
      parts[r].num.nodeValue = fmtWhole(n);
      parts[r].span.classList.toggle('short', S.res[r] < n);
    }
  }

  function buildBuildings() {
    ui.buildings.textContent = '';
    bRefs = {};
    for (const b of BUILDINGS) {
      if (!S.seenB[b.id]) continue;
      const card = el('div', 'card');
      const btn = el('button', 'buy');
      btn.type = 'button';
      const name = el('span', 'name', b.name);
      const count = el('span', 'count', '0');
      const desc = el('span', 'desc');
      const { row, parts } = costRow(b.cost);
      const next = el('span', 'next');
      btn.append(name, count, desc, row, next);
      btn.addEventListener('click', () => buyBuilding(b.id));
      card.appendChild(btn);
      const ref = { card, count, desc, parts, next };
      if (b.id === 'loom') {
        const tog = el('button', 'toggle');
        tog.type = 'button';
        tog.addEventListener('click', () => { S.loomsOn = !S.loomsOn; });
        card.appendChild(tog);
        ref.toggle = tog;
      }
      ui.buildings.appendChild(card);
      bRefs[b.id] = ref;
    }
    if (BUILDINGS.some((b) => !S.seenB[b.id])) {
      ui.buildings.appendChild(el('div', 'card mystery', 'Something waits in the dark. Keep the light growing.'));
    }
  }

  function buildUpgrades() {
    ui.upgrades.textContent = '';
    ui.learned.textContent = '';
    uRefs = {};
    let open = 0, known = 0;
    for (const u of UPGRADES) {
      if (S.u[u.id]) {
        const li = el('li');
        li.append(el('b', null, u.name), ' ' + u.text);
        ui.learned.appendChild(li);
        known++;
      } else if (S.seenU[u.id]) {
        const card = el('div', 'card upg');
        const btn = el('button', 'buy');
        btn.type = 'button';
        const name = el('span', 'name', u.name);
        const desc = el('span', 'desc', u.text);
        desc.style.gridColumn = '1 / -1';
        name.style.gridColumn = '1 / -1';
        const { row, parts } = costRow(u.cost);
        btn.append(name, desc, row);
        btn.addEventListener('click', () => buyUpgrade(u.id));
        card.appendChild(btn);
        ui.upgrades.appendChild(card);
        uRefs[u.id] = { card, parts };
        open++;
      }
    }
    if (!open) {
      ui.upgrades.appendChild(el('p', 'empty', known ? 'Nothing new to learn yet. Build more and the marsh will teach you.' : 'Gather a little glow and ideas will come.'));
    }
    ui.learnedHead.hidden = !known;
  }

  function buildChips() {
    ui.chips.textContent = '';
    chipRefs = {};
    for (const r of ['nectar', 'silk', 'lore']) {
      if (!(S.total[r] > 0)) continue;
      const chip = el('div', 'chip');
      const top = el('b');
      const ico = el('i', 'ico ' + r, RES[r].ico);
      const num = document.createTextNode('0');
      top.append(ico, ' ', num);
      const rate = el('small');
      chip.append(top, rate);
      chip.title = RES[r].name;
      ui.chips.appendChild(chip);
      chipRefs[r] = { num, rate };
    }
  }

  function buildFlies(n) {
    ui.flies.textContent = '';
    for (let i = 0; i < n; i++) {
      const f = el('span');
      const rnd = (a, b) => a + Math.random() * (b - a);
      f.style.setProperty('--x', rnd(6, 92) + '%');
      f.style.setProperty('--y', rnd(8, 88) + '%');
      f.style.setProperty('--dx', rnd(-40, 40) + 'px');
      f.style.setProperty('--dy', rnd(-34, 34) + 'px');
      f.style.setProperty('--d', rnd(3.5, 7) + 's');
      f.style.setProperty('--delay', -rnd(0, 6) + 's');
      ui.flies.appendChild(f);
    }
  }

  function makesText(b, c) {
    const each = c.per[b.id];
    const what = RES[b.makes].name.toLowerCase();
    let t = `${b.desc} Each makes ${fmt(each)} ${what} a second`;
    if (b.id === 'loom') t += ` and drinks ${fmt(c.eatPer)} nectar`;
    return t + '.';
  }

  function stockText(r) {
    const v = S.res[r];
    if (v >= 100) return fmtWhole(v);
    return v.toFixed(r === 'lore' ? 2 : 1);
  }
  function signed(n) {
    return (n < 0 ? '−' : '+') + fmt(Math.abs(n));
  }

  function draw() {
    const c = calc(S);

    const sigB = BUILDINGS.map((b) => (S.seenB[b.id] ? 1 : 0)).join('');
    if (sigB !== bSig) { bSig = sigB; buildBuildings(); }
    const sigU = UPGRADES.map((u) => (S.u[u.id] ? 2 : S.seenU[u.id] ? 1 : 0)).join('');
    if (sigU !== uSig) { uSig = sigU; buildUpgrades(); }
    const sigC = ['nectar', 'silk', 'lore'].map((r) => (S.total[r] > 0 ? 1 : 0)).join('');
    if (sigC !== chipSig) { chipSig = sigC; buildChips(); }
    const flies = Math.min(16, S.b.jar);
    if (flies !== flyCount) { flyCount = flies; buildFlies(flies); }

    ui.glow.textContent = fmtWhole(S.res.glow);
    ui.gps.textContent = fmt(c.glow * c.speed);
    ui.tapv.textContent = fmt(c.tapValue);
    ui.halo.style.setProperty('--lum', Math.min(1, 0.28 + Math.log10(1 + c.glow) / 7).toFixed(3));
    document.body.classList.toggle('afterglow', S.afterglow > 0);

    ui.flare.hidden = !S.u.silkwicks;
    if (S.u.silkwicks) {
      ui.flareFill.style.width = (100 * S.flare / FLARE_TAPS) + '%';
      ui.flareLabel.textContent = `Flare in ${FLARE_TAPS - S.flare} taps, worth ${fmt(c.glow * FLARE_SECONDS)} glow`;
    }

    const rates = {
      nectar: (c.nectar - c.eat * S.loomEff) * c.speed,
      silk: c.silk * S.loomEff * c.speed,
      lore: c.lore * c.speed,
    };
    for (const [r, ref] of Object.entries(chipRefs)) {
      ref.num.nodeValue = stockText(r);
      ref.rate.textContent = signed(rates[r]) + ' a second';
    }

    const notes = [];
    if (S.afterglow > 0) notes.push(`Afterglow: everything runs double for ${Math.ceil(S.afterglow)}s.`);
    if (S.u.sweetlight) notes.push(`Sweet Light: +${Math.round(sweetBonus(S) * 100)}% glow from stored nectar.`);
    ui.status.textContent = notes.join(' ');
    if (S.b.loom > 0 && S.loomsOn && S.loomEff < 0.999) {
      ui.status.appendChild(el('span', 'warn', ` Looms are short of nectar and running at ${Math.round(S.loomEff * 100)}%.`));
    }

    for (const b of BUILDINGS) {
      const ref = bRefs[b.id];
      if (!ref) continue;
      const cost = buildingCost(S, b.id, S.buyN);
      const ok = canPay(S, cost);
      ref.card.classList.toggle('can', ok);
      ref.card.classList.toggle('cant', !ok);
      ref.count.textContent = S.b[b.id];
      ref.desc.textContent = makesText(b, c);
      paintCost(ref.parts, cost);
      const nm = nextMilestone(S.b[b.id]);
      ref.next.textContent = S.b[b.id] > 0 && nm ? `Output doubles at ${nm}.` : '';
      if (ref.toggle) {
        ref.toggle.textContent = S.loomsOn ? 'Looms are running. Pause them to save nectar.' : 'Looms are paused. Start them again.';
      }
    }
    for (const [id, ref] of Object.entries(uRefs)) {
      const ok = canPay(S, U[id].cost);
      ref.card.classList.toggle('can', ok);
      ref.card.classList.toggle('cant', !ok);
      paintCost(ref.parts, U[id].cost);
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
      for (const k of ['res', 'total', 'b', 'u', 'seenB', 'seenU']) Object.assign(s[k], d[k] || {});
      for (const k of ['taps', 'flare', 'afterglow', 'savedAt']) if (typeof d[k] === 'number') s[k] = d[k];
      if (typeof d.loomsOn === 'boolean') s.loomsOn = d.loomsOn;
      if (d.buyN === 10) s.buyN = 10;
      S = s;
      const away = Math.max(0, (Date.now() - S.savedAt) / 1000);
      if (away > 30) {
        const before = S.total.glow;
        advance(S, away);
        const made = S.total.glow - before;
        if (made > 0) say(`While you were away the marsh made ${fmt(made)} glow.`);
      } else if (S.total.glow > 0) {
        say('The lantern is still burning. Welcome back.');
      }
    } catch (e) {
      S = fresh();
    }
  }

  // ---------- wiring ----------

  ui.lantern.addEventListener('click', (ev) => {
    const box = ui.stage.getBoundingClientRect();
    const keyboard = ev.detail === 0;
    const x = keyboard ? box.width / 2 : ev.clientX - box.left;
    const y = keyboard ? box.height / 2 - 60 : ev.clientY - box.top - 10;
    tap(x + (Math.random() * 30 - 15), y);
  });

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
    if (Date.now() - resetArmed < 4000) {
      S = fresh();
      bSig = uSig = chipSig = ''; flyCount = -1;
      setBuyN(1);
      save();
      say('The marsh is dark. Tap the lantern.');
      btn.textContent = 'Start over';
      btn.classList.remove('danger');
      resetArmed = 0;
    } else {
      resetArmed = Date.now();
      btn.textContent = 'Tap again to erase everything';
      btn.classList.add('danger');
      setTimeout(() => {
        if (resetArmed && Date.now() - resetArmed >= 3900) {
          btn.textContent = 'Start over';
          btn.classList.remove('danger');
          resetArmed = 0;
        }
      }, 4000);
    }
  });

  load();
  setBuyN(S.buyN);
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
  window.marsh = {
    get state() { return S; },
    calc: () => calc(S), advance: (sec) => advance(S, sec), tap: () => tap(100, 100),
    buyBuilding, buyUpgrade, buildingCost: (id, n) => buildingCost(S, id, n || 1), BUILDINGS, UPGRADES,
  };
})();
