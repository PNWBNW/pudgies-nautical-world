// verify3: screenshots to judge by eye. The rider in the saddle from all round (cruise, turn, gallop, under, a leap), the
// taming tells as the player sees them, the stall jobs as the player sees them, the cards. The sim is frozen
// (G.hitStop) for each orbit shot and the camera set in the shared camera's after-hook.
const L = require('./vlib.js');
const M = process.argv.includes('--mobile') ? '-m' : '';
module.exports = async (page, h) => {
  if (!M) await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'fed', 'brushed', 'bedded', 'saddled'] }, L.STAL('Pickle', 'sunpatch', 1)));
  await L.ev(page, () => {
    const C = window.__ch3.C; window.__orbit = null;
    C.cam.after((camera) => { const o = window.__orbit; if (!o) return; const R = window.__ch3.parts.ride, tm = window.__ch3.parts.tame, hh = o.who === 'tame' ? tm.h : R.h; if (!hh) return; const V = hh.pos.constructor, c = hh.pos.clone().add(new V(0, 0.6, 0)); camera.position.set(c.x + Math.sin(hh.yaw + o.a) * o.r, c.y + o.up, c.z + Math.cos(hh.yaw + o.a) * o.r); camera.lookAt(c); camera.updateMatrixWorld(); });
  });
  const shot = (n) => page.screenshot({ path: `${__dirname}/shots/${n}${M}.png` });
  const freeze = (on) => L.ev(page, (on) => { window.__dive.G.hitStop = on ? 1e9 : 0; }, on);
  const orbit = async (tag, who = 'ride', views = [['left', Math.PI / 2, 3.2, 0.6], ['right', -Math.PI / 2, 3.2, 0.6], ['front', 0, 3.6, 0.8], ['back', Math.PI, 3.6, 1.0], ['top', Math.PI * 0.75, 1.2, 4.0]]) => {
    await freeze(true);
    for (const [n, a, r, up] of views) { await L.ev(page, ([a, r, up, who]) => { window.__orbit = { a, r, up, who }; }, [a, r, up, who]); await page.waitForTimeout(250); await shot(`${tag}-${n}`); }
    await L.ev(page, () => { window.__orbit = null; }); await freeze(false);
  };
  const lane = { x: -120, z: -108, yaw: 0 };
  // cruising at the top
  await L.ev(page, (lane) => { const d = window.__dive, P = d.P, B = window.__b, R = window.__ch3.parts.ride, T = window.__T; T.on = true; P.pos.set(lane.x, -0.3, lane.z); P.yaw = 0; for (let i = 0; i < 4; i++) B.tick(); R.place('near'); R.h.pos.set(lane.x, -0.4, lane.z); R.mount(null, { seated: true }); T.my = 1; for (let i = 0; i < 60; i++) B.tick(); }, lane);
  await page.waitForTimeout(500); await shot('ride-game-cruise');
  await orbit('ride-cruise');
  // a hard turn
  await L.ev(page, () => { const B = window.__b, T = window.__T; T.lx = 1; for (let i = 0; i < 20; i++) B.tick(); });
  await page.waitForTimeout(300); await shot('ride-game-turn');
  await orbit('ride-turn', 'ride', [['front', 0, 3.6, 0.6], ['back', Math.PI, 3.6, 0.8]]);
  // a gallop (and the leap, tilted up)
  await L.ev(page, () => { const d = window.__dive, B = window.__b, T = window.__T; T.lx = 0; d.input.state.a.pressed = true; for (let i = 0; i < 12; i++) B.tick(); });
  await page.waitForTimeout(200); await shot('ride-game-gallop');
  await orbit('ride-gallop', 'ride', [['left', Math.PI / 2, 3.4, 0.5], ['front', 0.3, 3.8, 0.6]]);
  const leap = await L.ev(page, () => { const d = window.__dive, B = window.__b, R = window.__ch3.parts.ride, T = window.__T; for (let i = 0; i < 100; i++) B.tick(); d.input.state.a.pressed = true; T.ly = 1; let got = false; for (let i = 0; i < 40 && !got; i++) { B.tick(); if (R.leaping && R.h.pos.y > 0.4) got = true; } T.ly = 0; return { got, y: R.h.pos.y }; });
  console.log('leap', JSON.stringify(leap));
  if (leap.got) { await page.waitForTimeout(100); await shot('ride-game-leap'); await orbit('ride-leap', 'ride', [['left', Math.PI / 2, 3.6, 0.2]]); }
  // under the water
  await L.ev(page, () => { const B = window.__b, T = window.__T; for (let i = 0; i < 60; i++) B.tick(); T.ly = -1; for (let i = 0; i < 40; i++) B.tick(); T.ly = 0; T.lx = 0; for (let i = 0; i < 3; i++) B.tick(); });
  await page.waitForTimeout(300); await shot('ride-game-under');
  await orbit('ride-under', 'ride', [['left', Math.PI / 2, 3.2, 0.4], ['front', 0, 3.6, 0.6]]);
  // taming: the player's view at each tell, and the arc
  const tells = await L.ev(page, (lane) => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, T = window.__T;
    T.on = true; T.my = 0; T.ly = 0; T.lx = 0;
    if (p.ride.mounted) p.ride.dismount('t');
    for (let i = 0; i < 30; i++) B.tick();
    const W = c3.C.L.weeds[1], hs = p.stallion.wild[2];
    p.stallion.claim(hs, 'tame'); hs.pos.set(W.x + 3, -1.6, W.z); P.pos.set(hs.pos.x, -0.4, hs.pos.z - 1); for (let i = 0; i < 4; i++) B.tick();
    c3.ch3.setStep('tame'); c3.ch3.patch({ trust: 0 }); p.tame.start(hs, {});
    for (let i = 0; i < 60 && p.tame.state !== 'tell'; i++) B.tick();
    return { state: p.tame.state, buck: p.tame.buck, coat: hs.coat };
  }, lane);
  console.log('tame', JSON.stringify(tells));
  const seen = new Set();
  for (let k = 0; k < 40 && seen.size < 4; k++) {
    const s = await L.ev(page, () => { const B = window.__b, tm = window.__ch3.parts.tame; for (let i = 0; i < 90 && !(tm.state === 'tell' && tm.phaseT > 0.4); i++) { if (!tm.busy) return null; B.tick(); } const T = window.__T; const L2 = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] }[tm.buck]; T.lx = L2[0]; T.ly = L2[1]; return tm.busy ? { buck: tm.buck, state: tm.state, t: tm.phaseT } : null; });
    if (!s) break;
    if (!seen.has(s.buck)) { seen.add(s.buck); await page.waitForTimeout(150); await shot(`tame-tell-${s.buck}`); }
    await L.ev(page, () => { const B = window.__b, T = window.__T, tm = window.__ch3.parts.tame; for (let i = 0; i < 14; i++) B.tick(); if (tm.state === 'strike' && !window.__struck) window.__struck = tm.buck; T.lx = 0; T.ly = 0; for (let i = 0; i < 6; i++) B.tick(); });
  }
  console.log('tells seen', [...seen].join(','));
  // a strike from the side (the rider stays on, no clipping)
  await L.ev(page, () => { const B = window.__b, tm = window.__ch3.parts.tame; for (let i = 0; i < 200 && !(tm.state === 'strike' && tm.phaseT > 0.25); i++) B.tick(); });
  await orbit('tame-strike', 'tame', [['left', Math.PI / 2, 3.6, 0.6], ['back', Math.PI, 4, 1.2]]);
  // tamed: the card
  await L.ev(page, () => { const B = window.__b, tm = window.__ch3.parts.tame; tm.tameNow(); for (let i = 0; i < 60; i++) B.tick(); });
  await page.waitForTimeout(400); await shot('tame-named-card');
  const card = await L.ev(page, () => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, btns: [...document.querySelectorAll('#ch3-name-pick button')].map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height)]; }) }));
  console.log('card', JSON.stringify(card));
  L.check('the naming card: three names, 44 px+ buttons, nothing to type', card.btns.length === 3 && card.btns.every((b) => b[1] >= 44 && b[2] >= 44) && !(await page.$('#story input')), JSON.stringify(card));
  await page.click('#ch3-name-pick button:nth-child(2)');
  await L.run(page, 0.5);
  const after = await L.ev(page, () => ({ step: window.__ch3.ch3.s.step, st: window.__ch3.ch3.ranch.stallion, riding: window.__ch3.parts.ride.riding }));
  L.check('a tap on a name: named, saved with its coat, in the saddle, step rideback', after.step === 'rideback' && after.st && after.st.name === card.btns[1][0] && after.riding, JSON.stringify(after));
  // the stall, the player's own view
  await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, T = window.__T, V = B.V, wb = c3.C.L.wetBarn;
    T.on = false; if (p.story.open) p.story.hide(); p.ride.dismount('t'); c3.ch3.patch({ talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }); c3.ch3.setStep('care'); p.ride.h.tack = false;
    p.ride.place('stall'); P.pos.set(wb.door.x - 3, -3.6, wb.door.z); for (let i = 0; i < 4; i++) B.tick();
    B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(1.5);
  });
  await page.waitForTimeout(300); await shot('stall-at');
  await L.ev(page, () => { const B = window.__b; B.press('b'); B.wait(1.2); });
  await page.waitForTimeout(100); await shot('stall-feed-munch');
  await L.ev(page, () => { const B = window.__b; B.wait(2.5); const st = window.__dive.input.state; st.b.pressed = true; st.b.down = true; B.tick(); for (let i = 0; i < 40; i++) { st.b.down = true; B.tick(); } });
  await page.waitForTimeout(100); await shot('stall-brush-hold');
  await L.ev(page, () => { const B = window.__b, st = window.__dive.input.state; for (let i = 0; i < 30; i++) { st.b.down = true; B.tick(); } st.b.down = false; st.b.released = true; B.tick(); B.wait(1); });
  await shot('stall-bedding-word');
  await L.ev(page, () => { const B = window.__b; B.press('b'); B.wait(0.8); });
  await page.waitForTimeout(400); await shot('stall-saddle-card');
  const sc = await L.ev(page, () => ({ title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent, svgs: document.querySelectorAll('#story-text .ch3-pics svg').length, step: window.__ch3.ch3.s.step }));
  console.log('saddle', JSON.stringify(sc));
  L.check('the saddle and bridle card: two pictures, the step is mend', sc.title === 'Saddle and bridle' && sc.svgs === 2 && sc.step === 'mend', JSON.stringify(sc));
  await L.ev(page, () => { const p = window.__ch3.parts; if (p.story.open) p.story.hide(); window.__b.wait(8); });
  await page.waitForTimeout(300); await shot('stall-after');
  // the tack close-up, in corral #1 (red saddle, bridle with teal shell trim)
  await L.ev(page, () => { const p = window.__ch3.parts, B = window.__b; for (let i = 0; i < 30 * 25 && p.ride.mode !== 'corral'; i++) B.tick(); });
  await orbit('tack', 'ride', [['left', Math.PI / 2, 2.6, 0.8], ['front', 0.5, 2.6, 0.5]]);
  L.summary(h);
};
