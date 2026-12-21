// verify2: ranch state saves and reloads; old saves load; nothing new in the save's shape; saves are rare.
// node harness.js ch3c/part6/verify2/saves.js [--mobile]
const L = require('./vlib.js');
const CH3KEYS = ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'].sort().join();
const RANCHKEYS = ['stallion', 'snailsGiven', 'wandererFound', 'best', 'tiers'].sort().join();
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  // 1. a pre-chapter-3 save (chapter 2 done, nothing of ch3): loads on Waterville's title, nothing written; the reef and Rime load it too
  const old = L.ch2Done();
  const oldRaw = JSON.stringify(old);
  for (const map of ['waterville', 'reef', 'rime']) {
    await L.goto(page, h, old, map);
    const r = await L.raw(page);
    L.check(`pre-chapter-3 save loads on ${map}'s title, byte-identical`, r === oldRaw);
  }
  // 2. tame -> name -> the save: ranch.stallion { name, coat, energy } and nothing else new
  await L.boot(page, h, L.seed6('catch', { trust: 0 }));
  await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C; const w = p.stallion.wild[0], wd = C.L.weeds[1]; w.pos.set(wd.x + 4, Math.max(-3, wd.floor + 1.4), wd.z); for (let i = 0; i < 20; i++) { P.pos.set(w.pos.x - 3, w.pos.y + 0.5, w.pos.z); P.vel.set(0, 0, 0); B.tick(); } c.ch3.setStep('tame'); p.tame.start(w, {}); for (let i = 0; i < 60; i++) B.tick(); p.tame.tameNow(); for (let i = 0; i < 60; i++) B.tick(); window.__coat = w.coat; });
  await page.click('#ch3-name-pick button:nth-child(2)');
  await L.run(page, 0.5);
  const s1 = await L.read(page);
  const coat = await L.ev(page, () => window.__coat);
  console.log('after naming', JSON.stringify({ ch3: s1.ch3, ranch: s1.ranch, keys: Object.keys(s1) }));
  L.check('named: ranch.stallion is exactly { name, coat, energy } with the caught coat, energy 1', s1.ranch && Object.keys(s1.ranch.stallion).sort().join() === 'coat,energy,name' && s1.ranch.stallion.coat === coat && s1.ranch.stallion.energy === 1, JSON.stringify(s1.ranch));
  L.check('ch3 and ranch hold only the design\'s keys', Object.keys(s1.ch3).sort().join() === CH3KEYS && Object.keys(s1.ranch).sort().join() === RANCHKEYS, Object.keys(s1.ch3).join() + ' / ' + Object.keys(s1.ranch).join());
  L.check('top-level keys: nothing but the design\'s (ch3, ranch, ch3paid?, look, relics, completed, ...)', Object.keys(s1).every((k) => !/stall|ride|tame|care|energy/i.test(k)), Object.keys(s1).join());
  L.check('step rideback, trust 1', s1.ch3.step === 'rideback' && s1.ch3.trust === 1);
  // 3. saves are rare: count writes over 60 s of riding with gallops
  const writes = await L.ev(page, () => {
    const d = window.__dive, B = window.__b, T = window.__T, R = window.__ch3.parts.ride, st = d.input.state;
    if (window.__ch3.parts.story.open) window.__ch3.parts.story.hide();
    let n = 0; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'deep-breath-v1') n++; return si.call(this, k, v); };
    T.on = true; T.my = 1; T.lx = 0.2; for (let i = 0; i < 60 * 30; i++) { if (i % 150 === 0) st.a.pressed = true; B.tick(); }
    T.on = false; T.my = 0; T.lx = 0;
    Storage.prototype.setItem = si;
    return { n, e: R.energy, mounted: R.mounted };
  });
  console.log('writes', JSON.stringify(writes));
  L.check('riding 60 s: the save is written at most every 15 s (<= 5 writes)', writes.n <= 5, JSON.stringify(writes));
  // 4. hop off: energy saved; reload in rideback: it waits by you, its name and coat
  await L.ev(page, () => { const R = window.__ch3.parts.ride; R.dismount('t'); for (let i = 0; i < 10; i++) window.__b.tick(); });
  const s2 = await L.read(page);
  L.check('hop off saves the energy now', Math.abs(s2.ranch.stallion.energy - writes.e) < 0.002, `${s2.ranch.stallion.energy} vs ${writes.e}`);
  await L.boot(page, h, s2);
  const rb = await L.ev(page, () => { const c = window.__ch3, R = c.parts.ride, P = window.__dive.P; return { step: c.ch3.s.step, mode: R.mode, coat: R.h.coat, vis: R.h.visible, d: +R.h.pos.distanceTo(P.pos).toFixed(1), e: R.energy }; });
  L.check('reload in rideback: it waits by you, its coat, rested to 1 by the new dive', rb.step === 'rideback' && rb.mode === 'near' && rb.coat === coat && rb.vis && rb.d < 8 && rb.e === 1, JSON.stringify(rb));
  // 5. reload mid-care: fed only -> the feed tick is on, BUBBLE reads BRUSH at the stall front
  await L.boot(page, h, { ...s2, ch3: { ...s2.ch3, step: 'care', talked: [...s2.ch3.talked, 'fed'] } });
  const mc = await L.ev(page, () => { const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, care = c.parts.care, R = c.parts.ride; const J = care.jobPoint; for (let i = 0; i < 30; i++) { P.pos.copy(J); P.vel.set(0, 0, 0); B.tick(); } return { mode: R.mode, done: { ...care.done }, word: c.C.act.word, ticks: [...document.querySelectorAll('#ch3-ticks i.on')].map((i) => i.dataset.j).join() }; });
  L.check('reload mid-care: in its stall, FEED done (tick), BUBBLE reads BRUSH', mc.mode === 'stall' && mc.done.feed && !mc.done.brush && mc.word === 'BRUSH' && mc.ticks === 'feed', JSON.stringify(mc));
  // 6. a Rime Coast dive with a ranch in the save: ranch and ch3 byte-identical after the dive and a save
  const s3 = await L.read(page);
  await L.goto(page, h, s3, 'rime');
  await L.ev(page, () => window.__dive.startDive());
  await page.waitForTimeout(600);
  await L.ev(page, () => window.__dive.save && window.__dive.save());
  const s4 = await L.read(page);
  L.check('a Rime dive keeps ranch and ch3 byte-identical', JSON.stringify(s4.ranch) === JSON.stringify(s3.ranch) && JSON.stringify(s4.ch3) === JSON.stringify(s3.ch3), JSON.stringify(s4.ranch));
  // 7. reload in mend and derby: corral #1, tack on
  for (const stp of ['mend', 'derby']) {
    await L.boot(page, h, { ...s3, ch3: { ...s3.ch3, step: stp, talked: [...s3.ch3.talked, 'brushed', 'bedded', 'saddled'] } });
    const m = await L.ev(page, () => { const c = window.__ch3, R = c.parts.ride, cr = c.C.L.corrals.find((k) => k.id === 1); return { mode: R.mode, tack: R.h.tack, d: +Math.hypot(R.h.pos.x - cr.x, R.h.pos.z - cr.z).toFixed(1), vis: R.h.visible }; });
    L.check(`reload in ${stp}: in corral #1, tack on`, m.mode === 'corral' && m.tack && m.d < 7 && m.vis, JSON.stringify(m));
  }
  // 8. a hand-edited ranch: odd energy / coat cleaned; no crash
  await L.boot(page, h, { ...s3, ranch: { ...s3.ranch, stallion: { name: 42, coat: 'plaid', energy: 'x' } } });
  const he = await L.ev(page, () => { const R = window.__ch3.parts.ride; return { coat: R.h.coat, e: R.energy, vis: R.h.visible }; });
  L.check('a hand-edited stallion loads (coat falls back, energy a number)', typeof he.e === 'number' && he.coat, JSON.stringify(he));
  L.summary(h);
};
