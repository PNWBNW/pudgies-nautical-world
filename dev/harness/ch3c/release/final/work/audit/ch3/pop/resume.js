// verify1/resume.js: saves mid-way and resumes; odd saves; bytes of chapters 1 and 2 kept.
const L = require('./lib.js');
const vis = (page) => page.evaluate(() => {
  const m = window.__ch3.parts.mend, M = m.meshes, e = new window.__dive.P.pos.constructor(), mat = new (window.__dive.camera.matrix.constructor)();
  const shown = (mesh, i) => { mesh.getMatrixAt(i, mat); e.setFromMatrixScale(mat); return e.x > 0.01; };
  const st = m.state();
  return { ring: st.ring, set: [0, 1, 2, 3, 4].filter((i) => shown(M.set, i)).length, loose: [0, 1, 2, 3, 4].filter((i) => shown(M.loose, i)).length, sand: m.pieces.filter((p) => p.where === 'sand').length, glow: M.glow.visible, glowN: [0, 1, 2, 3, 4].filter((i) => shown(M.glow, i)).length, rope: M.ropeWhole.visible, frayed: M.ropeFrayed.visible, strand: M.strand.visible, on: st.on, mended: st.mended, filled: st.filled, held: st.held, holdStrand: st.holdStrand, step: window.__ch3.ch3.s.step, open: window.__ch3.parts.story.open, title: document.getElementById('story-title').textContent };
});
const toCorral = (page) => page.evaluate(() => { const c = window.__ch3, P = window.__dive.P, B = window.__b, cr = c.C.L.corrals.find((k) => k.id === 3); for (let k = 0; k < 20; k++) { P.pos.set(cr.x - 12, -0.6, cr.z); P.vel.set(0, 0, 0); B.tick(); } });
async function load(page, h, save) { await L.gotoWV(page, h, save); await L.dive(page, 'snorkel'); await L.setup(page); await toCorral(page); }
module.exports = async (page, h) => {
  const { check } = L;
  await page.setViewportSize({ width: 844, height: 390 });
  // A: fresh mend, pick a piece and the strand, then a reload: both back where they lay, nothing lost, mended unchanged
  const s0 = L.seed7();
  await load(page, h, s0);
  let v = await vis(page);
  check('A fresh mending day: 0 set, 5 on the sand, 5 glows, rope frayed, strand on the clump', v.on && v.set === 0 && v.loose === 5 && v.glowN === 5 && v.frayed && !v.rope && v.strand, JSON.stringify(v));
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(0); m.plantNow(); window.__ch3.parts.story.hide(); m.pickNow(1); m.strandNow(); for (let i = 0; i < 5; i++) window.__b.tick(); });
  v = await vis(page);
  check('A carrying a piece and the strand, one set', v.held === 1 && v.holdStrand && v.mended === 1, JSON.stringify(v));
  const sA = await L.read(page);
  check('A saved: mended 1, no rope', sA.ch3.mended === 1 && !sA.ch3.talked.includes('rope'));
  await load(page, h, sA);
  v = await vis(page);
  check('A reload: 1 set, 4 on the sand (the carried one back), strand back on the clump', v.on && v.mended === 1 && v.set === 1 && v.sand === 4 && v.held === -1 && !v.holdStrand && v.strand && v.frayed, JSON.stringify(v));
  // B: rope tied and 3 set, reload: rope stays tied, strand gone, 2 to go, then finish
  const sB = L.seed7({ mended: 3, talked: [...L.TALKED7, 'rope'] });
  await load(page, h, sB);
  v = await vis(page);
  check('B rope tied + 3: rope whole, no strand, 3 set, 2 on the sand, 2 glows', v.on && v.rope && !v.frayed && !v.strand && v.set === 3 && v.ring === 3 && v.sand === 2 && v.glowN === 2, JSON.stringify(v));
  const goal = await page.evaluate(() => window.__ch3.parts.story.goalHtml());
  check("B '?' shows the tally and only the pieces left to do (no rope line)", /ch3-tally/.test(goal) && !/kelp by Saddle Key/.test(goal), goal.replace(/<svg[\s\S]*?<\/svg>/g, '[svg]'));
  await page.evaluate(() => { const m = window.__ch3.parts.mend; m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide(); m.pickNow(); m.plantNow(); for (let i = 0; i < 90; i++) window.__b.tick(); });
  v = await vis(page);
  check('B finishing the pieces brings supper (rope already tied)', v.open && v.title === 'Supper on the pier' && v.step === 'derby', JSON.stringify(v));
  // C: 5 set and roped but supper not shown (a reload inside the 1.6 s): supper comes on the next dive
  const sC = L.seed7({ mended: 5, talked: [...L.TALKED7, 'rope'] });
  await load(page, h, sC);
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__b.tick(); });
  v = await vis(page);
  check('C reload between the last job and supper: the supper card comes, step derby', v.open && v.title === 'Supper on the pier' && v.step === 'derby', JSON.stringify(v));
  // D: odd saves
  for (const [tag, mended] of [['9', 9], ['-2', -2], ['"abc"', 'abc'], ['null', null], ['2.6', 2.6]]) {
    const s = L.seed7({ mended });
    await load(page, h, s);
    v = await vis(page);
    const exp = tag === '9' ? 5 : tag === '2.6' ? 3 : 0;
    check(`D mended ${tag} loads as ${exp}`, v.mended === exp && v.set === exp && v.ring === exp && v.sand === 5 - exp, JSON.stringify(v));
  }
  // E: a ch3 from before part 7 (no mended key) at 'mend'
  const sE = L.seed7(); delete sE.ch3.mended;
  await load(page, h, sE);
  v = await vis(page);
  check('E a ch3 with no mended key at mend: starts at 0', v.on && v.mended === 0 && v.sand === 5, JSON.stringify(v));
  // F: step derby (corral whole) and step care (corral whole, nothing loose), and done
  for (const step of ['care', 'derby', 'done', 'grapes']) {
    await load(page, h, L.seed7({ mended: step === 'derby' || step === 'done' ? 5 : 0 }, step));
    v = await vis(page);
    check(`F step ${step}: the corral whole, nothing loose, no glow, rope tied`, !v.on && v.ring === 5 && v.set === 0 && v.loose === 0 && !v.glow && v.rope && !v.frayed && !v.strand, JSON.stringify(v));
  }
  // G: bytes: a mending day dive keeps the chapter 1/2 parts of the save byte-identical
  const sG = L.seed7();
  await L.gotoWV(page, h, sG);
  const raw0 = JSON.parse(await L.raw(page));
  await L.dive(page, 'snorkel'); await L.setup(page); await toCorral(page);
  await page.evaluate(() => { const m = window.__ch3.parts.mend; for (let i = 0; i < 5; i++) { m.pickNow(); m.plantNow(); window.__ch3.parts.story.hide(); } m.strandNow(); m.giveNow(); for (let i = 0; i < 90; i++) window.__b.tick(); window.__dive.save?.(); });
  const raw1 = JSON.parse(await L.raw(page));
  const keys = ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed', 'look', 'ch3paid'];
  const diff = keys.filter((k) => JSON.stringify(raw0[k]) !== JSON.stringify(raw1[k]));
  check('G ch2, relics, story, shellIds, rimeShellIds, completed, look, ch3paid unchanged', diff.length === 0, diff.map((k) => k + ': ' + JSON.stringify(raw0[k]) + ' -> ' + JSON.stringify(raw1[k])).join(' | '));
  const extra = Object.keys(raw1.ch3).filter((k) => !['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'].includes(k));
  check('G no new ch3 keys', extra.length === 0, extra.join());
  check('G talked ids valid', raw1.ch3.talked.every((t) => /^[a-z][a-z0-9_-]{0,23}$/.test(t)), raw1.ch3.talked.join());
  L.summary(h);
};
