// quick look: the taming tells and the first ride in the game's own camera (ONLY=tame|ride). Shots in fix1/shots/.
const L = require('../verify1/vlib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile'), sfx = (mobile ? '-m' : '') + (process.env.TAG || '');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const dir = __dirname + '/shots/'; require('fs').mkdirSync(dir, { recursive: true });
  const snap = async (n) => { await page.evaluate(() => { const d = window.__dive; const r0 = d.renderer.render.bind(d.renderer); window.__r0 = r0; r0(d.scene, d.camera); d.renderer.render = () => {}; }); await page.screenshot({ path: dir + n + sfx + '.png', scale: 'css' }); await page.evaluate(() => { window.__dive.renderer.render = window.__r0; }); };
  const ev = (f, a) => page.evaluate(f, a);
  const only = process.env.ONLY || '';
  if (!only || only === 'tame') {
    await L.gotoWV(page, h, L.seed6('catch', { trust: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
    await L.dive(page, 'snorkel'); await L.setup(page);
    await ev(() => { const c = window.__ch3, p = c.parts, d = window.__dive, P = d.P, w = p.stallion.wild[3], wd = c.C.L.weeds[0]; w.pos.set(wd.x + 5, Math.max(-3, wd.floor + 1.4), wd.z); w.yaw = 2.2; for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 2.5, w.pos.y + 0.6, w.pos.z); P.yaw = Math.PI / 2; P.vel.set(0, 0, 0); d.step(1 / 30); } P.pos.set(w.pos.x, w.pos.y + 1.2, w.pos.z); c.ch3.setStep('tame'); p.tame.start(w, {}); });
    const seen = new Set();
    for (let k = 0; k < 40 && seen.size < 4; k++) {
      const b = await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame; let n = 0; while (!(t.state === 'tell' && t.phaseT >= 0.45) && n++ < 400) { d.step(1 / 30); if (!t.busy) return null; } return t.buck; });
      if (!b) break;
      if (!seen.has(b)) { seen.add(b); await snap('tell-' + b); }
      const strike = await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame, st = d.input.state, poll0 = d.input.poll; const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }; const [x, y] = LEAN[t.buck]; d.input.poll = (dt) => { poll0(dt); st.lookX = x; st.lookY = y; }; let n = 0; while (!(t.state === 'strike' && t.phaseT > 0.3) && n++ < 60) d.step(1 / 30); window.__p0 = poll0; return t.buck; });
      if (k < 6) await snap('strike-' + strike);
      await ev(() => { const d = window.__dive, t = window.__ch3.parts.tame; let n = 0; while ((t.state === 'strike') && n++ < 60) d.step(1 / 30); d.input.poll = window.__p0; });
    }
  }
  if (!only || only === 'ride') {
    await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
    await L.dive(page, 'snorkel'); await L.setup(page);
    const drive = (secs, o = {}) => ev(([secs, o]) => { const d = window.__dive, st = d.input.state, poll0 = d.input.poll; d.input.poll = (dt) => { poll0(dt); st.moveY = o.my ?? 1; st.lookY = o.ly || 0; st.lookX = o.lx || 0; st.moveX = 0; st.lookIdle = (o.ly || o.lx) ? 0 : 2; st.lookDX = 0; st.lookDY = 0; }; for (let i = 0; i < secs * 30; i++) { if (o.gallop && i === o.gallop) st.a.pressed = true; d.step(1 / 30); } d.input.poll = poll0; }, [secs, o]);
    for (const [n, e] of [['fresh', 1], ['tired', 0.2]]) {
      await ev((e) => { const c = window.__ch3, R = c.parts.ride; if (R.riding) R.dismount(); R.place('near'); R.h.pos.set(-150, -0.85, -150); R.h.yaw = 0.5; R.energy = e; R.mount(null, { seated: true }); }, e);
      await drive(0.6); await snap('ride-' + n + '-start');
      await drive(2.5); await snap('ride-' + n + '-cruise');
      if (n === 'fresh') { await drive(0.5, { gallop: 1 }); await snap('ride-gallop'); await drive(1.0, { lx: 0.8 }); await snap('ride-turn'); await drive(1.6, { ly: -1 }); await drive(0.8, { ly: 0 }); await snap('ride-under'); }
    }
  }
  L.summary(h);
};
