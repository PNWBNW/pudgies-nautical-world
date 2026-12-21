// verify2: the fish lock ring while you hide and creep (the design: within 3.5 m "the lock ring (the one fish get)
// settles on it, and DASH throws you onto its back"). A child cannot tell a fish's ring from the stallion's. For each
// patch and 6 lips: hidden at the top of the weed 5 m from the grazing stallion, facing it, waiting 6 s then creeping in
// at 40% until the stallion's own ring shows. Counted: frames where a ring shows that is NOT the stallion's (a fish lock).
// Then once per patch: DASH on such a fish ring -> what happens to the stallion?
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed('catch', { grapes: 6 }));
  await L.dive(page, 'snorkel');
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, v = window.__v, V = v.V, parts = window.__ch3.parts, g = parts.grapes, sn = parts.sneak, C = window.__ch3.C;
    let s = 99; C.rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const place = (x, y, z, yaw = 0, pitch = 0) => { for (let k = 0; k < 8; k++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 30; P.floatUp = false; d.step(1 / 30); } };
    const rows = [];
    for (const pi of [0, 1, 2]) for (const li of [0, 6, 12, 18, 24, 30]) {
      for (let k = 0; k < 100 && sn.visit; k++) v.run(1);
      for (const p of g.piles) if (p) g.clear(p);
      const lip = g.lips[pi][li];
      place(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); g.set(6); for (let k = 0; k < 3; k++) g.drop(P);
      place(lip.x + 60, -0.4, lip.z + 60);
      if (!sn.visit) sn.arriveNow(0.05);
      v.run(18, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1);
      if (!(sn.visit && sn.visit.state === 'graze')) { rows.push({ pi, li, skip: 1 }); continue; }
      const hh = sn.visit.h, name = parts.stallion.label(hh.coat);
      let ux = g.patches[pi].x - hh.pos.x, uz = g.patches[pi].z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      P.dived = true;
      place(hh.pos.x + ux * 5.5, -0.35, hh.pos.z + uz * 5.5, Math.atan2(-ux, -uz), -0.1);
      sn.visit.alarm = 0;
      let fish = 0, frames = 0, names = new Set();
      v.run(6, () => { v.steer(hh.pos, 1); v.mY = 0; frames++; if (v.lockShown() && document.getElementById('lockname').textContent !== name) { fish++; names.add(document.getElementById('lockname').textContent); } });
      v.run(12, () => { const vi = sn.visit; if (!vi || vi.state !== 'graze') return true; v.steer(hh.pos); v.mY = 0.4; frames++; const shown = v.lockShown(), nm = document.getElementById('lockname').textContent; if (shown && nm !== name) { fish++; names.add(nm); } if (shown && nm === name) return true; });
      rows.push({ pi, li, frames, fish, names: [...names] });
    }
    // DASH on a fish ring: hidden 5.5 m off, wait for a fish ring (up to 20 s), tap
    const dashes = [];
    for (const pi of [0, 1, 2]) {
      for (let k = 0; k < 100 && sn.visit; k++) v.run(1);
      for (const p of g.piles) if (p) g.clear(p);
      const lip = g.lips[pi][0];
      place(lip.x - lip.dx * 0.6, -0.4, lip.z - lip.dz * 0.6); g.set(6); for (let k = 0; k < 3; k++) g.drop(P);
      place(lip.x + 60, -0.4, lip.z + 60);
      if (!sn.visit) sn.arriveNow(0.05);
      v.run(18, () => sn.visit && sn.visit.state === 'graze' && sn.visit.t > 1);
      if (!sn.visit) { dashes.push({ pi, skip: 1 }); continue; }
      const hh = sn.visit.h, name = parts.stallion.label(hh.coat);
      let ux = g.patches[pi].x - hh.pos.x, uz = g.patches[pi].z - hh.pos.z; const un = Math.hypot(ux, uz); ux /= un; uz /= un;
      place(hh.pos.x + ux * 5.5, -0.35, hh.pos.z + uz * 5.5, Math.atan2(-ux, -uz), -0.1);
      sn.visit.alarm = 0;
      const b0 = sn.bolts; let res = 'no fish ring in 20 s';
      v.run(20, () => { if (!sn.visit || sn.visit.state !== 'graze') { res = 'left'; return true; } v.steer(hh.pos, 1); v.mY = 0; if (v.lockShown() && document.getElementById('lockname').textContent !== name) { const fishName = document.getElementById('lockname').textContent; v.tapA(); v.run(1.2); res = { fishName, bolted: sn.bolts > b0, why: (sn.log.filter((e) => e.ev === 'bolt').pop() || {}).why, toast: [...document.querySelectorAll('#toasts > *')].map((t) => t.textContent).pop() }; return true; } });
      dashes.push({ pi, res });
    }
    return { rows, dashes };
  });
  for (const x of r.rows) console.log(JSON.stringify(x));
  console.log(JSON.stringify(r.dashes));
  const withFish = r.rows.filter((x) => x.fish > 0);
  L.check('no fish ring shows while hiding and creeping to a grazing stallion', withFish.length === 0, `${withFish.length} of ${r.rows.length} approaches: ${JSON.stringify(withFish)}`);
  L.check('a DASH while hiding never startles it unless aimed at it', r.dashes.every((x) => x.skip || typeof x.res === 'string' || !x.res.bolted), JSON.stringify(r.dashes));
  L.summary(h);
};
