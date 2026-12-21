// verify2: screenshots to judge by eye: taming (a tell, a strike), the naming card, riding at the top (cruise,
// gallop), riding under, fresh vs tired (ridden and standing), the stall jobs, the saddle card, hop-on. --mobile too.
const L = require('./vlib.js');
module.exports = async (page, h) => {
  const m = process.argv.includes('--mobile') ? '-m' : '';
  if (!m) await page.setViewportSize({ width: 1280, height: 720 });
  const shot = (n) => page.screenshot({ path: `${__dirname}/shots/${n}${m}.png` });
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  // taming: frames at a tell and a strike
  await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, tame = p.tame;
    const w = p.stallion.wild[3], wd = C.L.weeds[0]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z);
    for (let i = 0; i < 30; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); P.yaw = 0.6; B.tick(); }
    c.ch3.setStep('tame'); tame.start(w, {});
    window.__w = w;
    let k = 0; while (!(tame.state === 'tell' && tame.phaseT > 0.5 && (tame.buck === 'left' || tame.buck === 'right')) && k++ < 600) B.tick();
  });
  await page.waitForTimeout(100); await shot('tame-tell');
  const bk = await L.ev(page, () => { const B = window.__b, tame = window.__ch3.parts.tame; const b = tame.buck; let k = 0; while (!(tame.state === 'strike' && tame.phaseT > 0.28) && k++ < 60) B.tick(); return [b, tame.buck, tame.state]; });
  console.log('buck', bk);
  await shot('tame-strike');
  await L.ev(page, () => { const B = window.__b, tame = window.__ch3.parts.tame; let k = 0; while (!(tame.state === 'tell' && tame.buck === 'dive' && tame.phaseT > 0.5) && k++ < 900) B.tick(); for (let i = 0; i < 12; i++) B.tick(); });
  await shot('tame-dive');
  await L.ev(page, () => { const B = window.__b, tame = window.__ch3.parts.tame; tame.tameNow(); for (let i = 0; i < 60; i++) B.tick(); });
  await shot('tame-nuzzle-names');
  // pick a name with a real tap/click
  if (m) await page.tap('#ch3-name-pick button:nth-child(3)'); else await page.click('#ch3-name-pick button:nth-child(3)');
  await page.waitForTimeout(200);
  const named = await L.ev(page, () => { const c = window.__ch3; return { st: c.ch3.s.step, ranch: c.ch3.ranch.stallion, riding: c.parts.ride.riding }; });
  console.log('named', JSON.stringify(named));
  // riding at the top: cruise, then gallop
  await L.ev(page, () => { const d = window.__dive, B = window.__b, T = window.__T, R = window.__ch3.parts.ride; if (window.__ch3.parts.story.open) window.__ch3.parts.story.hide(); T.on = true; T.my = 1; T.lx = 0.15; for (let i = 0; i < 150; i++) B.tick(); });
  await shot('ride-cruise');
  await L.ev(page, () => { const d = window.__dive, B = window.__b; d.input.state.a.pressed = true; for (let i = 0; i < 22; i++) B.tick(); });
  await shot('ride-gallop');
  // riding under: tilt down
  await L.ev(page, () => { const B = window.__b, T = window.__T; T.lx = 0; T.ly = -1; for (let i = 0; i < 30; i++) B.tick(); T.ly = 0; for (let i = 0; i < 60; i++) { window.__dive.input.state.lookIdle = 0; B.tick(); } });
  const under = await L.ev(page, () => { const R = window.__ch3.parts.ride, P = window.__dive.P; return { y: +R.h.pos.y.toFixed(2), air: +P.air.toFixed(1), py: +P.pos.y.toFixed(2) }; });
  console.log('under', JSON.stringify(under));
  await shot('ride-under');
  // tired, ridden at the top
  await L.ev(page, () => { const B = window.__b, T = window.__T, R = window.__ch3.parts.ride; R.energy = 0.18; T.ly = 0; for (let i = 0; i < 200; i++) B.tick(); });
  await shot('ride-tired');
  await L.ev(page, () => { const B = window.__b, T = window.__T, R = window.__ch3.parts.ride; R.energy = 1; for (let i = 0; i < 120; i++) B.tick(); });
  await shot('ride-fresh');
  // standing beside you: fresh vs tired (same place, same view)
  const stand = async (e, n) => {
    await L.ev(page, (e) => {
      const d = window.__dive, P = d.P, B = window.__b, T = window.__T, R = window.__ch3.parts.ride;
      T.on = false; if (R.mounted) R.dismount('t'); for (let i = 0; i < 5; i++) B.tick();
      R.energy = e; R.place('near');
      for (let i = 0; i < 150; i++) { P.pos.set(-120, -0.8, -100); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; P.pitch = 0; R.h.pos.set(-114, -1.0, -100); R.h.yaw = 0; R.h.vel?.set(0, 0, 0); R.h.tgt?.copy(R.h.pos); d.input.state.lookIdle = 0; B.tick(); }
    }, e);
    await shot(n);
  };
  await stand(1, 'stand-fresh'); await stand(0.12, 'stand-tired');
  L.summary(h);
};
