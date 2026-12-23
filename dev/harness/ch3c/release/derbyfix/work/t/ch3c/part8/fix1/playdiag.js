// The course and the riders in play. One race with the bot (ride on), sampling: Jinx inside the kelp lanes, Sunny's
// rings, Rosa's walls, Barnaby's laps, Abe's wobble; sandbar leaps; jelly wobbles (no sting); the HELP window's length
// at speed. Then, arranged on a second start: each item on BUBBLE (word shown, real press, its effect), a slow sandbar
// stall, a kelp brush by riding into the stalks, the way-back arrow off course and riding the wrong way.
const V = require('../verify1/vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await V.talkHattie(page, 1);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => window.__vb.start({ seed: 7, rings: 0.6 }));
  const samples = [];
  for (let T = 0; T < 300; T += 1) {
    const s = await page.evaluate(() => { window.__vb.ticks(30); const D = window.__ch3.parts.derby; const st = D.state(); const j = D.riders.find((r) => r.id === 'jinx'); return { done: st.done, raceT: st.raceT, me: st.prog, riders: st.riders, jinxLane: D.inLane(j.x, j.z), state: st.state }; });
    if (s.state === 'race') samples.push(s);
    if (s.done) break;
  }
  const log = await page.evaluate(() => window.__ch3.parts.derby.log.slice());
  const ev = (e) => log.filter((x) => x.ev === e);
  const LEN = await page.evaluate(() => window.__ch3.parts.derby.LEN);
  // Jinx in the lanes
  const jl = samples.filter((s) => s.jinxLane).length;
  check('Jinx rides the kelp shortcut lanes', jl >= 6, `${jl} samples in a lane`);
  // Rosa's walls
  console.log('walls', JSON.stringify(ev('wall')), 'leaps', ev('leap').length, 'stalls', ev('stall').length, 'wobbles', JSON.stringify(ev('wobble')));
  check('sandbars: the bot at a run leaps all six (3 bars x 2 laps), no stall', ev('leap').length === 6 && ev('stall').length === 0, `${ev('leap').length} / ${ev('stall').length}`);
  // HELP window at speed (ride on): from help-window to missed
  const hw = ev('help-window')[0], ms = ev('missed')[0];
  console.log('help window', JSON.stringify(hw), JSON.stringify(ms), 'tangled', JSON.stringify(ev('tangled')));
  if (hw && ms) console.log('HELP shown for', (ms.t - hw.t).toFixed(2), 's at racing speed');
  // Abe and Barnaby
  const order1 = samples.find((s) => s.me > LEN * 0.95), fin = ev('home');
  console.log('lap-1 end order', order1 && JSON.stringify(order1.riders.slice().sort((a, b) => b.prog - a.prog).map((r) => r.id)), 'finish', JSON.stringify(fin.map((f) => f.who)));
  const abeLat = samples.map((s) => s.riders.find((r) => r.id === 'abe').lat), abeVar = Math.max(...abeLat.slice(5, 40)) - Math.min(...abeLat.slice(5, 40));
  check('Little Abe wobbles across his line', abeVar > 1, abeVar.toFixed(2));
  const sunnyRingLat = []; // Sunny: at each ring's s, her lat vs the ring's
  const RINGS = await page.evaluate(() => window.__ch3.parts.derby.RINGS.map((r) => ({ s: r.s, lat: r.lat })));
  // (a coarse check: sample once a second; the ride's own check is in the log-free test below)
  // the riders all at the surface while racing (y of the stallion)
  const ys = await page.evaluate(() => window.__ch3.parts.derby.riders.map((r) => +r.h.pos.y.toFixed(2)));
  check('the riders\' stallions at the top', ys.every((y) => y > -1), JSON.stringify(ys));
  // ---- arranged checks on a second start ----
  await V.readCards(page, 200);
  await page.evaluate(() => { const c = window.__ch3; c.ch3.patch({ derbyWon: false, done: false, helpedAbe: null }); c.ch3.setStep('derby'); c.parts.story.hide?.(); c.parts.derby.end(); c.parts.derby.begin(); for (let i = 0; i < 3; i++) window.__b.tick(); });
  await V.talkHattie(page, 1);
  await page.evaluate(() => { window.__vb.start({ seed: 2, rings: 0 }); window.__vb.ticks(150); });
  const out = {};
  for (const [it, word] of [['grapes', 'GRAPES'], ['wall', 'WALL'], ['whistle', 'WHISTLE']]) {
    await page.evaluate((it) => { const D = window.__ch3.parts.derby; D.giveItem(it); const j = D.riders.find((r) => r.id === 'jinx'); if (it === 'whistle') { j.prog = D.me.prog + 8; } window.__vb.ticks(3); }, it);
    const btn = await page.evaluate(() => document.querySelector('#btnB span').textContent);
    const sp0 = await page.evaluate(() => window.__ch3.parts.ride.speed);
    await V.pressB(page);
    const r = await page.evaluate(() => { window.__vb.ticks(15); const D = window.__ch3.parts.derby; return { item: D.me.item, speed: window.__ch3.parts.ride.speed, log: D.log.slice(-6).map((e) => e.ev + (e.id ? ':' + e.id : '') + (e.owner ? ':' + e.owner : '')), btn: document.querySelector('#btnB span').textContent }; });
    out[it] = { btn, sp0, ...r };
    check(`item ${it}: BUBBLE reads ${word}; a press uses it`, btn === word && r.item === null && r.log.includes('use'), JSON.stringify(out[it]));
  }
  check('grapes: a surge over a cruise', out.grapes.speed > 11, `${out.grapes.sp0.toFixed(1)} -> ${out.grapes.speed.toFixed(1)}`);
  check('wall: dropped behind you', out.wall.log.includes('wall:you'));
  check('whistle: a rider ahead within 15 m glances back', out.whistle.log.some((l) => l === 'glance:jinx'), JSON.stringify(out.whistle.log));
  // a rider hits your wall: wobble
  const hit = await page.evaluate(() => { const D = window.__ch3.parts.derby; D.giveItem('wall'); const sn = D.riders.find((r) => r.id === 'sunny'); D.useItem(); const w = D.log.filter((e) => e.ev === 'wall').pop(); sn.prog = w.prog - 6; sn.lat = D.me.lat; sn.lat0 = D.me.lat; sn.latT = D.me.lat; sn.v = 8; sn.mode = 'race'; let wob = 0; for (let i = 0; i < 60; i++) { window.__vb.ticks(1); if (sn.wob > 0) wob = Math.max(wob, sn.wob); } return { wob, v: sn.v }; });
  check('a rider who hits a bubble wall wobbles (about 1 s), never off', hit.wob > 0.5, JSON.stringify(hit));
  // a slow sandbar: stall
  console.log('PRE-STALL', JSON.stringify(await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; return { st: D.state().state, prog: D.me.prog, tangle: D.state().tangle, mods: R.mods, bars: D.BARS.map((b)=>b.s), speed: R.speed }; })));
  const st = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; const b = D.BARS[1]; const p = D.posAt(b.s - 3, 0), q = D.sample(b.s); R.warp(p.x, p.z, Math.atan2(q.tx, q.tz)); D.me.s = b.s - 3; D.me.prog = c.parts.derby.LEN + b.s - 3; window.__vb.o.rings = 0; const n0 = D.log.length; const sp=[]; for (let i=0;i<30;i++){ window.__vb.ticks(1); sp.push(+R.speed.toFixed(1)); } console.log('SP', sp.join(' ')); return D.log.slice(n0).map((e) => e.ev + (e.v ? ':' + e.v : '')); });
  check('riding into a sandbar slowly: a 1 s stall (from a stand)', st.includes('stall') && !st.includes('leap'), JSON.stringify(st));
  // the kelp: ride into the stalks beside the north lane -> a brush (60% for 0.8 s)
  const br = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride, ln = D.LANES[0]; const u = (ln.f0 + ln.f1) / 2, w = 5; const x = ln.ax + ln.ux * u * ln.ch + ln.uz * w, z = ln.az + ln.uz * u * ln.ch - ln.ux * w; const pr = D.project(x, z, ln.s0 + u * (ln.s1 - ln.s0)); R.warp(x - ln.ux * 4, z - ln.uz * 4, Math.atan2(ln.ux, ln.uz)); D.me.s = pr.s; const n0 = D.log.length; window.__vb.stop(); window.__vb.o = null; const st = window.__dive.input.state; let br = 0; for (let i = 0; i < 60; i++) { window.__dive.input.state.moveY = 1; window.__b.tick(); } return { evs: D.log.slice(n0).map((e) => e.ev), brushes: D.me.brushes, kelpCount: D.kelpCount }; });
  check('riding into the kelp beside a lane brushes you', br.evs.includes('brush'), JSON.stringify(br));
  // off course 3 s+: the arrow
  const off = await page.evaluate(() => { const c = window.__ch3, D = c.parts.derby, R = c.parts.ride; const p = D.posAt(30, 0), q = D.sample(30); R.warp(p.x + q.tz * 16, p.z - q.tx * 16, Math.atan2(q.tx, q.tz)); D.me.s = 30; for (let i = 0; i < 20; i++) window.__b.tick(); const a = !document.getElementById('ch3-back').classList.contains('hidden'); for (let i = 0; i < 110; i++) window.__b.tick(); return { early: a, after: !document.getElementById('ch3-back').classList.contains('hidden'), d: D.me.d }; });
  check('off the course: no arrow at once, the gentle arrow after 3 s', !off.early && off.after, JSON.stringify(off));
  await page.screenshot({ path: __dirname + '/shots/play-arrow.png', scale: 'css' });
  V.summary(h);
};
