// verify3/still.js: talking never moves the camera or the penguin, for every one of the folk and the board, measured
// deterministically: in ONE page.evaluate (the game's own frame loop cannot run in between), settle, run a control
// stretch with no card, then press E through the real input path (a keydown on window -> input.js -> main.js
// story.act) and run the same stretch with the card up. The talk stretch may not move anything more than the control did.
const V = require('./v3lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seedStep('grapes', { talked: ['hello', 'hattie', 'dusty'] }));
  await V.dive(page, 'snorkel');
  const L = await page.evaluate(() => window.__dive.world.landmarks);
  const who = ['hattie', 'dusty', 'hollis', 'pip', 'tumble', 'sunny', 'rosa', 'abe'];
  const spots = [];
  for (const id of who) { const f = await V.folk(page, id); spots.push({ id, x: f.ax + (id === 'dusty' ? 2 : 0), y: id === 'dusty' ? f.ay : (id === 'rosa' ? f.ay : -0.4), z: f.az - (id === 'dusty' ? 0 : 2.5), rider: ['sunny', 'rosa', 'abe'].includes(id) }); }
  spots.push({ id: 'board', x: L.pier.board.x, y: -0.4, z: L.pier.board.z + 3, board: true });
  for (const sp of spots) {
    const r = await page.evaluate((sp) => {
      const d = window.__dive, P = d.P, c = window.__ch3, story = c.parts.story;
      story.hide();
      // riders: hold them where they are near the spot (their loop point nearest it), so the control stretch has them in reach
      if (sp.rider) { const f = c.parts.cowboys.folk[sp.id]; sp.x = f.pos.x + 2.5; sp.z = f.pos.z; sp.y = sp.id === 'rosa' ? f.pos.y : -0.4; f.rider.rest = 30; }
      const yaw = sp.board ? Math.PI : Math.atan2((sp.rider ? sp.x - 2.5 : sp.x) - sp.x, 1);
      for (let i = 0; i < 4; i++) { P.pos.set(sp.x, sp.y, sp.z); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; d.step(1 / 30); }
      for (let i = 0; i < 120; i++) d.step(1 / 30);   // settle (the camera's spring, the hover)
      const S = () => { d.camera.updateMatrixWorld(); return { p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch], cam: Array.from(d.camera.matrixWorld.elements), air: P.air, cd: P.bubbleCd }; };
      const diff = (a, b) => ({ p: Math.max(...a.p.map((v, i) => Math.abs(v - b.p[i]))), cam: Math.max(...a.cam.map((v, i) => Math.abs(v - b.cam[i]))) });
      const s0 = S(); const pre = []; let last = s0; for (let i = 0; i < 60; i++) { d.step(1 / 30); const q = S(); pre.push(diff(last, q).cam); last = q; } const s1 = S();
      const word = c.C.act.word, marks = [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => b.getAttribute('aria-label'));
      if (sp.board) { const b = [...document.querySelectorAll('#ch3-marks .ch3-mark')].find((m) => m.getAttribute('aria-label') === 'Read the rules board' && !m.classList.contains('hidden')); if (b) { b.focus(); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); b.click(); } }
      else { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); d.step(1 / 30); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e', bubbles: true })); }
      const pressD = diff(s1, S()).cam; const post = []; last = S();
      for (let i = sp.board ? 0 : 1; i < 60; i++) { d.step(1 / 30); const q = S(); post.push(diff(last, q).cam); last = q; }
      const s2 = S();
      return { word, marks, open: story.open, kind: story.kind, speaker: story.speaker, control: diff(s0, s1), talk: diff(s1, s2), preMax: Math.max(...pre), pressD, postMax: Math.max(...post), air: [s1.air, s2.air], cd: s2.cd };
    }, sp);
    V.check(`${sp.id}: in reach, ${sp.board ? 'its mark shows' : 'TALK'}; the card opens`, (sp.board ? r.marks.includes('Read the rules board') : r.word === 'TALK') && r.open && (sp.board ? r.kind === 'board' : r.speaker === sp.id), JSON.stringify({ word: r.word, marks: r.marks, open: r.open, kind: r.kind, speaker: r.speaker }));
    V.check(`${sp.id}: the card moved the penguin no more than the control stretch (control ${r.control.p.toExponential(1)}, talk ${r.talk.p.toExponential(1)})`, r.talk.p <= r.control.p + 1e-4, JSON.stringify(r));
    V.check(`${sp.id}: the camera: no jump at the press, no faster after it (per-frame: before ${r.preMax.toExponential(1)}, press ${r.pressD.toExponential(1)}, after ${r.postMax.toExponential(1)}; stretch control ${r.control.cam.toExponential(1)} talk ${r.talk.cam.toExponential(1)})`, r.pressD <= Math.max(r.preMax * 2, 1e-3) && r.postMax <= Math.max(r.preMax * 2, 1e-3), '');
    V.check(`${sp.id}: no ring, no air spent`, r.cd <= 0 && r.air[1] >= r.air[0] - 1e-6, JSON.stringify([r.cd, r.air]));
  }
  V.summary(h);
};
