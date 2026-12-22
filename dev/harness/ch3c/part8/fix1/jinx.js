// Where is Jinx when the card opens? (He "rides over" beside you: is he on screen and near?)
const V = require('../verify1/vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await V.talkHattie(page, 1);
  const r = await V.raceIt(page, { seed: 2, rings: 0.5 }, process.env.HELP !== '0', 1);
  check('won', r.place === 1);
  let info = null;
  for (let i = 0; i < 400 && !info; i++) {
    const s = await page.evaluate(() => { const c = window.__ch3; for (let k = 0; k < 10; k++) window.__b.tick(); const open = c.parts.story.open, title = document.getElementById('story-title').textContent;
      if (open && title === 'Jinx Tanner') { const d = window.__dive, f = c.parts.cowboys.folk.jinx, cam = d.camera || window.__dive.cam; const P = d.P; const p = f.mesh.position.clone(); let ndc = null; try { const cm = d.camera; p.project(cm); ndc = [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)]; } catch (e) { ndc = String(e); } const jr = c.parts.derby.riders.find((x) => x.id === 'jinx'); return { jinx: true, vis: f.mesh.visible, shown: f.shown, dist: +Math.hypot(f.mesh.position.x - P.pos.x, f.mesh.position.z - P.pos.z).toFixed(2), ndc, hv: jr.h.visible, mode: jr.mode }; }
      if (open) return { open: true, title }; return { open: false }; });
    if (s.jinx) info = s; else if (s.open) await V.pressB(page);
  }
  console.log('jinx at card', JSON.stringify(info));
  await page.screenshot({ path: __dirname + '/shots/jinx-card.png', scale: 'css' });
  // shut the card with x, look again
  check('Jinx beside you (< 5 m) and drawn when his card opens', info && info.vis && info.dist < 5, JSON.stringify(info));
  check('Jinx on screen when his card opens', info && Array.isArray(info.ndc) && Math.abs(info.ndc[0]) < 1 && Math.abs(info.ndc[1]) < 1 && info.ndc[2] < 1, JSON.stringify(info && info.ndc));
  V.summary(h);
};
