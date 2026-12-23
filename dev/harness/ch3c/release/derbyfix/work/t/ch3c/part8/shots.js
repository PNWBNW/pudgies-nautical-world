// Screenshots of the derby (deviceScaleFactor 1): the line, the 3-2-1, the race camera with rings, crates, kelp, jellies,
// a wall, the tangle (HELP), helping, the arch home, Jinx's card, the ribbon on the bridle (a still close look), the satchel.
// node harness.js ch3c/part8/shots.js [--mobile]
const L = require('./lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  const m = MOB ? '-m' : '';
  await page.setViewportSize({ width: 844, height: 390 });   // (a phone held sideways, as the game is played; --mobile keeps the touch and the phone's pixel ratio)
  const shot = (n) => page.screenshot({ path: __dirname + `/shots/${n}${m}.png`, scale: 'css' });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await page.evaluate(L.rbInPage);
  await L.toLine(page);
  await page.evaluate(() => { const c = window.__ch3, R = c.parts.ride; R.yaw = R.yaw - 0.6; window.__rb.start({ still: true }); window.__rb.ticks(20); });
  await shot('s01-line-hattie');
  await page.evaluate(() => { window.__ch3.parts.derby.startNow(); window.__rb.ticks(50); });
  await shot('s02-countdown');
  await page.evaluate(() => { window.__rb.ticks(70); window.__rb.start({ seed: 3, help: true }); window.__rb.ticks(30 * 3); });
  await shot('s03-off-the-line');
  // run to just before chosen spots
  const until = async (s, lap = 1, name) => { await page.evaluate(([s, lap]) => { const D = window.__ch3.parts.derby; let k = 0; while (k < 30 * 200 && !(D.me.prog >= (lap - 1) * D.LEN + s)) { window.__rb.ticks(1); k++; } }, [s, lap]); await shot(name); };
  await until(18, 1, 's04-rings');
  await until(56, 1, 's05-crates');
  await until(98, 1, 's06-sandbar');
  await until(130, 1, 's07-north-kelp');
  await until(178, 1, 's08-jellies');
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.giveItem('wall'); D.useItem(); window.__rb.ticks(8); });
  await shot('s09-wall');
  await until(222, 2, 's10-tangle-ahead');
  await page.evaluate(() => { const D = window.__ch3.parts.derby, B = window.__b; let k = 0; while (k < 30 * 20 && window.__ch3.C.act.word !== 'HELP') { window.__rb.o.help = false; window.__rb.ticks(1); k++; } });
  await shot('s11-help-word');
  await page.evaluate(() => { const st = window.__dive.input.state; st.b.pressed = true; st.b.down = true; window.__rb.o.help = true; window.__rb.ticks(25); });
  await shot('s12-helping');
  await page.evaluate(() => { window.__rb.ticks(30 * 3); });
  await shot('s13-freed');
  await page.evaluate(() => { const D = window.__ch3.parts.derby; let k = 0; while (k < 30 * 120 && !D.me.done) { window.__rb.ticks(1); k++; } window.__rb.stop(); window.__rb.ticks(3); });
  await shot('s14-home-cheer');
  // read the ribbon card, wait for Jinx
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; B.press('b'); for (let k = 0; k < 30 * 120 && !(c.parts.story.open && document.getElementById('story-title').textContent === 'Jinx Tanner'); k++) B.tick(); });
  await shot('s15-jinx');
  await page.evaluate(() => { const c = window.__ch3, B = window.__b; for (let i = 0; i < 4; i++) { B.press('b'); for (let k = 0; k < 6; k++) B.tick(); } });
  // a still close look at the ribbon on the bridle (the game paused, the camera put by its left cheek)
  await page.evaluate(() => {
    const d = window.__dive, R = window.__ch3.parts.ride, hd = R.h.s.bones.head, V = d.P.pos.constructor;
    for (let i = 0; i < 10; i++) window.__b.tick();
    d.G.paused = true;
    const p = new V(); window.__ch3.parts.derby.ribbonMesh.getWorldPosition(p);
    const side = new V(Math.cos(R.yaw), 0, -Math.sin(R.yaw));   // (its left)
    d.camera.position.copy(p).addScaledVector(side, 1.6).add(new V(Math.sin(R.yaw) * 0.6, 0.5, Math.cos(R.yaw) * 0.6));
    d.camera.lookAt(p); d.camera.updateMatrixWorld();
  });
  await page.waitForTimeout(200);
  await shot('s16-ribbon-bridle');
  await page.evaluate(() => { window.__dive.G.paused = false; });
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(350);
  await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); if (t) t.click(); }); await page.waitForTimeout(300);
  await shot('s17-satchel');
  L.summary(h);
};
