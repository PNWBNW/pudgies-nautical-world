// tight fits: a talk card while riding against the Hop off pill; the naming card on the smallest phone
const { L, snap } = require('./flib.js');
const over = (page) => page.evaluate(() => { const v = (e) => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && e.getBoundingClientRect(); const s = v(document.getElementById('story')); return { story: s && [s.left, s.top, s.right, s.bottom].map(Math.round), pills: [...document.querySelectorAll('#hud button, .pill, [id^=ch3-]')].filter((b) => !b.closest('#story')).map((b) => [b.id || b.className, v(b)]).filter((q) => q[1] && q[1].width > 2 && s && q[1].left < s.right && q[1].right > s.left && q[1].top < s.bottom && q[1].bottom > s.top).map((q) => q[0]) }; });
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8({ })); await L.dive(page, 'snorkel'); await L.setup(page); await L.toLine(page);
  await page.evaluate(() => { window.__ch3.parts.story.talkTo('hollis'); });
  for (const [w, hh] of [[844, 390], [667, 375], [568, 320], [390, 844]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(700); await snap(page, `ridetalk-${w}x${hh}`); console.log(w, JSON.stringify(await over(page))); }
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seedStep('catch', { talked: ['hello', 'tip-tame'] })); await L.dive(page);
  await page.evaluate(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[0], wd = c.C.L.weeds[1]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z);
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - Math.sin(P.yaw) * 2.5, w.pos.y + 0.6, w.pos.z - Math.cos(P.yaw) * 2.5); P.vel.set(0, 0, 0); P.air = 30; d.step(1 / 30); }
    P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.patch({ trust: 0.98 }); c.ch3.setStep('tame'); p.tame.start(w, {}); p.tame.TUNE.EDGE = 2; const V = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }, st = d.input.state, p0 = d.input.poll; let v = [0, 0]; d.input.poll = (t) => { p0(t); st.moveX = v[0]; st.moveY = v[1]; }; for (let i = 0; i < 3000 && p.tame.state !== 'naming'; i++) { const T = p.tame; v = (T.state === 'tell' && T.phaseT > 0.25) || T.state === 'strike' ? V[T.buck] || [0, 0] : [0, 0]; d.step(1 / 30); } v = [0, 0]; });
  console.log(await page.evaluate(() => window.__ch3.parts.tame.state));
  for (const [w, hh] of [[844, 390], [568, 320], [390, 844]]) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(700); await snap(page, `naming-${w}x${hh}`); console.log(w, JSON.stringify(await over(page))); }
};
