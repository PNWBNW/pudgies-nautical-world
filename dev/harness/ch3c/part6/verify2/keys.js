// verify2 (desktop): the doc's keys, as real key events (the frame loop frozen; we step the game between keys).
// Taming: A/D/W/S on two rides, the arrow keys on another; each lean judged in time. Naming: keys 1/2/3.
// Riding: W go, A/D steer, the left/right arrows steer, the down arrow dives (air ticks), Space gallops, Q off and on.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  await L.ev(page, () => { window.requestAnimationFrame = () => 0; });
  await page.waitForTimeout(300);
  const tick = (n) => L.ev(page, (n) => { for (let i = 0; i < n; i++) window.__b.tick(); }, n);
  const KEYSETS = { wasd: { left: 'KeyD', right: 'KeyA', breach: 'KeyW', dive: 'KeyS' }, arrows: { left: 'ArrowRight', right: 'ArrowLeft', breach: 'ArrowUp', dive: 'ArrowDown' } };
  const res = {};
  for (const ks of ['wasd', 'arrows']) {
    await L.ev(page, (ks) => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C; if (p.tame.busy) p.tame.slideOff(); c.ch3.patch({ trust: 0 }); const w = p.stallion.wild[ks === 'wasd' ? 0 : 4], wd = C.L.weeds[ks === 'wasd' ? 1 : 0]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 20; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); B.tick(); } c.ch3.setStep('tame'); p.tame.start(w, {}); }, ks);
    let n = 0, good = 0; const seq = [];
    for (let k = 0; k < 40; k++) {
      const s = await L.ev(page, () => { const B = window.__b, t = window.__ch3.parts.tame; let q = 0; while (t.busy && !(t.state === 'tell' && t.phaseT >= 0.35) && t.state !== 'tamed' && t.state !== 'naming' && q++ < 400) B.tick(); return { st: t.state, buck: t.buck, busy: t.busy }; });
      if (!s.busy || s.st === 'tamed' || s.st === 'naming') break;
      const key = KEYSETS[ks][s.buck];
      await page.keyboard.down(key); await tick(12); await page.keyboard.up(key); await tick(2);
      const j = await L.ev(page, () => [...window.__ch3.parts.tame.log].reverse().find((x) => x.ev === 'judge'));
      n++; if (j && j.good) good++; seq.push((j && j.good ? 'G' : 'x') + s.buck[0] + ':' + key);
      if (n >= 8) break;
    }
    res[ks] = { n, good, seq: seq.join(' ') };
    console.log(ks, JSON.stringify(res[ks]));
    L.check(`taming on ${ks}: every lean in time judged good`, n >= 6 && good === n, JSON.stringify(res[ks]));
  }
  // name with the 2 key
  await L.ev(page, () => { const B = window.__b, t = window.__ch3.parts.tame; t.tameNow(); for (let i = 0; i < 60; i++) B.tick(); });
  const names = await L.ev(page, () => [...document.querySelectorAll('#ch3-name-pick button')].map((b) => b.textContent));
  await page.keyboard.press('Digit2'); await tick(3);
  const nm = await L.ev(page, () => ({ n: window.__ch3.ch3.ranch.stallion?.name, riding: window.__ch3.parts.ride.riding }));
  L.check('key 2 picks the second name; riding', nm.n === names[1] && nm.riding, JSON.stringify([names, nm]));
  // riding keys
  const R = (f) => L.ev(page, f);
  await R(() => { const c = window.__ch3; if (c.parts.story.open) c.parts.story.hide(); const Rd = c.parts.ride; Rd.h.pos.set(-160, -0.4, -140); Rd.h.yaw = 0; for (let i = 0; i < 5; i++) window.__b.tick(); });
  await page.keyboard.down('KeyW'); await tick(75);
  const go = await R(() => ({ sp: window.__ch3.parts.ride.speed, yaw: window.__ch3.parts.ride.yaw }));
  await page.keyboard.down('KeyD'); await tick(15); await page.keyboard.up('KeyD');
  const d1 = await R(() => window.__ch3.parts.ride.yaw);
  await page.keyboard.down('ArrowLeft'); await tick(15); await page.keyboard.up('ArrowLeft');
  const d2 = await R(() => window.__ch3.parts.ride.yaw);
  await page.keyboard.press('Space'); await tick(10);
  const gal = await R(() => ({ g: window.__ch3.parts.ride.gallop, sp: window.__ch3.parts.ride.speed, pips: window.__ch3.parts.ride.pips }));
  await tick(80);
  await page.keyboard.down('ArrowDown'); await tick(20); await page.keyboard.up('ArrowDown'); await tick(40);
  const dv = await R(() => ({ y: window.__ch3.parts.ride.h.pos.y, air: window.__dive.P.air, pitch: window.__ch3.parts.ride.pitch }));
  await tick(120);
  const up = await R(() => ({ y: window.__ch3.parts.ride.h.pos.y, air: window.__dive.P.air }));
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyQ'); await tick(10);
  const off = await R(() => window.__ch3.parts.ride.mounted);
  await tick(10); await page.keyboard.press('KeyQ'); await tick(30);
  const on = await R(() => window.__ch3.parts.ride.riding);
  console.log(JSON.stringify({ go, d1, d2, gal, dv, up, off, on }));
  L.check('W: 9 m/s', Math.abs(go.sp - 9) < 0.05, go.sp);
  L.check('D steers right, the left arrow steers left', d1 < go.yaw - 0.3 && d2 > d1 + 0.3, `${go.yaw} ${d1} ${d2}`);
  L.check('Space gallops (a pip used)', gal.g && gal.pips === 2, JSON.stringify(gal));
  L.check('the down arrow dives (under, air ticks), let go and it comes back up', dv.y < -1.2 && dv.air < 30 && up.y > -0.7, JSON.stringify([dv, up]));
  L.check('Q hops off, Q hops on again', off === false && on === true, `${off} ${on}`);
  L.summary(h);
};
