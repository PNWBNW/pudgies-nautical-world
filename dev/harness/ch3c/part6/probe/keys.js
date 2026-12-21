const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Maple', 'sunset', 1)));
  await L.dive(page, 'snorkel');
  await page.evaluate(() => { const c = window.__ch3, Rd = c.parts.ride, d = window.__dive; Rd.place('near'); Rd.h.pos.set(-160, -1.48, -140); Rd.h.yaw = 0; Rd.mount(null, { seated: true }); d.P.pos.set(-160, -0.4, -140); });
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(400); console.log(JSON.stringify(await page.evaluate(() => { const c = window.__ch3, Rd = c.parts.ride, st = window.__dive.input.state; return { my: st.moveY, en: st.enabled, mode: Rd.mode, sp: +Rd.speed.toFixed(2), yaw: +Rd.yaw.toFixed(2), open: c.parts.story.open, play: c.C.hooks.playing?.(), G: window.__dive.G.mode, hx: +Rd.h.pos.x.toFixed(1), hz: +Rd.h.pos.z.toFixed(1) }; }))); }
};
