// verify3: ranch state saves and reloads; old saves load; resume rules; no new save keys; the other blocks stay
// byte-identical; a new dive rests the stallion. Real page reloads between dives.
const L = require('./vlib.js');
const KEY = 'deep-breath-v1';
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const reload = async (outfit = 'snorkel') => { await page.reload(); await page.waitForFunction(() => window.__dive && window.__dive.G, null, { timeout: 90000 }); await page.waitForTimeout(300); await L.dive(page, outfit); await L.setup(page); await L.ev(page, L.installThumbs); };
  const ride = () => L.ev(page, () => { const R = window.__ch3.parts.ride, c = window.__ch3.ch3; return { step: c.s.step, mode: R.mode, vis: !!(R.h && R.h.visible), coat: R.h && R.h.coat, tack: R.h && R.h.tack, energy: +R.energy.toFixed(3), care: { ...window.__ch3.parts.care.done }, trust: c.s.trust }; });
  // 1) an old save: chapter two finished, no chapter three at all (as the live game writes it)
  const old = L.ch2Done({ relics: { ...L.RELICS2 } });
  await L.gotoWV(page, h, old);
  const raw0 = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await L.dive(page, 'snorkel'); await L.setup(page); await L.ev(page, L.installThumbs);
  await L.run(page, 2);
  let r = await ride();
  const pill = await page.evaluate(() => document.getElementById('ch3-mount').classList.contains('hidden'));
  L.check('an old save (ch2 done, no ch3) dives on Waterville: no stallion, no pill, step arrive', r.step === 'arrive' && !r.vis && pill, JSON.stringify(r));
  // 2) taming, named, saved with name and coat; hop off; reload: it waits by you at the spawn (step rideback)
  await L.gotoWV(page, h, L.seed5('catch', { grapes: 1, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.ev(page, L.installThumbs);
  const before = await read();
  const named = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, S = p.stallion, W = c3.C.L.weeds[0], hs = S.wild[0];
    S.claim(hs, 'tame'); hs.pos.set(W.x + 2, -1.6, W.z); P.pos.set(hs.pos.x, -0.4, hs.pos.z - 1.5); for (let i = 0; i < 4; i++) B.tick();
    c3.ch3.setStep('tame'); p.tame.start(hs, {}); for (let i = 0; i < 60; i++) B.tick();
    const mid = JSON.parse(localStorage.getItem('deep-breath-v1')).ch3;
    p.tame.tameNow(); for (let i = 0; i < 60; i++) B.tick();
    const nm = p.tame.info.names[1]; p.tame.name(nm); for (let i = 0; i < 30; i++) B.tick();
    return { nm, coat: hs.coat, midStep: mid.step, midTrust: mid.trust };
  });
  let sv = await read();
  L.check('mid-taming, the save says step tame (nothing per frame)', named.midStep === 'tame', JSON.stringify(named));
  L.check('named: ranch.stallion { name, coat, energy:1 } saved, step rideback, trust 1', sv.ranch && sv.ranch.stallion && sv.ranch.stallion.name === named.nm && sv.ranch.stallion.coat === named.coat && sv.ranch.stallion.energy === 1 && sv.ch3.step === 'rideback' && sv.ch3.trust === 1, JSON.stringify({ ranch: sv.ranch, step: sv.ch3.step }));
  L.check('ranch has exactly the doc\'s keys; ch3 no new keys', JSON.stringify(Object.keys(sv.ranch).sort()) === JSON.stringify(['best', 'snailsGiven', 'stallion', 'tiers', 'wandererFound']) && Object.keys(sv.ch3).every((k) => ['step', 'seenOpening', 'traded', 'talked', 'grapes', 'trust', 'snailsCarried', 'mended', 'helpedAbe', 'derbyWon', 'tries', 'done'].includes(k)) && JSON.stringify(Object.keys(sv.ranch.stallion).sort()) === JSON.stringify(['coat', 'energy', 'name']), JSON.stringify([Object.keys(sv.ranch), Object.keys(sv.ch3)]));
  L.check('the other blocks stay byte-identical (ch2, relics, story, shellIds, rimeShellIds, completed)', ['ch2', 'relics', 'story', 'shellIds', 'rimeShellIds', 'completed'].every((k) => JSON.stringify(sv[k]) === JSON.stringify(before[k])), '');
  L.check('talked ids are valid (/^[a-z][a-z0-9_-]{0,23}$/)', sv.ch3.talked.every((t) => /^[a-z][a-z0-9_-]{0,23}$/.test(t)), sv.ch3.talked.join(','));
  // ride a bit, hop off at 0.6 energy: saved
  await L.ev(page, () => { const B = window.__b, R = window.__ch3.parts.ride, T = window.__T; T.on = true; T.my = 1; for (let i = 0; i < 60; i++) B.tick(); R.energy = 0.6; R.dismount('t'); T.my = 0; for (let i = 0; i < 5; i++) B.tick(); T.on = false; });
  sv = await read();
  L.check('hop off: the energy (0.6) is saved', Math.abs(sv.ranch.stallion.energy - 0.6) < 0.002, sv.ranch.stallion.energy);
  await reload();
  r = await ride();
  L.check('reload at rideback: it waits by you, same coat, a new dive rests it to 1', r.step === 'rideback' && r.vis && r.mode === 'near' && r.coat === named.coat && r.energy === 1, JSON.stringify(r));
  sv = await read();
  L.check('...and the save says energy 1 after the new dive', sv.ranch.stallion.energy === 1, sv.ranch.stallion.energy);
  // ride home (by the test's thumbs), hop off by the door: step care
  const home = await L.ev(page, () => {
    const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, R = p.ride, T = window.__T, wb = c3.C.L.wetBarn;
    P.pos.copy(R.h.pos).y += 1; for (let i = 0; i < 3; i++) B.tick(); R.toggle(); for (let i = 0; i < 30; i++) B.tick();
    R.h.pos.set(wb.door.x - 25, -0.4, wb.door.z); T.on = true; T.my = 1; let t = 0;
    while (R.riding && t < 40) { const want = Math.atan2(wb.door.x - 1 - R.h.pos.x, wb.door.z - R.h.pos.z), df = Math.atan2(Math.sin(want - R.yaw), Math.cos(want - R.yaw)); T.lx = Math.max(-1, Math.min(1, -df * 2)); B.tick(); t += 1 / 30; }
    T.on = false; for (let i = 0; i < 30 * 12 && R.mode !== 'stall'; i++) B.tick();
    return { step: c3.ch3.s.step, mode: R.mode, t: +t.toFixed(1) };
  });
  L.check('ridden to the Wet Barn door: step care, it walks into its stall', home.step === 'care' && home.mode === 'stall', JSON.stringify(home));
  // one job, then reload: it resumes with that job done
  await L.ev(page, () => { const B = window.__b, p = window.__ch3.parts, V = B.V, wb = window.__ch3.C.L.wetBarn; B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4); B.press('b'); B.wait(3.3); });
  sv = await read();
  L.check('fed: talked has "fed", step still care', sv.ch3.talked.includes('fed') && sv.ch3.step === 'care', sv.ch3.talked.join(','));
  await reload();
  r = await ride();
  L.check('reload mid-routine: in its stall, feed done, brush and bedding still to do', r.step === 'care' && r.mode === 'stall' && r.care.feed && !r.care.brush && !r.care.bed, JSON.stringify(r));
  // finish, reload: corral #1, tack on, step mend
  await L.ev(page, () => { const B = window.__b, p = window.__ch3.parts, V = B.V, wb = window.__ch3.C.L.wetBarn; B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1, 20, 0.4); B.swim(new V(wb.door.x + 3, -4, wb.door.z), 0.8, 1, 20, 0.4); B.swim(p.care.jobPoint, 0.6, 0.5, 20, 0.4); B.wait(0.4); p.care.brushNow(); B.wait(0.3); p.care.bedNow(); B.wait(0.5); if (p.story.open) p.story.hide(); });
  sv = await read();
  L.check('the routine done: step mend, talked fed/brushed/bedded/saddled', sv.ch3.step === 'mend' && ['fed', 'brushed', 'bedded', 'saddled'].every((t) => sv.ch3.talked.includes(t)), JSON.stringify(sv.ch3));
  await reload('scuba');
  r = await ride();
  L.check('reload at mend: resting in corral #1, saddled (tack on), energy 1', r.step === 'mend' && r.mode === 'corral' && r.tack && r.energy === 1, JSON.stringify(r));
  // 3) resume rules: a save at tame with no one under you = catch with the saved trust; a stallion step with no stallion = catch
  await L.gotoWV(page, h, L.seed5('tame', { trust: 0.33, talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 0.5);
  sv = await read();
  L.check('a save at tame loads as catch, its trust kept (0.33)', sv.ch3.step === 'catch' && sv.ch3.trust === 0.33, JSON.stringify({ step: sv.ch3.step, trust: sv.ch3.trust }));
  await L.gotoWV(page, h, L.seed5('mend', { talked: ['hello', 'hattie', 'dusty'] }));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 0.5);
  sv = await read();
  L.check('a hand-edited step mend with no stallion falls back to catch', sv.ch3.step === 'catch', sv.ch3.step);
  await L.gotoWV(page, h, L.seed6('mend', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, { stallion: { name: '<b>x</b>', coat: 'nope', energy: 'lots' } }));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 0.5);
  r = await ride();
  L.check('a hand-edited stallion (bad coat, bad energy) still loads: a known coat, energy 1', r.vis && ['seagrass'].includes(r.coat) && r.energy === 1, JSON.stringify(r));
  const warns = h.log.filter((l) => /\[warning\].*(chapter three|ride|tame|care)/i.test(l));
  L.check('no chapter-three warnings in the console', warns.length === 0, warns.slice(0, 3).join(' | '));
  L.summary(h);
};
