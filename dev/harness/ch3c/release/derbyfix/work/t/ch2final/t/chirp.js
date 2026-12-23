// merge check: one voice for the pups. From ~44 m the story asks the pups to call (pups.call -> audio.synth), nothing
// else makes a second AudioContext, and mute silences it.
module.exports = async (page, h) => {
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  await page.addInitScript(() => { const AC = window.AudioContext; let n = 0; window.__acN = () => n; window.AudioContext = function (...a) { n++; return new AC(...a); }; window.AudioContext.prototype = AC.prototype; });
  await require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js').gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 });
  await page.click('#start'); await page.waitForTimeout(800);
  const setup = await page.evaluate(() => {
    const d = window.__dive, a = d.audio; window.__tones = 0;
    const t0 = a.synth.tone, n0 = a.synth.noise; a.synth.tone = (o) => { window.__tones++; window.__lastVol = o.vol; return t0(o); }; a.synth.noise = (o) => { window.__tones++; return n0(o); };
    d.setOutfit?.('scuba'); d.P.outfit = 'scuba';
    document.querySelectorAll('#story, .ch2-card').forEach((e) => e.classList.add('hidden')); d.G.paused = false;
    return { ac: window.__acN() };
  });
  // hold the diver ~44 m from the nearest pup (re-placed every 100 ms in open water)
  const sample = async (D, secs) => page.evaluate(async ([D, secs]) => {
    const d = window.__dive, P = d.P, pups = d.story.pups, w = d.world, st = d.story.story2;
    const c0 = st.chirps, t0 = window.__tones, g0 = d.G.time; const ds = [];
    const end = performance.now() + secs * 1000;
    while (performance.now() < end) {
      d.G.paused = false;
      const list = pups.list; let best = null, bd = 1e9;
      for (const p of list) { const q = p.pos.distanceTo(P.pos); if (q < bd) { bd = q; best = p; } }
      if (Math.abs(bd - D) > 2) {
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, x = best.pos.x + Math.cos(a) * D, z = best.pos.z + Math.sin(a) * D, y = Math.min(-3, best.pos.y);
          if (w.solids.dist(x, y, z) > 2 && y > (w.groundTop ? w.groundTop(x, z, 0.6) : -999) + 1) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); break; } }
      }
      P.air = 300; ds.push(pups.near(P));
      await new Promise((r) => setTimeout(r, 100));
    }
    ds.sort((a, b) => a - b);
    return { chirps: st.chirps - c0, tones: window.__tones - t0, dMed: +ds[ds.length >> 1].toFixed(1), lastVol: window.__lastVol, calls: pups.stats.calls || 0, game: +(d.G.time - g0).toFixed(1) };
  }, [D, secs]);
  const far = await sample(44, 40);
  console.log('far', JSON.stringify(far));
  ok(far.dMed > 40 && far.dMed < 46, 'held about 44 m from the nearest pup (median ' + far.dMed + ' m)');
  ok(far.chirps >= Math.max(1, Math.floor(far.game / 6)) && far.tones >= 2 && far.calls === far.chirps, 'the pups are heard from ~44 m: story asked ' + far.chirps + ', pups called ' + far.calls + ', tones ' + far.tones + ' in ' + far.game + ' s of game time');
  const out = await sample(60, 6);
  console.log('out', JSON.stringify(out));
  ok(out.chirps === 0, 'nothing from 60 m');
  await page.evaluate(() => window.__dive.audio.setMuted(true));
  const mut = await sample(30, 6);
  console.log('muted', JSON.stringify(mut));
  ok(mut.chirps > 0 && (await page.evaluate(() => window.__dive.story.pups.stats.calls)) === far.calls, 'muted: the story does not ask the pups to call');
  const ac = await page.evaluate(() => window.__acN());
  ok(ac <= 1, 'one AudioContext in all (' + ac + ')');
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  ok(errs.length === 0, 'errors: ' + errs.length + ' ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? `CHIRP: ${fails} FAILED` : 'CHIRP: ALL PASS');
};
