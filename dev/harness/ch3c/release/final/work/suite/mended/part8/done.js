// (a mended copy: suite/README.md says why)  After the chapter (a save at step 'done', the derby won): it loads; no race, no riders taken, nobody at the line; the
// course still dressed; the ribbon on your stallion's bridle when it is out; TALK to Ma Hattie is her own card.
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part8/lib.js');
const MOB = process.argv.includes('--mobile');
const { check } = L;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  const s = L.seed8({ derbyWon: true, helpedAbe: true, tries: 2, done: true }, 1, 'done');
  s.relics = { ...(s.relics || {}), ribbon: true };
  await L.gotoWV(page, h, s);
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const o = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, cb = c.parts.cowboys; for (let i = 0; i < 10; i++) window.__b.tick(); return { state: D.stateName, step: c.ch3.s.step, driven: D.riders.filter((r) => cb.driven(r.id)).length, dressed: D.meshes.filter((m) => m.visible).length, ribbonParent: D.ribbonMesh.parent && D.ribbonMesh.parent.name }; });
  check('done: no race, no rider taken, the dressing out', o.state === 'off' && o.step === 'done' && o.driven === 0 && o.dressed >= 5, JSON.stringify(o));
  await L.toLine(page);
  const r = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby; for (let i = 0; i < 10; i++) window.__b.tick(); return { gate: D.ribbonGate.visible && !!D.ribbonGate.parent, vis: D.ribbonMesh.visible, parent: D.ribbonMesh.parent && D.ribbonMesh.parent.name, word: c.C.act.word, state: D.stateName }; });
  check('riding: the ribbon on the gate of corral #1, not on its head too, and no race to start', !r.vis && r.gate && r.state === 'off', JSON.stringify(r));
  const sv = await L.read(page);
  check('the save unchanged in the derby fields', sv.ch3.derbyWon === true && sv.ch3.helpedAbe === true && sv.ch3.tries === 2 && sv.relics.ribbon === true);
  L.summary(h);
};
