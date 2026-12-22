// verify2/break.js: try to break mending day (no way to fail; state saved mid-way resumes).
//  A. carrying a piece: TALK to Ma Hattie (away from a spot) opens her mending lines, the piece is still yours after
//  B. BUBBLE at a spot with no piece: nothing set
//  C. carrying a piece you can't pick a second; piece + strand both carried at once
//  D. run out of air on the snorkel while carrying both (float-up): nothing lost
//  E. carry a piece to the far side of the map for 90 s and back: still yours, then PLANT works
//  F. reload while carrying a piece and the strand: piece back on the sand, strand back on the kelp, nothing counted
//  G. a save with mended 5 and no rope: no supper; the goal asks only for the rope; the rope then brings supper
//  H. a save with mended 5, rope, no supper (closed mid-way): supper comes by itself after the dive starts
//  I. odd saves: mended 9 / -3 / "x" clamp; mended 3 + rope resumes 3 set and the rope tied
//  J. layout: pieces clear of rock, all <= 6.5 m deep; no person standing on a piece or a glowing spot
const L = require('../lib.js');
const SH = __dirname + '/shots/';
const mst = L.mst;
const corralPut = (page) => page.evaluate(() => { const c = window.__ch3, P = window.__dive.P, cr = c.C.L.corrals.find((k) => k.id === 3); for (let k = 0; k < 15; k++) { P.pos.set(cr.x - 14, -0.6, cr.z); P.vel.set(0, 0, 0); window.__b.tick(); } c.parts.story.hide?.(); });
async function fresh(page, h, extra = {}, step = 'mend') {
  await L.gotoWV(page, h, L.seed7(extra, step));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await corralPut(page);
}
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const { check } = L;
  await fresh(page, h);
  // J. layout
  const J = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, w = window.__dive.world, SOL = w.solids?.withRocks || w.solids, cb = c.parts.cowboys;
    const pieces = m.pieces.map((p) => ({ i: p.i, depth: +(-p.y).toFixed(2), rock: SOL?.dist ? +SOL.dist(p.x, p.y + 0.3, p.z).toFixed(2) : null }));
    const folk = Object.keys(cb.folk).map((id) => { const f = cb.folk[id]; return { id, x: f.pos.x, z: f.pos.z, on: f.on }; }).filter((f) => f.on);
    let close = [];
    for (const f of folk) {
      for (const p of m.pieces) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < 1.4) close.push([f.id, 'piece', p.i, +d.toFixed(2)]); }
      for (const g of m.gaps) { const d = Math.hypot(f.x - g.x, f.z - g.z); if (d < 1.4) close.push([f.id, 'gap', g.i, +d.toFixed(2)]); }
    }
    const jinx = cb.folk.jinx.idle;
    return { pieces, close, jinx, gaps: m.gaps.map((g) => +(-g.y).toFixed(2)), strandDepth: +(-m.strandAt.y).toFixed(2) };
  });
  console.log('J', JSON.stringify(J));
  check('J: pieces clear of rock (>0.5 m) and <= 6.5 m deep; the strand <= 6.5 m', J.pieces.every((p) => (p.rock === null || p.rock > 0.5) && p.depth <= 6.5) && J.strandDepth <= 6.5, JSON.stringify(J.pieces));
  check('J: nobody stands on a piece or a glowing spot (1.4 m)', J.close.length === 0, JSON.stringify(J.close));
  check('J: Jinx grumbles at the start', J.jinx === 'grumble', J.jinx);
  // A. carry a piece, then talk to Hattie
  const A = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, cb = c.parts.cowboys, V = B.V, C = c.C;
    m.pickNow(0); B.tick();
    const h = cb.where('hattie'), f = cb.folk.hattie;
    // swim to her (her `at`), away from the spots
    B.swim(new V(f.at.x, f.at.y, f.at.z + 0.1), 0.8, 1.6, 30, 0.45);
    B.wait(0.3);
    const o = { held: m.state().held, word: C.act.word, distSpot: Math.min(...m.gaps.map((g) => Math.hypot(g.x - P.pos.x, g.z - P.pos.z))) };
    return o;
  });
  console.log('A', JSON.stringify(A));
  if (A.word === 'TALK') {
    await page.evaluate(() => { window.__b.press('b'); window.__b.wait(0.3); });
    const card1 = await L.card(page);
    await page.screenshot({ path: SH + 'b-hattie' + (mobile ? '-m' : '') + '.png' });
    const lines = [];
    for (let k = 0; k < 5; k++) { const cd = await L.card(page); if (!cd) break; lines.push(cd.text); await page.evaluate(() => { window.__b.press('b'); window.__b.wait(0.3); }); }
    const after = await mst(page);
    console.log('A lines', JSON.stringify(lines));
    check('A: carrying a piece, TALK to Ma Hattie gives her mending day lines (doc copy)', card1 && /Ma Hattie/.test(card1.title) && lines.join(' ').includes('A big swell has knocked loose the posts of corral #3.') && lines.join(' ').includes('Everybody helps, everybody eats.'), JSON.stringify(lines));
    check('A: the piece is still carried after the talk', after.held === 0, String(after.held));
  } else check('A: TALK offered by Ma Hattie while carrying a piece away from spots', false, JSON.stringify(A));
  // B + C
  const BC = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, V = B.V;
    const o = {};
    // C: touch another piece while carrying: not picked
    const q = m.pieces[1];
    for (let k = 0; k < 10; k++) { P.pos.copy(q.at); P.vel.set(0, 0, 0); B.tick(); }
    o.secondPicked = m.pieces[1].where; o.held = m.state().held;
    // strand too
    o.strand = m.strandNow(); B.tick(); o.both = m.state().held === 0 && m.state().holdStrand;
    return o;
  });
  check('C: carrying one piece, touching another does not take it', BC.secondPicked === 'sand' && BC.held === 0, JSON.stringify(BC));
  check('C: a piece and the strand carried together', BC.both, JSON.stringify(BC));
  // D. out of air while carrying both
  const D = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, d = window.__dive, cr = c.C.L.corrals.find((k) => k.id === 3);
    const y = d.world.floorAt ? d.world.floorAt(cr.x - 12, cr.z) : -4.5;
    let fu = false;
    for (let k = 0; k < 30 * 45 && !fu; k++) { P.pos.set(cr.x - 12, -4.2, cr.z); P.vel.set(0, 0, 0); B.tick(); fu = P.floatUp; }
    B.wait(15);
    const o = { floated: fu, held: m.state().held, strand: m.state().holdStrand, mended: c.ch3.s.mended, step: c.ch3.s.step, cards: c.parts.story.open ? document.getElementById('story-title').textContent : '' };
    o.toasts = [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent);
    return o;
  });
  console.log('D', JSON.stringify(D));
  check('D: out of air on the snorkel (floated up): piece and strand still carried, nothing reset, no fail card', D.floated && D.held === 0 && D.strand && D.step === 'mend' && !D.cards, JSON.stringify(D));
  // B: BUBBLE at a spot with no piece -> first plant, then press again at another spot with nothing held
  const B2 = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, V = B.V;
    P.air = 30;
    m.plantNow(0); B.tick(); c.parts.story.hide?.();
    const g = m.gaps[1];
    for (let k = 0; k < 10; k++) { P.pos.set(g.x, g.y + 1.5, g.z); P.vel.set(0, 0, 0); B.tick(); }
    const word = c.C.act.word;
    B.press('b'); B.wait(0.3);
    return { word, mended: c.ch3.s.mended, filled: m.state().filled };
  });
  check('B: BUBBLE at a glowing spot with nothing carried sets nothing (word not PLANT)', B2.word !== 'PLANT' && B2.mended === 1 && B2.filled.join() === 'true,false,false,false,false', JSON.stringify(B2));
  // E. a piece to the far side of the map and back
  const E = await page.evaluate(() => {
    const c = window.__ch3, m = c.parts.mend, B = window.__b, P = window.__dive.P, V = B.V, sp = c.C.L.spawn || { x: 0, z: 0 };
    m.pickNow(); B.tick();
    const i = m.state().held;
    for (let k = 0; k < 10; k++) { P.pos.set(-150, -0.6, 140); P.vel.set(0, 0, 0); B.tick(); }
    B.wait(90);
    const far = { held: m.state().held, goal: c.parts.story.goalHtml() };
    const g = m.gaps[2];
    for (let k = 0; k < 10; k++) { P.pos.set(g.x, g.y + 2, g.z); P.vel.set(0, 0, 0); B.tick(); }
    const word = c.C.act.word;
    B.press('b'); B.wait(0.3);
    return { i, far: { held: far.held, setIt: /Set it on a glowing spot on the ring/.test(far.goal) }, word, mended: c.ch3.s.mended };
  });
  check('E: a piece carried far away for 90 s is still yours; goal says "Set it on a glowing spot on the ring."; PLANT then sets it', E.far.held === E.i && E.far.setIt && E.word === 'PLANT' && E.mended === 2, JSON.stringify(E));
  // F. reload while carrying a piece and the strand
  await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, B = window.__b; m.pickNow(); B.tick(); if (!m.state().holdStrand) m.strandNow(); B.tick(); });
  const Fpre = await mst(page);
  const sv = await L.read(page);
  await L.gotoWV(page, h, sv); await L.dive(page, 'snorkel'); await L.setup(page); await corralPut(page);
  const F = await page.evaluate(() => { const m = window.__ch3.parts.mend; return { st: m.state(), sand: m.pieces.filter((p) => p.where === 'sand').length, strandVis: m.meshes.strand.visible, frayed: m.meshes.ropeFrayed.visible }; });
  console.log('F', JSON.stringify({ Fpre: { held: Fpre.held, hs: Fpre.holdStrand, mended: Fpre.mended }, F }));
  check('F: reload while carrying piece+strand: mended 2 kept, 3 pieces back on the sand, nothing carried, strand back by the kelp, rope still frayed', Fpre.held >= 0 && Fpre.holdStrand && F.st.mended === 2 && F.sand === 3 && F.st.held < 0 && !F.st.holdStrand && F.strandVis && F.frayed && F.st.ring === 2, JSON.stringify(F));
  // G. mended 5, no rope
  await fresh(page, h, { mended: 5 });
  const G = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend, B = window.__b; B.wait(4); const o = { open: c.parts.story.open, step: c.ch3.s.step, ring: m.state().ring, goal: c.parts.story.goalHtml(), glow: m.meshes.glow.visible }; m.strandNow(); B.tick(); m.giveNow(); let k = 0; while (!c.parts.story.open && k < 150) { B.tick(); k++; } o.after = { open: c.parts.story.open, title: document.getElementById('story-title').textContent, step: c.ch3.s.step }; return o; });
  console.log('G', JSON.stringify({ ...G, goal: G.goal.replace(/<svg[\s\S]*?<\/svg>/g, '[svg]') }));
  check('G: mended 5 and no rope: no supper, ring whole (5), goal asks only for the rope', !G.open && G.step === 'mend' && G.ring === 5 && /fetch a strand from the kelp by Saddle Key/.test(G.goal) && !/Broken coral pieces/.test(G.goal), JSON.stringify({ open: G.open, ring: G.ring }));
  check('G: then the rope brings the supper card and step derby', G.after.open && G.after.title === 'Supper on the pier' && G.after.step === 'derby', JSON.stringify(G.after));
  // H. mended 5, rope, no supper
  await fresh(page, h, { mended: 5, talked: [...L.TALKED7, 'rope'] });
  const H = await page.evaluate(() => { const c = window.__ch3, B = window.__b; let k = 0; while (!c.parts.story.open && k < 200) { B.tick(); k++; } return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, step: c.ch3.s.step, secs: +(k / 30).toFixed(1) }; });
  check('H: all done but supper unseen: the supper card comes by itself, step derby', H.open && H.title === 'Supper on the pier' && H.step === 'derby', JSON.stringify(H));
  // I. odd saves
  const odd = [];
  for (const v of [9, -3, 'x', 2.6]) {
    await L.gotoWV(page, h, L.seed7({ mended: v }));
    await L.dive(page, 'snorkel');
    const r = await page.evaluate(() => { for (let k = 0; k < 5; k++) window.__dive.step(1 / 30); const m = window.__ch3.parts.mend; return { mended: window.__ch3.ch3.s.mended, ring: m.state().ring, sand: m.pieces.filter((p) => p.where === 'sand').length }; });
    odd.push([v, r]);
  }
  console.log('I', JSON.stringify(odd));
  check('I: odd mended values clamp (9->5, -3->0, "x"->0, 2.6->3) and the ring/sand agree', odd[0][1].mended === 5 && odd[0][1].sand === 0 && odd[1][1].mended === 0 && odd[1][1].sand === 5 && odd[2][1].mended === 0 && odd[3][1].mended === 3 && odd[3][1].sand === 2 && odd.every(([, r]) => r.ring === r.mended), JSON.stringify(odd));
  await fresh(page, h, { mended: 3, talked: [...L.TALKED7, 'rope'] });
  const I2 = await page.evaluate(() => { const c = window.__ch3, m = c.parts.mend; window.__b.wait(1); return { st: m.state(), rope: m.meshes.ropeWhole.visible, frayed: m.meshes.ropeFrayed.visible, strand: m.meshes.strand.visible, sunny: c.parts.mend.pagesFor('sunny', (id, t) => t) }; });
  check('I: mended 3 + rope resumes: 3 set, rope tied (whole rope shown, no strand), Sunny back to her usual lines', I2.st.ring === 3 && I2.st.rope && I2.rope && !I2.frayed && !I2.strand && I2.sunny === null, JSON.stringify(I2));
  L.summary(h);
};
