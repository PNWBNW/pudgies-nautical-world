// verify1/failproof.js: careless play can't fail mending day. Copy of every person during mending day.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  // 1. every person's words during mending day, and the goal
  const lines = await page.evaluate(() => {
    const c = window.__ch3, p = c.parts, out = {};
    for (let i = 0; i < 10; i++) window.__b.tick();
    for (const id of Object.keys(p.cowboys.folk)) { const pg = p.story.pagesFor(id); out[id] = pg ? pg.map((x) => x.title + ': ' + x.html.replace(/<[^>]+>/g, '')) : null; }
    out.goal = p.story.goalHtml().replace(/<svg[\s\S]*?<\/svg>/g, '[svg]').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    return out;
  });
  for (const [k, v] of Object.entries(lines)) console.log('LINES', k, JSON.stringify(v));
  const all = JSON.stringify(lines);
  check('no copy says fail / wrong / lost / hurry / timer', !/\b(fail|wrong|lost|hurry|timer|too slow)\b/i.test(all));
  // 2. careless: hold a piece, swim all the way to the kelp and take the strand too, swim back, hand over and plant
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, m = p.mend, V = B.V, C = c.C;
    const cr = C.L.corrals.find((k) => k.id === 3);
    const o = {};
    for (let k = 0; k < 20; k++) { P.pos.set(cr.x - 12, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); }
    B.t = 0; B.warn = false; B.floats = 0; B.minAir = 1e9;
    const q = m.pieces[2];
    B.swim(new V(q.x, -0.55, q.z), 1, 1.5, 30, 0.35); B.swim(q.at, 0.8, 0.6, 12, 0.45); B.wait(0.1);
    o.held1 = m.state().held;
    // press BUBBLE far from any spot with the piece: nothing lost
    B.swim(new V(cr.x - 20, -0.5, cr.z), 1, 1.5, 30, 0.35);
    o.wordFar = C.act.word; B.press('b'); B.wait(0.3); o.heldAfterB = m.state().held;
    const s = m.strandAt;
    B.swim(new V(s.x - 2, -0.55, s.z - 2), 1, 1.5, 120, 0.35); B.swim(new V(s.x, s.y + 1.2, s.z), 0.8, 0.8, 12, 0.45); B.wait(0.2);
    o.both = m.state(); B.swim(new V(P.pos.x, -0.4, P.pos.z), 1, 0.4, 6, 0.5);
    // talk to Ma Hattie at the corral while carrying both, read through
    const ha = p.cowboys.where('hattie');
    B.swim(new V(ha.x - 2, -0.55, ha.z - 2), 1, 2, 120, 0.35);
    o.wordHattie = C.act.word;
    p.story.talkTo('hattie'); o.hattieOpen = p.story.open; let k = 0; while (p.story.open && k < 8) { B.press('b'); B.wait(0.3); k++; }
    o.afterTalk = m.state();
    // to Sunny
    const sn = p.cowboys.where('sunny');
    B.swim(new V(sn.x, -0.55, sn.z), 1, 2.5, 60, 0.35); B.wait(0.3);
    o.roped = m.state().rope;
    // plant at gap 3 (any piece fits any spot)
    const g = m.gaps[3];
    B.swim(new V(g.x, -0.55, g.z), 1, 1.2, 30, 0.35); B.swim(new V(g.x, g.y + 2.4, g.z), 0.8, 0.9, 12, 0.45); B.wait(0.2);
    o.word = C.act.word; B.press('b'); B.wait(0.3);
    o.after = m.state(); o.t = +B.t.toFixed(1); o.warn = B.warn; o.minAir = +B.minAir.toFixed(1);
    // 3. lingering 60 s at the corral: Abe drops twice; Jinx works hard after 2 or the rope; nothing breaks
    for (let k2 = 0; k2 < 20; k2++) { P.pos.set(cr.x - 9, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); }
    B.wait(60);
    o.abe = m.state().abe; o.log = m.log.filter((e) => e.ev === 'abe-drop').length; o.jinx = p.cowboys.folk.jinx.idle;
    o.end = m.state();
    // 4. sink and stay at the bottom by the corral on the snorkel for 60 s: what happens (air) and is anything lost
    B.swim(new V(cr.x, -4.6, cr.z - 3), 1, 0.6, 15, 0.45); const m0 = m.state();
    B.wait(60);
    o.sink = { floatUp: B.floats > 0, minAir: +B.minAir.toFixed(1), stateBefore: m0.mended, stateAfter: m.state().mended, step: c.ch3.s.step, sandBefore: m.pieces.filter((x) => x.where === 'sand').length };
    return o;
  });
  console.log(JSON.stringify(r));
  check('a piece is never lost: BUBBLE far from a spot fires the ring, still held', r.held1 === 2 && r.wordFar !== 'PLANT' && r.heldAfterB === 2, JSON.stringify([r.held1, r.wordFar, r.heldAfterB]));
  check('carry a piece and the strand at once', r.both.held === 2 && r.both.holdStrand);
  check('talking to Ma Hattie while carrying keeps both', r.hattieOpen && r.afterTalk.held === 2 && r.afterTalk.holdStrand, JSON.stringify(r.afterTalk));
  check('Sunny took the strand even with a piece in hand', r.roped);
  check('any piece fits any spot: planted at gap 3', r.word === 'PLANT' && r.after.filled[3] && r.after.mended === 1, JSON.stringify(r.after));
  check('Little Abe drops his piece twice while you are there', r.abe === 2 && r.log === 2, JSON.stringify([r.abe, r.log]));
  check('Jinx works hard once the rope is tied', r.jinx === 'hard', r.jinx);
  check('sitting deep on the snorkel loses nothing (step stays mend, count unchanged)', r.sink.step === 'mend' && r.sink.stateAfter === r.sink.stateBefore, JSON.stringify(r.sink));
  // 5. nothing went to a fail card or 'fail' toast
  const toasts = await page.evaluate(() => [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent));
  console.log('toasts', JSON.stringify(toasts));
  check('no unkind toast', !toasts.some((t) => /fail|lost|wrong/i.test(t)));
  await page.screenshot({ path: __dirname + '/shots/fp-end' + (mobile ? '-m' : '') + '.png' });
  L.summary(h);
};
