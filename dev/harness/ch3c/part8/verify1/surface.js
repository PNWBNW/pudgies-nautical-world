// Joshua's note (doc Decided #10): penguins in the water swim or tread at the surface; nobody stands on the sea floor.
// Sampled: at the line (wait), the 3-2-1, the race (every 2 s), after the race (home, Jinx over), and after the riders are
// let go (you ride 80 m away): every rider penguin's y vs the surface and vs the floor under them, Ma Hattie's too; the
// player full size and seated on their own stallion; no rider seated on another penguin. Screenshots at each stage.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await page.evaluate(() => {
    window.__samp = (label) => {
      const c = window.__ch3, d = window.__dive, cb = c.parts.cowboys, D = c.parts.derby, R = c.parts.ride, w = d.world;
      const out = { label, folk: {}, me: null };
      for (const id of ['hattie', 'jinx', 'sunny', 'barnaby', 'rosa', 'abe']) {
        const f = cb.folk[id]; if (!f) continue;
        const p = f.mesh.position, fy = window.__floorY ? window.__floorY(p.x, p.z) : null, surf = w.surfaceAt ? w.surfaceAt(p) : 0;
        out.folk[id] = { y: +p.y.toFixed(2), floor: fy === null ? null : +fy.toFixed(2), surf: surf === null ? null : +(+surf).toFixed(2), vis: f.mesh.visible, pose: f.pose || f.poseName || null, driven: !!f.driven };
      }
      const pr = d.penguin.root; const s = new d.P.pos.constructor(); pr.getWorldScale(s);
      out.me = { y: +d.P.pos.y.toFixed(2), scale: [+s.x.toFixed(3), +s.y.toFixed(3), +s.z.toFixed(3)], riding: R.riding, seatD: R.h ? +Math.hypot(d.P.pos.x - R.h.pos.x, d.P.pos.z - R.h.pos.z).toFixed(2) : null };
      return out;
    };
  });
  const floorY = await page.evaluate(async () => { const m = await import('/js/world.js'); window.__floorY = m.floorY; return typeof m.floorY; });
  const samples = [];
  const take = async (label, shot) => { const s = await page.evaluate((l) => window.__samp(l), label); samples.push(s); if (shot) await page.screenshot({ path: __dirname + `/shots/surf-${label}${V.MOB ? '-m' : ''}.png`, scale: 'css' }); return s; };
  // at the line, before: look from the player's own camera (riding)
  await V.toLine(page, 1);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__b.tick(); });
  await take('line', true);
  // a look at the grid from the surface level, on foot near Ma Hattie
  await V.pressB(page);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__b.tick(); });
  await take('count', true);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => window.__vb.start({ seed: 5, rings: 0.5 }));
  let T = 0, k = 0, helped = false;
  while (T < 300) {
    const s = await page.evaluate(() => { window.__vb.ticks(60); const D = window.__ch3.parts.derby; return { done: D.me.done, word: window.__ch3.C.act.word }; });
    T += 2; k++;
    if (s.word === 'HELP' && !helped) { helped = true; await page.evaluate(() => window.__vb.ticks(10)); await take('tangle', true); await V.pressB(page); await page.evaluate(() => window.__vb.ticks(20)); await take('helping', true); }
    else await take('race' + k, k % 15 === 3);
    if (s.done) break;
  }
  await take('home', true);
  // the cards: read on; once Jinx comes, look
  let jt = 0; for (let i = 0; i < 400; i++) {
    const r = await page.evaluate(() => { const c = window.__ch3; for (let i = 0; i < 15; i++) window.__b.tick(); return { open: c.parts.story.open, title: document.getElementById('story-title').textContent, step: c.ch3.s.step }; });
    if (r.open && r.title === 'Jinx Tanner' && !jt++) { await take('jinx', true); }
    if (r.open) await V.pressB(page);
    if (r.step === 'done' && !r.open) break;
  }
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__b.tick(); });
  const dn = await take('done-by-arch', true);
  check('step done before riding away', await page.evaluate(() => window.__ch3.ch3.s.step) === 'done');
  // ride well away: the riders are let go
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride, D = c.parts.derby, d = window.__dive; const ls = D.lineSpot; R.warp ? R.warp(ls.x + 85, ls.z, 0) : null; for (let i = 0; i < 30; i++) window.__b.tick(); });
  const dbg = await page.evaluate(() => { for (let i = 0; i < 400; i++) window.__b.tick(); const c = window.__ch3, D = c.parts.derby, P = window.__dive.P, ls = D.lineSpot; return { st: D.stateName, step: c.ch3.s.step, d: Math.hypot(P.pos.x - ls.x, P.pos.z - ls.z), p: [P.pos.x, P.pos.z], ls }; });
  console.log('released dbg', JSON.stringify(dbg));
  const rel = await take('released', false);
  const drv = await page.evaluate(() => ['jinx', 'sunny', 'barnaby', 'rosa', 'abe'].map((id) => window.__ch3.parts.cowboys.driven(id)));
  check('after you ride 80 m+ away, the riders are let go', drv.every((x) => !x), JSON.stringify(drv));
  // sample folk (now on their own loops) a while
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__b.tick(); }); await take('free' + i, false); }
  // verdicts
  let worst = null, standing = [], deep = [];
  for (const s of samples) for (const [id, f] of Object.entries(s.folk)) {
    if (!f.vis && !f.driven) continue;
    const above = f.floor === null ? 99 : f.y - f.floor;
    if (above < 0.6) standing.push(`${s.label}:${id} y${f.y} floor${f.floor}`);
    if (f.y < -1.6) deep.push(`${s.label}:${id} y${f.y}`);
    if (!worst || f.y < worst.y) worst = { ...f, id, label: s.label };
  }
  console.log('floorY fn', floorY, 'worst', JSON.stringify(worst));
  console.log('sample line', JSON.stringify(samples[0]));
  console.log('sample released', JSON.stringify(rel));
  check('no rider or Ma Hattie on (or near) the sea floor at any sample', standing.length === 0, standing.slice(0, 8).join(' | '));
  check('every rider and Ma Hattie at the surface (y >= -1.6) at every sample', deep.length === 0, deep.slice(0, 8).join(' | '));
  const me = samples.filter((s) => s.me.riding);
  check('you: full size (root scale as at the start) and on your own stallion all race', me.every((s) => Math.abs(s.me.scale[1] - samples[0].me.scale[1]) < 1e-3 && s.me.seatD < 1.2), JSON.stringify(samples.map((s) => s.me.seatD)));
  V.summary(h);
};
