// verify2/perf2.js: the busiest Waterville view ON MENDING DAY (all ten folk out, the riders' stallions, your stallion
// in corral #1, glows, pieces): every view of part 3b's perf-waterville sweep plus corral #3 from 8 bearings x 3 radii
// x 3 heights (4 headings x 2 pitches each), carrying a piece with 2 set, and the strand at Saddle Key.
// Budget 600k tris / 260 calls; no shader program built during the sweep.
const L = require('../lib.js');
module.exports = async (page, h) => {
  await page.addInitScript(() => {
    window.__tri = 0; window.__calls = 0;
    const P = WebGL2RenderingContext.prototype;
    const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
    const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
    const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
    const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
    const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  });
  const mobile = process.argv.includes('--mobile');
  if (!mobile) await page.setViewportSize({ width: 844, height: 390 });
  const perFrame = () => page.evaluate(() => new Promise((res) => { requestAnimationFrame(() => { window.__tri = 0; window.__calls = 0; requestAnimationFrame(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }); }));
  await L.gotoWV(page, h, L.seed7());
  await L.dive(page, 'snorkel'); await L.setup(page);
  await page.waitForTimeout(1500);
  const prog0 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  let WT = 0, WC = 0, wtAt = '', wcAt = '';
  const at = async (label, x, y, z) => {
    let wt = 0, wc = 0;
    for (const pitch of [0, -0.5]) for (const yaw of [0, 1.57, 3.14, 4.71]) {
      await page.evaluate(([x, y, z, yaw, pitch]) => { const d = window.__dive, P = d.P; d.input.state.enabled = false; for (let i = 0; i < 40; i++) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch; P.air = 250; d.step(1 / 30); } }, [x, y, z, yaw, pitch]);
      await page.waitForTimeout(80);
      const r = await perFrame();
      wt = Math.max(wt, r.tri); wc = Math.max(wc, r.calls);
    }
    if (wt > WT) { WT = wt; wtAt = label; } if (wc > WC) { WC = wc; wcAt = label; }
    console.log('  ' + label.padEnd(34), 'tri', wt, 'calls', wc);
  };
  const W = await page.evaluate(() => { const w = window.__dive.world.landmarks; return JSON.parse(JSON.stringify({ spawn: w.spawn, pier: w.pier, wetBarn: w.wetBarn, saddleKey: w.saddleKey, blueDip: w.blueDip, marlow: w.marlow, weeds: w.weeds, flats: w.flats, corrals: w.corrals, derby: { arch: w.derby.arch } })); });
  const both = async (label, x, z, under) => { await at(label + ' surface', x, -0.3, z); await at(label + ' under', x, under, z); };
  const cr = W.corrals.find((c) => c.id === 3);
  const ring = async (tag) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (const R of [cr.r - 2, cr.r + 4, cr.r + 12]) for (const y of [-0.3, -2.5, -4.2]) await at(`${tag} b${k} R${R} y${y}`, cr.x + Math.cos(a) * R, y, cr.z + Math.sin(a) * R); } };
  await ring('mend 0');
  await page.evaluate(() => { const m = window.__ch3.parts.mend, B = window.__b; m.pickNow(0); m.plantNow(0); m.pickNow(1); m.plantNow(1); window.__ch3.parts.story.hide?.(); m.pickNow(2); B.tick(); });
  await ring('mend 2 carrying');
  const { spawn, pier, wetBarn: b, saddleKey: k, blueDip: dip } = W;
  await both('spawn', spawn.x, spawn.z, -3);
  await both('pier mid', pier.x, pier.z - 5, -3); await both('pier far end', pier.x1 - 4, pier.z, -3);
  await both('town', W.marlow.x, W.marlow.z - W.marlow.rz - 6, -2.5);
  await at('Wet Barn door', b.door.x - 3, b.door.y, b.door.z); await at('Wet Barn inside', b.x, b.y + 1.5, b.z);
  for (const w of W.weeds) await both('weed ' + w.id, w.x, w.z, -Math.min(w.floor - 1.5, 6));
  for (const f of W.flats) await both('flat ' + f.id, f.x, f.z, -Math.max(f.y - 1.2, 1));
  for (const c of W.corrals) await both('corral ' + c.id, c.x, c.z - c.r - 3, -Math.max(c.y - 1.5, 1.2));
  await both('Saddle Key', k.x, k.z - k.r - 6, -2.5);
  const s = await page.evaluate(() => window.__ch3.parts.mend.strandAt);
  await both('strand', s.x - 3, s.z - 3, -2);
  await both('derby arch', W.derby.arch.x, W.derby.arch.z, -1.5);
  await both('Blue Dip', dip.x, dip.z, -12);
  for (const [n, x, z] of [['W', -165, 0], ['E', 165, 20], ['N', 0, 165], ['S', 20, -165], ['open ranch', -20, -100], ['between corrals', 0, -92]]) await both(n, x, z, -3);
  const prog1 = await page.evaluate(() => window.__dive.renderer.info.programs.length);
  console.log('WORST tri', WT, '@', wtAt, ' calls', WC, '@', wcAt, ' programs', prog0, '->', prog1);
  L.check('busiest mending-day Waterville view within 600k tris', WT <= 600000, `${WT} @ ${wtAt}`);
  L.check('busiest mending-day Waterville view within 260 calls', WC <= 260, `${WC} @ ${wcAt}`);
  L.check('no new shader program during the sweep', prog1 === prog0, `${prog0} -> ${prog1}`);
  L.summary(h);
};
