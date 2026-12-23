// The course's features in a real race (thumbs only): crates give one item that BUBBLE shows and a tap uses (sea grapes
// surge +5, a bubble wall behind, the clam whistle makes riders ahead glance back); a jellyfish bump is a wobble, never
// the sting (no stun); a sandbar at a run is a leap, slowly a stall; the kelp off a lane's middle brushes; off the course
// for 3 s the arrow shows; riding the wrong way shows it; Rosa drops a bubble wall when you trail her; you are never
// thrown off (still in the saddle every frame).
const V = require('./v2lib.js');
const MOB = process.argv.includes('--mobile');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  if (MOB) await page.evaluate(() => { window.__v2.look = true; });
  await V.rideToLine(page, MOB);
  await V.talkStart(page, MOB);
  await page.evaluate(() => {
    const V = window.__v2, c = window.__ch3, D = c.parts.derby, R = c.parts.ride, P = window.__dive.P;
    V.start({ seed: 9, help: false, chains: 0, dodge: false, jellies: true });
    V.watch = { thrown: 0, maxStun: 0, maxInk: 0, frames: 0 };
    const t0 = V.tick; V.tick = (dt) => { t0(dt); if (D.stateName === 'race' && !D.me.done) { V.watch.frames++; if (!R.riding) V.watch.thrown++; V.watch.maxStun = Math.max(V.watch.maxStun, P.stunT); V.watch.maxInk = Math.max(V.watch.maxInk, P.inkT); } };
  });
  // 1) trail the pack at 80% stick to s ~ 55 (Rosa's walls), then take the middle crate at s 60
  const a = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; V.o.lat0 = 0; V.latBias = 0; V.o.noise = 0; let T = 0; while (D.me.prog < 70 && T < 40) { V.drive(); V.my = 0.8; V.tick(); T += 1 / 30; } return { item: D.me.item, s: D.me.s, btn: document.querySelector('#btnB span').textContent, log: D.log.filter((e) => /item|wall|wobble/.test(e.ev)) }; });
  console.log('crate', JSON.stringify(a));
  V.check('rode through a grape crate: holding one item, BUBBLE shows it', !!a.item && a.btn === { grapes: 'GRAPES', wall: 'WALL', whistle: 'WHISTLE' }[a.item], JSON.stringify(a));
  await page.screenshot({ path: __dirname + `/shots/feats${MOB ? '-m' : ''}-item.png` });
  // use each of the three items (the one from the crate first; the others handed over by the test hook) with a BUBBLE tap
  const used = [];
  for (const it of ['first', 'grapes', 'wall', 'whistle']) {
    if (it !== 'first') await page.evaluate((it) => window.__ch3.parts.derby.giveItem(it), it);
    const pre = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; for (let i = 0; i < 20; i++) { V.drive(); V.tick(); } return { item: D.me.item, btn: document.querySelector('#btnB span').textContent, n: D.log.length }; });
    if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
    const post = await page.evaluate((n) => { const V = window.__v2, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; let vmax = 0; const ev = []; for (let i = 0; i < 45; i++) { V.drive(); V.tick(); vmax = Math.max(vmax, R.speed ?? 0); } return { item: D.me.item, log: D.log.slice(n).filter((e) => /use|wall|glance|grape/.test(e.ev)).map((e) => e.ev + ':' + (e.item || e.owner || e.id || '')), wallVis: D.meshes ? null : null }; }, pre.n);
    used.push({ it, pre, post });
    console.log('use', JSON.stringify({ it, pre, post }));
  }
  const usedOk = used.filter((u) => u.pre.item).every((u) => u.post.item !== u.pre.item || u.post.log.some((l) => l.startsWith('use:')));
  V.check('each item is used by one BUBBLE tap', usedOk, JSON.stringify(used.map((u) => [u.pre.item, u.post.log.join('|')])));
  V.check('the bubble wall is dropped behind you', used.some((u) => u.pre.item === 'wall' && u.post.log.includes('wall:you')));
  // grapes speed: measure speed with grapes
  const g = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; D.giveItem('grapes'); for (let i = 0; i < 40; i++) { V.drive(); V.tick(); } const p0 = D.me.prog; for (let i = 0; i < 30; i++) { V.drive(); V.tick(); } const base = D.me.prog - p0; return { base: +base.toFixed(2) }; });
  if (MOB) await page.tap('#btnB'); else await page.keyboard.press('KeyE');
  const g2 = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; const p0 = D.me.prog; for (let i = 0; i < 45; i++) { V.drive(); V.tick(); } return { boosted: +((D.me.prog - p0) / 1.5).toFixed(2) }; });
  V.check('sea grapes: a surge (faster than cruising for ~2 s)', g2.boosted > g.base + 2.5, JSON.stringify({ g, g2 }));
  // 2) ride on to the end of lap 1 normally, collecting what happens
  await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; let T = 0; while (D.me.prog < 560 && T < 120) { V.drive(); V.tick(); T += 1 / 30; } });
  // 3) the sandbar at s 100 on lap 2, slowly (stick at 0.35) -> stall; the one at 300 at a run -> leap
  const sb = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; let T = 0; const n = D.log.length; while (D.me.prog < 600 + 106 && T < 60) { V.drive(); if (D.me.prog > 600 + 70) V.my = 0.35; V.tick(); T += 1 / 30; } const slow = D.log.slice(n).filter((e) => /stall|leap/.test(e.ev)).map((e) => e.ev + '@' + e.s); const n2 = D.log.length; T = 0; while (D.me.prog < 600 + 306 && T < 60) { V.drive(); V.tick(); T += 1 / 30; } const fast = D.log.slice(n2).filter((e) => /stall|leap/.test(e.ev)).map((e) => e.ev + '@' + e.s); return { slow, fast }; });
  console.log('sandbars', JSON.stringify(sb));
  V.check('a sandbar ridden into slowly: a stall', sb.slow.some((e) => e.startsWith('stall@100')), JSON.stringify(sb));
  V.check('a sandbar at a run: a leap', sb.fast.some((e) => e.startsWith('leap@300')), JSON.stringify(sb));
  // 4) off the course: steer hard right for 4 s -> the arrow; then the wrong way
  const off = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; let seen = false, maxD = 0; for (let i = 0; i < 150; i++) { V.my = 1; V.mx = i < 25 ? -1 : 0; V.tick(); maxD = Math.max(maxD, D.me.d); if (!document.getElementById('ch3-back').classList.contains('hidden')) seen = true; } return { seen, maxD: +maxD.toFixed(1) }; });
  await page.screenshot({ path: __dirname + `/shots/feats${MOB ? '-m' : ''}-arrow.png` });
  V.check('off the course a while: the gentle arrow back shows', off.seen, JSON.stringify(off));
  const wrong = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride; let T = 0; while (T < 15) { V.drive(); V.tick(); T += 1 / 30; if (D.me.d < 3) break; } for (let i = 0; i < 30; i++) { V.drive(); V.tick(); } const s = D.sample(D.me.s); const back = Math.atan2(-s.tx, -s.tz); let seen = false; for (let i = 0; i < 120; i++) { V.my = 1; V.steerTo(R.h.pos.x - s.tx * 30, R.h.pos.z - s.tz * 30, 3); V.tick(); if (!document.getElementById('ch3-back').classList.contains('hidden')) seen = true; } return { seen }; });
  V.check('riding the wrong way: the arrow shows', wrong.seen, JSON.stringify(wrong));
  // 5) finish the race; collect jellies (wobbles), brushes, Rosa's walls
  const r = await V.race(page, { seed: 9, help: false, chains: 5, dodge: false, jellies: true, lanes: true, laneWander: 3.2 });
  const all = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => /wobble|wall|brush|stall|leap/.test(e.ev)).map((e) => `${e.ev}:${e.why || e.owner || e.n || e.s || ''}`));
  const w = await page.evaluate(() => window.__v2.watch);
  console.log('events', all.join(' '));
  V.check('jellyfish bumps are wobbles', all.some((e) => e === 'wobble:jelly'), all.join(' '));
  V.check('never stung (no stun, no ink) and never thrown off: in the saddle every race frame', w.maxStun === 0 && w.maxInk === 0 && w.thrown === 0 && w.frames > 2000, JSON.stringify(w));
  V.check('kelp off the lane middle: a brush', all.some((e) => e.startsWith('brush')), all.join(' '));
  V.check('Rosa drops a bubble wall when you trail her (this race)', all.some((e) => e === 'wall:rosa'), all.join(' '));
  V.check('finished', r.place >= 1, `place ${r.place}`);
  V.summary(h);
};
