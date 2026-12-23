// verify2/play.js: mending day in ONE page, no reload, no teleport after the evening routine, in an order the builder's
// bots don't use: the kelp rope FIRST (from the Wet Barn straight to Saddle Key), then the pieces farthest-first, each
// planted in the gap FARTHEST from where it lay (any piece fits any spot), with real input (E on desktop, a real touch
// tap on BUBBLE with --mobile), the '?' opened with a real tap/click mid-way, and the supper card read with real input.
// Checks: total game time from the saddle card to step 'derby' < 180 s, snorkel never warns or floats up, pips shown
// while carrying, the toasts' copy, Hollis's tip, Abe drops (twice per doc), Jinx grumbles then works hard, the '?'
// tally, the ranch at corral #3, no page errors.
const L = require('../lib.js');
const SH = __dirname + '/shots/';
const BOT = () => {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
  const W = window.__w = window.__w || { log: [], jinx: [], pipSeen: [], words: [] };
  W.surfTo = (x, z, r = 1.5, maxT = 90) => B.swim(new V(x, -0.55, z), 1, r, maxT, 0.35);
  W.breathe = () => { B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.4); };
  W.pip = () => { const e = document.getElementById('ch3-mend-pips'); return !!e && !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none'; };
  W.farthestPiece = () => { let bi = -1, bd = -1; m.pieces.forEach((q, i) => { if (q.where !== 'sand') return; const dd = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (dd > bd) { bd = dd; bi = i; } }); return bi; };
  W.getPiece = (i) => {
    const q = m.pieces[i];
    W.surfTo(q.x, q.z, 1.6);
    B.swim(q.at, 0.8, 0.6, 14, 0.45); B.wait(0.1);
    const held = m.state().held;
    W.pipSeen.push(W.pip());
    return held;
  };
  W.toFarGap = () => {
    const st = m.state(); let g = -1, bd = -1;
    m.gaps.forEach((gg, k) => { if (st.filled[k]) return; const dd = Math.hypot(gg.x - P.pos.x, gg.z - P.pos.z); if (dd > bd) { bd = dd; g = k; } });
    const gg = m.gaps[g];
    W.breathe();
    W.surfTo(gg.x, gg.z, 1.2, 30);           // float on the surface over the glow (a snorkeller plants from above?)
    B.wait(0.3);
    W.words.push({ g, word: C.act.word, btn: document.querySelector('#btnB span').textContent, y: +P.pos.y.toFixed(2), gy: +gg.y.toFixed(2) });
    if (C.act.word !== 'PLANT') { B.swim(new V(gg.x, gg.y + 2.0, gg.z), 0.8, 0.9, 12, 0.45); B.wait(0.2); W.words.push({ g, dived: true, word: C.act.word }); }
    return g;
  };
  W.jinxNow = () => p.cowboys.folk.jinx?.idle;
  return true;
};
async function bubble(page, mobile) {
  if (mobile) { const bb = await page.locator('#btnB').boundingBox(); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); }
  else await page.keyboard.press('e');
  await page.waitForTimeout(150);
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__b.tick(); });
}
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('care', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }, L.STAL('Clover', 'coral', 0.5)));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const a = await page.evaluate((bot) => {
    eval('(' + bot + ')')();
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts;
    for (let i = 0; i < 30; i++) { P.pos.copy(p.care.jobPoint); P.vel.set(0, 0, 0); B.tick(); }
    const before = { mendOn: p.mend.state().on, ring: p.mend.state().ring, step: c.ch3.s.step };
    p.care.feedNow(); B.tick(); p.care.brushNow(); B.tick(); p.care.bedNow(); B.tick();
    let k = 0; while (!(c.ch3.s.step === 'mend' && p.story.open) && k < 300) { P.vel.set(0, 0, 0); B.tick(); k++; }
    return { before, step: c.ch3.s.step, open: p.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent };
  }, BOT.toString());
  console.log(JSON.stringify(a));
  L.check('before mending day (care): mend off, corral whole', !a.before.mendOn && a.before.ring === 5, JSON.stringify(a.before));
  L.check('saddle card opens, step mend', a.step === 'mend' && a.open, a.title);
  await page.screenshot({ path: SH + 'p0-saddle' + (mobile ? '-m' : '') + '.png' });
  // read the saddle card on with real input
  await page.evaluate(() => { window.__b.t = 0; window.__b.minAir = 1e9; window.__b.warn = false; window.__b.floats = 0; });
  for (let k = 0; k < 4; k++) { const open = await page.evaluate(() => window.__ch3.parts.story.open); if (!open) break; await bubble(page, mobile); await page.waitForTimeout(250); }
  const a2 = await page.evaluate(() => { const B = window.__b; B.wait(0.5); return { open: window.__ch3.parts.story.open, toasts: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent) }; });
  console.log(JSON.stringify(a2));
  L.check('saddle card closed with real input; "Mending day / The whole ranch turns out." toast', !a2.open && a2.toasts.some((t) => /Mending day/.test(t) && /whole ranch turns out/.test(t)), JSON.stringify(a2.toasts));
  await page.screenshot({ path: SH + 'p1-start' + (mobile ? '-m' : '') + '.png' });
  // ROPE FIRST: out of the barn, straight to Saddle Key's kelp
  const b = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, W = window.__w, C = c.C;
    const wb = C.L.wetBarn;
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    const s = m.strandAt;
    const t0 = B.t;
    W.surfTo(s.x - 2, s.z - 2, 1.5, 120);
    const tSwim = +(B.t - t0).toFixed(1);
    B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2);
    const o = { tSwim, had: m.state().holdStrand, pip: W.pip(), toasts: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent), t: +B.t.toFixed(1), stallionPos: null };
    W.breathe();
    return o;
  });
  console.log(JSON.stringify(b));
  L.check('strand taken by swimming to it (rope first, before any piece)', b.had, JSON.stringify(b));
  L.check('kelp pip shows while carrying the strand', b.pip);
  L.check('toast "Kelp rope / Hand it to Sunny."', b.toasts.some((t) => /Kelp rope/.test(t) && /Hand it to Sunny/.test(t)), JSON.stringify(b.toasts));
  await page.screenshot({ path: SH + 'p2-strand' + (mobile ? '-m' : '') + '.png' });
  const c1 = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, W = window.__w;
    const sun = p.cowboys.where('sunny');
    W.surfTo(sun.x, sun.z, 2.5, 120); B.wait(0.3);
    return { rope: m.state().rope, hold: m.state().holdStrand, t: +B.t.toFixed(1), toasts: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent), supperT: m.state().supperT, open: p.story.open, jinx: W.jinxNow(), where: m.state().where };
  });
  console.log(JSON.stringify(c1));
  L.check('Sunny ties the rope on (swim up to her); no supper yet with 0 pieces', c1.rope && !c1.hold && c1.supperT < 0 && !c1.open, JSON.stringify(c1));
  L.check('toast "Sunny Marlow / A tip of the hat."', c1.toasts.some((t) => /Sunny Marlow/.test(t) && /tip of the hat/.test(t)), JSON.stringify(c1.toasts));
  L.check('the ranch is at corral #3', Object.values(c1.where).every((w) => w === 'mend'), JSON.stringify(c1.where));
  L.check('Jinx works hard once the rope is tied (doc: grumbling, then working hardest)', c1.jinx === 'hard', String(c1.jinx));
  // pieces, farthest first, each to the farthest open gap, with REAL input
  const plants = [];
  for (let n = 0; n < 5; n++) {
    const r = await page.evaluate(() => { const W = window.__w; const i = W.farthestPiece(); const held = W.getPiece(i); if (held < 0) return { i, held }; const g = W.toFarGap(); return { i, held, g, word: window.__ch3.C.act.word, btn: document.querySelector('#btnB span').textContent }; });
    if (r.held < 0) { L.check('piece ' + r.i + ' picked by swimming to it', false, JSON.stringify(r)); break; }
    if (n === 0) await page.screenshot({ path: SH + 'p3-carry-at-gap' + (mobile ? '-m' : '') + '.png' });
    const before = await page.evaluate(() => window.__ch3.ch3.s.mended);
    await bubble(page, mobile);
    const after = await page.evaluate(() => { const st = window.__ch3.parts.mend.state(); return { mended: window.__ch3.ch3.s.mended, filled: st.filled, saved: JSON.parse(localStorage.getItem('deep-breath-v1')).ch3.mended, pip: window.__w.pip() }; });
    plants.push({ ...r, before, ...after });
    if (n === 0) {
      await page.waitForTimeout(200);
      await page.screenshot({ path: SH + 'p4-planted1' + (mobile ? '-m' : '') + '.png' });
      const tips = await page.evaluate(() => [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent));
      L.check('Hollis\'s tip after the first plant', tips.some((t) => /Hollis/.test(t) && /grow again/.test(t)), JSON.stringify(tips));
    }
    if (n === 1) {
      // the '?' with a real tap / click mid-way
      const q = await page.locator('#quest').boundingBox();
      if (mobile) await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); else await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2);
      await page.waitForTimeout(300);
      const goal = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, html: document.getElementById('story-text').innerHTML, text: document.getElementById('story-text').textContent, on: document.querySelectorAll('#story .ch3-tally svg:not(.off)').length, off: document.querySelectorAll('#story .ch3-tally svg.off').length }));
      await page.screenshot({ path: SH + 'p5-goal' + (mobile ? '-m' : '') + '.png' });
      console.log('goal', JSON.stringify({ ...goal, html: undefined }));
      L.check('the ? card: tally 2 coral + rope on, 3 off; the jobs left in doc copy', goal.open && goal.on === 3 && goal.off === 3 && /Broken coral pieces lie in the sand near the corral/.test(goal.text), JSON.stringify(goal.text));
      await bubble(page, mobile);
      await page.evaluate(() => { const p = window.__ch3.parts; if (p.story.open) p.story.hide(); });
    }
    await page.evaluate(() => window.__w.breathe());
  }
  console.log(JSON.stringify(plants));
  L.check('every plant: PLANT on BUBBLE at the glow, real input set it, saved at once (1..5)', plants.length === 5 && plants.every((x, k) => x.word === 'PLANT' && x.btn === 'PLANT' && x.mended === k + 1 && x.saved === k + 1), JSON.stringify(plants.map((x) => [x.word, x.btn, x.mended, x.saved])));
  L.check('any piece fits any spot: pieces planted in gaps other than their own', plants.some((x) => x.i !== x.g), JSON.stringify(plants.map((x) => [x.i, x.g])));
  L.check('coral pip showed while carrying each piece', (await page.evaluate(() => window.__w.pipSeen)).every(Boolean));
  const words = await page.evaluate(() => window.__w.words);
  console.log('words', JSON.stringify(words));
  L.check('PLANT reads from the surface over the glow (snorkel-friendly, no dive needed)', words.every((w) => !w.dived), JSON.stringify(words));
  const d1 = await page.evaluate(() => {
    const p = window.__ch3.parts, B = window.__b; let k = 0; while (!p.story.open && k < 150) { B.tick(); k++; }
    return { open: p.story.open, title: document.getElementById('story-title').textContent, svg: !!document.querySelector('#story-text svg'), text: document.getElementById('story-text').textContent, step: window.__ch3.ch3.s.step, t: +B.t.toFixed(1), warn: B.warn, floats: B.floats, minAir: +B.minAir.toFixed(1), abe: p.mend.state().abe, log: p.mend.log.map((e) => e.ev) };
  });
  console.log(JSON.stringify(d1));
  await page.screenshot({ path: SH + 'p6-supper' + (mobile ? '-m' : '') + '.png' });
  L.check('supper card opens by itself after the fifth piece (rope already on)', d1.open && d1.title === 'Supper on the pier' && d1.svg && /long table under lanterns/.test(d1.text), JSON.stringify(d1.title));
  L.check('done in under 3 minutes of game time from the saddle card (incl. all swimming)', d1.t < 180, d1.t + ' s');
  L.check('snorkel: no air warning, no float-up', !d1.warn && d1.floats === 0, `minAir ${d1.minAir}`);
  L.check('Little Abe dropped his piece twice (doc)', d1.abe === 2, 'drops ' + d1.abe);
  await bubble(page, mobile); await page.waitForTimeout(300);
  const p2 = await L.card(page);
  await page.screenshot({ path: SH + 'p7-hattie' + (mobile ? '-m' : '') + '.png' });
  L.check('Ma Hattie: "Derby\'s tomorrow. Tonight, we\'re just neighbours."', p2 && /Ma Hattie/.test(p2.title) && /Derby's tomorrow\. Tonight, we're just neighbours\./.test(p2.text), JSON.stringify(p2));
  await bubble(page, mobile); await page.waitForTimeout(300);
  const e = await page.evaluate(() => ({ open: window.__ch3.parts.story.open, goal: window.__ch3.parts.story.goalText(), st: window.__ch3.parts.mend.state() }));
  const s = await L.read(page);
  L.check('card closed, step derby saved with mended 5, rope, supper', !e.open && s.ch3.step === 'derby' && s.ch3.mended === 5 && s.ch3.talked.includes('rope') && s.ch3.talked.includes('supper'), JSON.stringify({ open: e.open, step: s.ch3.step }));
  console.log('goal after:', e.goal);
  L.check('after: corral whole, mending off', e.st.ring === 5 && !e.st.on, JSON.stringify(e.st));
  L.summary(h);
};
