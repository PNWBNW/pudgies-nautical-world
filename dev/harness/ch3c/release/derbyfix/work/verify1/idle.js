// idle / stopped at a shore / quits half way: always 6th, cheered (toast seen by eye, a picture at the moment), the kind card, back clear at the line; then race again and win; the chapter goes on
const V = require('./q.js');
module.exports = async (page, h) => {
  const M = process.argv.includes('--mobile') ? '-m' : '';
  await V.setup(page, h);
  for (const how of ['idle', 'shore', 'half']) {
    if (how !== 'idle') await page.evaluate(() => window.__q.reset());
    const a = await page.evaluate(async (how) => { const Q = window.__q, D = window.__ch3.parts.derby, R = window.__ch3.parts.ride, S = window.__dive.audio.synth; Q.go(); const L0 = D.log[D.log.length - 1].t; window.__snd = []; if (!window.__sn) { window.__sn = 1; const n = S.noise.bind(S); S.noise = (o) => { window.__snd.push([D.stateName, o.dur, o.from, +D.state().raceT.toFixed(1)]); return n(o); }; }
      Q.on = true; Q.mx = 0; Q.my = 0; let n = 0;
      if (how === 'shore') { R.warp(4, -34, Math.PI); D.me.s = 540; D.me.prog = 100; Q.my = 1; }
      if (how === 'half') { for (let i = 0; i < 60 * 30; i++) { const T = D.posAt(D.me.s + 8, 0); Q.my = 1; Q.mx = Math.max(-1, Math.min(1, -Q.ang(Math.atan2(T.x - R.h.pos.x, T.z - R.h.pos.z), R.yaw) * 3)); Q.tick(1); } Q.my = 0; Q.mx = 0; }
      const vis = () => [...document.querySelectorAll('#hud *, body > *')].some((e) => /A cheer for you/.test(e.textContent) && getComputedStyle(e).opacity !== '0' && e.getBoundingClientRect().width > 0);
      for (; n < 400 * 30 && D.stateName === 'race'; n++) { Q.tick(1); if (/A cheer for you/.test(document.body.innerText)) break; } const t0 = D.state().raceT; Q.tick(6); return { st: D.stateName, place: D.me.place, t0, vis: vis(), order: D.state().order, prog: D.me.prog }; }, how);
    await page.evaluate(() => { window.__dive.G.paused = true; }); await page.waitForTimeout(500); await V.shot(page, `cheer-${how}${M}`); await page.evaluate(() => { window.__dive.G.paused = false; });
    const b = await page.evaluate(() => { const Q = window.__q, D = window.__ch3.parts.derby, c = window.__ch3; const o = { cards: [] }; let i = 0; for (; i < 20 * 30; i++) { Q.tick(1); if (c.parts.story.open) break; } o.cardAfter = +(i / 30).toFixed(1); for (let k = 0; k < 12 && c.parts.story.open; k++) { o.cards.push(document.getElementById('story-title').textContent + ': ' + document.getElementById('story-text').textContent); Q.tapB = true; Q.tick(10); } o.place = D.me.place; Q.tick(60); o.st = D.stateName; o.word = c.C.act.word; o.step = c.ch3.s.step; o.snd = window.__snd.filter((q) => q[1] === 1.1); return o; });
    console.log(how, JSON.stringify(a), JSON.stringify(b)); await V.shot(page, `line-${how}${M}`);
    V.check(`${how}: cheer shown, sounded, before the card`, a.vis && b.snd.length > 0 && b.cardAfter > 0.5, JSON.stringify([a.vis, b.snd, b.cardAfter])); V.check(`${how}: 6th`, b.place === 6, String(b.place)); V.check(`${how}: kind card, back at the line with TALK`, b.cards.length > 0 && b.st === 'line' && b.word === 'TALK', JSON.stringify(b.cards));
  }
  V.summary(h);
};
