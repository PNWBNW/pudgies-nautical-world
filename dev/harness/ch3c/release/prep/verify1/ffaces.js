// a stallion's face as it tires, close, three-quarter
const { L, snap } = require('./flib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 420, height: 380 }); await L.gotoWV(page, h, L.seedStep('grapes')); await L.dive(page);
  await page.addStyleTag({ content: 'body > *:not(canvas):not(#game), #hud, #quest, #act { visibility: hidden !important } canvas { visibility: visible !important }' });
  await page.evaluate((a) => { window.__A = a; }, +(process.env.A || 0.55)); await page.evaluate(async () => { const m = await import('./js/stallion.js'), d = window.__dive, P = d.P, A0 = window.__A; for (let i = 0; i < 30; i++) d.step(1 / 30);
    const s = window.__s = m.createStallion({ seed: 1 }); s.setColor('yours'); d.scene.add(s.group); window.__at = P.pos.clone().add(new P.pos.constructor(0, 0.4, 7)); s.group.position.copy(window.__at); s.group.rotation.y = 0; s.group.scale.setScalar(1.6);
    d.G.paused = true; window.__cam = () => { s.group.updateMatrixWorld(true); const h = s.bones.head.getWorldPosition(new P.pos.constructor()), c = d.camera, a = A0; c.position.set(h.x + Math.sin(a) * 2.6, h.y + 0.15, h.z + Math.cos(a) * 2.6); c.lookAt(h.x, h.y - 0.05, h.z + 0.2); c.updateMatrixWorld(); }; });
  for (const t of (process.env.FT || '0,0.15,0.25,0.32,0.4,0.55,0.75,1').split(',').map(Number)) {
    await page.evaluate((t) => { const s = window.__s; for (let i = 0; i < 90; i++) s.update(1 / 30, { tired: t, speed: 0, time: i / 30 }); window.__cam(); }, t);
    await page.waitForTimeout(500); await snap(page, 'face' + (process.env.A ? 'front' : '') + '-' + t);
  }
};
