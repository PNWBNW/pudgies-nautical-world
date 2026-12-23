// the rules round the ink: a real squid's squirt, the lock ring, staying in a cloud, clearing, taps, repeats, reduced motion
const L = require('./lib.js');
const ok = (n, v, x = '') => console.log(v ? 'PASS' : 'FAIL', n, x);
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await L.seed(page, h, process.env.MAP || 'reef');
  const r = await page.evaluate(async () => {
    const d = window.__dive, { P, G, fx, fish, hud, TUNE } = d, out = {}, el = document.getElementById('inkblind');
    G.chosen = 'scuba'; d.startDive(); G.journal = true;
    const kind = { reef: 'squib', rime: 'shiver', waterville: 'wvsquid' }[d.mapId];
    const run = (n, f) => { for (let i = 0; i < n; i++) { P.air = 90; f?.(i); d.step(1 / 30); } };
    const spots = { reef: [-80, -24, 0], rime: [120, -36, 0], waterville: [-160, -12, 0] }[d.mapId];
    const at = () => { P.pos.set(...spots); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.stunT = 0; };
    run(60, at);
    // a fish kept 4 m ahead, to have something to lock on
    const all = fish.fish || fish.all || fish.list;
    out.api = Object.keys(fish).join(' ');
    const f = all.find((x) => !x.dead && x.sp.quirk !== 'squid' && x.sp.tier !== 'L');
    const pin = () => { at(); f.pos.copy(P.pos).addScaledVector(P.fwd, 4); f.vel.set(0, 0, 0); };
    run(20, pin); out.before = !!G.lock;
    P.dashTarget = f; d.fish.onEvent('ink', { pos: P.pos.clone(), sp: f.sp }); out.target = P.dashTarget; out.inkT = P.inkT;
    let n = 0; run(110, () => { pin(); if (!G.lock) n++; }); out.lockGone = +(n / 30).toFixed(2); out.clearAfter = P.inkT; out.hidden = el.style.display;
    // staying in the cloud: how many splats, where
    const where = []; let was = 0; fx.ink(P.pos.clone(), P.fwd.clone().multiplyScalar(0.01), 2.3, 0);
    run(330, () => { at(); if (P.inkT > was) where.push([...el.children].slice(0, 3).map((e) => e.style.left + e.style.top).join(' ')); was = P.inkT; }); out.where = where; out.endT = P.inkT;
    // cleared by a new dive
    d.fish.onEvent('ink', { pos: P.pos.clone(), sp: f.sp }); fx.ink(P.pos.clone(), P.fwd, 2.3, 0); run(10, at); out.shown = el.style.display; d.startDive(); d.step(1 / 30); out.after = [el.style.display, P.inkT, fx.inkClouds.length];
    G.journal = true;
    // the same k twice: nothing touched
    hud.setInk(0.8); let m = 0; const mo = new MutationObserver((l) => { m += l.length; }); mo.observe(el, { subtree: true, attributes: true, childList: true }); hud.setInk(0.8); hud.setInk(0.8); await new Promise((res) => setTimeout(res, 30)); out.same = m; mo.disconnect();
    // taps and what is on top
    hud.setInk(0.7); await new Promise((res) => setTimeout(res, 60));
    const b = el.children[0].getBoundingClientRect(); const t = document.elementFromPoint(Math.max(5, b.x + b.width / 2), b.y + b.height / 2); out.under = t.id || t.tagName;
    const A = document.getElementById('btnA').getBoundingClientRect(); out.dash = !!document.elementFromPoint(A.x + A.width / 2, A.y + A.height / 2).closest('#btnA');
    out.order = [...document.getElementById('hud').children].map((e) => e.id).slice(0, 5).join(' ');
    let t0 = performance.now(); for (let i = 0; i < 400; i++) hud.setInk(1 - i / 400); out.ms = +((performance.now() - t0) / 400).toFixed(3); hud.setInk(0);
    // a real squid, frightened from close by
    at(); const s = d.ALL_SPECIES.find((x) => x.id === kind); let sq = null;
    for (let i = 0; i < 1500 && !(sq = all.find((x) => x.sp.id === kind && !x.dead)); i++) { P.pos.set(spots[0] + (i % 300) * 0.5, spots[1], spots[2]); d.step(1 / 10); P.air = 90; }
    out.squid = !!sq;
    if (sq) { P.inkT = 0; fx.inkClear(); const inks = sq.inks; let hit = -1; for (let i = 0; i < 240 && hit < 0; i++) { P.air = 90; P.pos.copy(sq.pos).add({ x: 0, y: 0.3, z: -2.2 }); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = -0.1; d.step(1 / 30); if (P.inkT > 0) hit = i; } out.squidHit = [hit, inks, sq.inks]; for (let i = 0; i < 9; i++) d.step(1 / 30); if (d.ink) d.ink.render(); }
    return out;
  });
  const { api, ...o } = r; console.log(JSON.stringify(o)); if (process.env.API) console.log(api);
  await page.screenshot({ path: __dirname + `/shots/real-${process.env.MAP || 'reef'}.png` });
  ok('lock before the hit', r.before); ok('dash target lost', r.target === null); ok('lock ring gone about a second', r.lockGone > 0.9 && r.lockGone < 1.2, r.lockGone); ok('gone after 3.6 s', r.clearAfter === 0 && r.hidden === 'none');
  ok('stays in the cloud: a new splat, elsewhere', r.where.length >= 2 && new Set(r.where).size === r.where.length, r.where.length); ok('a new dive clears it', r.shown === 'block' && r.after.join() === 'none,0,0', r.after.join());
  ok('same k twice does nothing', r.same === 0); ok('no taps taken', r.under !== 'inkblind' && !/svg|path|^I$/i.test(r.under), r.under); ok('DASH on top', r.dash); ok('real squid splats', r.squidHit?.[0] >= 0, JSON.stringify(r.squidHit));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const c = await page.evaluate(() => { const e = document.getElementById('inkblind').children, H = __dive.hud; H.setInk(0); return [1, .97, .9, .6, .3, .1, .02].map((k) => { H.setInk(k); return [e[0].style.transform, e[0].style.opacity, e[0].children[1].style.transform].join('|'); }); });
  ok('reduced motion: only fades', new Set(c.map((x) => x.split('|')[0] + x.split('|')[2])).size === 1, c.map((x) => x.split('|')[1]).join(' '));
};
