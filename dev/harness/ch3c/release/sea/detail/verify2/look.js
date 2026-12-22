// Pictures at my own story spots (the diver standing where the story stops them), before and after, both sizes; and a tour
// by free camera of the worst cases from float.js / rest2.js. PART=spots|tour
const L = require('../lib.js'), fs = require('fs'); const TAG = process.env.ON || 'after', mob = process.argv.includes('--mobile');
const S = { arrive: [-100, -1.4, -134, -90, -3.6, -116], hattie: [-33, 0, -60, -36, 1, -50], 'pier-west': [-60, 0, -58, -48, 1, -50], 'barn-front': [-60, -4, -51.5, -50, -4.4, -50], 'barn-back': [-44, -4.2, -50, -54, -4.4, -50], corral1: [-44, -2.4, -78, -38, -4.6, -92], corral2: [4, -2, 17, 8, -3.6, 30], corral3: [34, -2.4, -79, 42, -4.6, -92], hollis: [-3, 0, 25, 0, 1, 38], weedA: [-103, -1.8, 90, -116, -3.2, 82], flatB: [-107, -1.3, 10, -119, -3, 18], pool2: [36, -1.1, -110, 42, -2.2, -124] };
module.exports = async (page, h) => {
  await page.setViewportSize(mob ? { width: 844, height: 390 } : { width: 1000, height: 520 }); await L.gotoWV(page, h, L.seed7({}, 'grapes')); await L.dive(page); await L.setup(page);
  if (process.env.PART !== 'tour') for (const [n, s] of Object.entries(S)) { await L.stand(page, s, 80); await page.waitForTimeout(150); await page.screenshot({ path: `${__dirname}/shots/${n}-${TAG}${mob ? '-m' : ''}.png` }); }
  else {
    await page.addStyleTag({ content: '#hud,.toast,#toasts{opacity:0 !important}' });
    for (const [n, c, t] of JSON.parse(fs.readFileSync(__dirname + '/tour.json'))) {
      await page.evaluate(([c, t]) => { const d = window.__dive, P = d.P, up = c[1] > 0, l = window.__ch3.parts.life; d.input.state.enabled = false; d.G.paused = false; const k = Math.hypot(c[0] - t[0], c[2] - t[2]) || 1, bx = c[0] + (c[0] - t[0]) / k * 6, bz = c[2] + (c[2] - t[2]) / k * 6; for (let i = 0; i < 45; i++) { P.pos.set(bx, up ? -0.3 : Math.min(-0.9, c[1]), bz); if (up) P.dived = true; P.vel.set(0, 0, 0); P.yaw = Math.atan2(t[0] - bx, t[2] - bz); P.pitch = 0; P.air = 30; d.step(1 / 30); } d.G.paused = true; d.penguin.root.visible = false; const cam = d.camera; cam.position.set(...c); cam.lookAt(...t); cam.updateMatrixWorld(); if (l) for (let i = 0; i < 30; i++) l.update(1 / 30, P, 0, cam); }, [c, t]);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); await page.screenshot({ path: `${__dirname}/shots/t-${n}.png` });
    }
  }
  L.summary(h);
};
