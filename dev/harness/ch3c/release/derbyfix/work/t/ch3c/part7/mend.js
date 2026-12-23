// Part 7's exit, played by a bot on the snorkel: from the Wet Barn's stall front (where the evening routine ends), swim
// to corral #3, pick up each broken piece (swim within 1.2 m: no button), PLANT it at a glowing spot (BUBBLE), fetch the
// kelp strand by Saddle Key, hand it to Sunny at the gate, then the supper card and step 'derby'.
// Checks: done in under 180 s of game time; the air never warns, never floats up; `mended` counts up 1..5 and is saved
// each time; a reload after two pieces resumes at two (two set, three on the sand); PLANT is the word at a spot with a
// piece (and only then); the supper card shows (picture + Ma Hattie's line) and BUBBLE reads it on; step 'derby';
// talked holds 'rope' and 'supper'; the corral is whole after. Then a reload in 'derby' keeps it whole.
// node harness.js ch3c/part7/mend.js [--mobile]
const L = require('./lib.js');
const BOT = () => {
  const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
  const cr = C.L.corrals.find((k) => k.id === 3);
  const R = window.__run = window.__run || { log: [], words: [], mendedSeen: [], saved: [] };
  const surf = (x, z) => new V(x, -0.55, z);
  const swimTop = (x, z, r = 1.5, maxT = 60) => B.swim(surf(x, z), 1, r, maxT, 0.35);
  const breathe = () => { const t0 = B.t; B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5); B.wait(0.6); return B.t - t0; };
  R.piece = (i) => {
    const pc = m.pieces[i];
    swimTop(pc.x, pc.z, 1.6);
    B.swim(pc.at, 0.8, 0.6, 12, 0.45);
    B.wait(0.1);
    R.log.push(['pick', i, m.state().held, +B.t.toFixed(1)]);
    // to the nearest open spot, a little above it (planting from above, as a snorkeller would)
    const st = m.state(); let best = -1, bd = 1e9;
    m.gaps.forEach((g, k) => { if (st.filled[k]) return; const dd = Math.hypot(g.x - P.pos.x, g.z - P.pos.z); if (dd < bd) { bd = dd; best = k; } });
    const g = m.gaps[best];
    B.swim(new V(g.x, g.y + 2.4, g.z), 0.8, 0.9, 12, 0.45);
    B.wait(0.2);
    R.words.push([C.act.word, m.state().held]);
    B.press('b');
    R.log.push(['plant', best, c.ch3.s.mended, +B.t.toFixed(1)]);
    R.mendedSeen.push(c.ch3.s.mended);
    R.saved.push(JSON.parse(localStorage.getItem('deep-breath-v1')).ch3.mended);
    breathe();
  };
  R.rope = () => {
    const s = m.strandAt;
    swimTop(s.x - 2, s.z - 2, 1.5, 80);
    B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45);
    B.wait(0.2);
    R.log.push(['strand', m.state().holdStrand, +B.t.toFixed(1)]);
    breathe();
    const w = p.cowboys.where('sunny');
    swimTop(w.x, w.z, 2.5, 80);
    B.wait(0.3);
    R.log.push(['given', m.state().rope, m.state().holdStrand, +B.t.toFixed(1)]);
  };
  return { cr: { x: cr.x, z: cr.z } };
};
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // the first half: from the stall front to corral #3, two pieces, with nothing carried a word that isn't PLANT
  const a = await page.evaluate((bot) => {
    eval('(' + bot + ')')();
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, R = window.__run;
    const J = p.care.jobPoint, wb = c.C.L.wetBarn;
    for (let i = 0; i < 20; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); B.tick(); }
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    // out of the barn (its door is west), up, round the island's south shore
    B.swim(new V(wb.door.x + 3, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 1, 1, 20, 0.45);
    B.swim(new V(wb.door.x - 3, -0.5, wb.door.z - 2), 1, 0.8, 10, 0.45);
    for (const [x, z] of [[-34, -80], [18, -86]]) B.swim(new V(x, -0.55, z), 1, 2.5, 60, 0.35);
    const o = { arriveT: +B.t.toFixed(1), toast: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent) };
    const st0 = m.state();
    o.wordNoPiece = c.C.act.word; o.where = st0.where; o.on = st0.on;
    R.piece(0); R.piece(1);
    o.t = +B.t.toFixed(1); o.warn = B.warn; o.floats = B.floats; o.minAir = +B.minAir.toFixed(1);
    o.log = R.log.slice(); o.words = R.words.slice(); o.seen = R.mendedSeen.slice(); o.saved = R.saved.slice();
    o.tip = [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent);
    return o;
  }, BOT.toString());
  console.log(JSON.stringify(a));
  L.check('mending day is on, everyone at corral #3', a.on && Object.values(a.where).every((w) => w === 'mend'), JSON.stringify(a.where));
  L.check('picked and planted two: PLANT on BUBBLE at the spot with a piece', a.words.every((w) => w[0] === 'PLANT' && w[1] >= 0) && a.seen.join() === '1,2', JSON.stringify(a.words));
  L.check('mended saved at once each time (1, 2)', a.saved.join() === '1,2', a.saved.join());
  L.check('no PLANT word without a piece', a.wordNoPiece !== 'PLANT', String(a.wordNoPiece));
  const t1 = a.t;
  const sv = await L.read(page);
  // reload mid-way
  await L.gotoWV(page, h, sv);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const b = await page.evaluate(() => { const m = window.__ch3.parts.mend, B = window.__b; for (let i = 0; i < 5; i++) B.tick(); const st = m.state(); return { st, sand: m.pieces.filter((p) => p.where === 'sand').length, setVis: m.meshes.set.visible }; });
  console.log(JSON.stringify(b));
  L.check('reload mid-way: two set, three on the sand, still mending day, the rope still to do', b.st.on && b.st.mended === 2 && b.st.filled.join() === 'true,true,false,false,false' && b.sand === 3 && !b.st.rope, JSON.stringify(b.st));
  // the rest: three pieces, the rope, supper
  const c2 = await page.evaluate((bot) => {
    eval('(' + bot + ')')();
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, R = window.__run;
    const cr = c.C.L.corrals.find((k) => k.id === 3);
    // back by the corral (the reload put you at the spawn: that swim is not part of the job)
    for (let i = 0; i < 10; i++) { P.pos.set(cr.x - 14, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); }
    B.t = 0; B.minAir = 1e9; B.warn = false; B.floats = 0;
    for (const i of [2, 3, 4]) R.piece(i);
    const afterPieces = { mended: c.ch3.s.mended, step: c.ch3.s.step, open: p.story.open };
    R.rope();
    let k = 0; while (!p.story.open && k < 120) { B.tick(); k++; }
    const o = { afterPieces, t: +B.t.toFixed(1), log: R.log.slice(), words: R.words.slice(), seen: R.mendedSeen.slice(), saved: R.saved.slice(), warn: B.warn, floats: B.floats, minAir: +B.minAir.toFixed(1) };
    o.card = { open: p.story.open, title: document.getElementById('story-title').textContent, svg: !!document.querySelector('#story-text svg'), text: document.getElementById('story-text').textContent, pages: p.story.pages };
    o.step = c.ch3.s.step; o.talked = [...c.ch3.s.talked];
    B.press('b'); B.tick();
    o.card2 = { open: p.story.open, title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent };
    o.toasts = [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent);
    return o;
  }, BOT.toString());
  console.log(JSON.stringify(c2));
  await page.screenshot({ path: __dirname + '/shots/mend-supper-2' + (mobile ? '-m' : '') + '.png' });
  L.check('five set, mended 3, 4, 5 saved each time; no supper before the rope', c2.seen.join() === '3,4,5' && c2.saved.join() === '3,4,5' && c2.afterPieces.mended === 5 && c2.afterPieces.step === 'mend' && !c2.afterPieces.open, JSON.stringify(c2.afterPieces));
  L.check('the strand taken, handed to Sunny', c2.log.some((l) => l[0] === 'strand' && l[1]) && c2.log.some((l) => l[0] === 'given' && l[1] && !l[2]), JSON.stringify(c2.log.slice(-2)));
  L.check('the supper card: its picture and the line', c2.card.open && c2.card.title === 'Supper on the pier' && c2.card.svg && /long table under lanterns/.test(c2.card.text), JSON.stringify(c2.card));
  L.check('BUBBLE reads it on to Ma Hattie: "Derby\'s tomorrow. Tonight, we\'re just neighbours."', c2.card2.open && c2.card2.title === 'Ma Hattie Marlow' && /Tonight, we're just neighbours/.test(c2.card2.text), JSON.stringify(c2.card2));
  L.check('step derby; talked holds rope and supper', c2.step === 'derby' && c2.talked.includes('rope') && c2.talked.includes('supper'), JSON.stringify(c2.talked));
  const total = t1 + c2.t;
  L.check('done in under 3 minutes of game time (two halves)', total < 180, `${t1} + ${c2.t} = ${total.toFixed(1)} s`);
  L.check('snorkel: the air never warned, never floated up', !a.warn && !c2.warn && a.floats === 0 && c2.floats === 0, `min air ${a.minAir}, ${c2.minAir}`);
  const s2 = await L.read(page);
  L.check('saved: step derby, mended 5, rope, supper', s2.ch3.step === 'derby' && s2.ch3.mended === 5 && s2.ch3.talked.includes('rope') && s2.ch3.talked.includes('supper'));
  // after: the corral whole, nothing glowing, the rope tied; the folk go home once you're away
  const after = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, M = m.meshes;
    p.story.hide();
    for (let i = 0; i < 30; i++) B.tick();
    const o = { ring: m.state().ring, glow: M.glow.visible, loose: M.loose.visible, set: M.set.visible, rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, strand: M.strand.visible };
    for (let i = 0; i < 60; i++) { P.pos.set(-60, -0.6, -60); P.vel.set(0, 0, 0); B.tick(); }
    o.where = m.state().where; o.hattie = p.cowboys.where('hattie'); o.sunnyParked = p.cowboys.parked('sunny');
    o.goal = p.story.goalText();
    return o;
  });
  console.log(JSON.stringify(after));
  L.check('after: the corral whole (the ring as part 2 drew it, no set piece), no glow, no loose piece, the rope tied', after.ring === 5 && !after.set && !after.glow && !after.loose && after.rope && !after.frayed && !after.strand, JSON.stringify(after));
  L.check('the folk go back home once out of sight; Sunny rides on', Object.values(after.where).every((w) => w === 'home') && !after.sunnyParked, JSON.stringify(after.where));
  L.summary(h);
};
