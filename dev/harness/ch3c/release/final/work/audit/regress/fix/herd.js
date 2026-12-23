// Addendum 3: the wild herd wears many coats. On a real load (no seed): 7 wild stallions out at once, every coat
// different (at least 5), spread over the three flats (3, 2 and 2, each by its own weed patch), each shown in its coat.
// Over 3000 rolls every one of the 12 coats is out about equally often (none rarer), and nothing about a stallion's
// senses or speed depends on its coat (the same TUNE for every one). A reload (Replay chapter three reloads the page)
// rolls a new herd. Looking at one (slow, 8 to 24 m, the view on it) makes it your favourite, named in a toast, and it
// is the one that comes to your pile; the lock ring and the catch name its coat, and the one caught keeps its coat.
// node harness.js ch3c/part5/herd.js [--mobile]
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part5/lib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const herds = [];
  for (let k = 0; k < 3; k++) {
    await L.gotoWV(page, h, L.seed5('catch', { ...{ grapes: 3 }, talked: [...L.TALKED, 'tip-tame'] }));
    await L.dive(page, 'snorkel');
    herds.push(await page.evaluate(() => {
      const st = window.__ch3.parts.stallion, g = window.__ch3.parts.grapes;
      return st.wild.map((h) => ({ coat: h.coat, home: h.home, vis: h.group.visible || h.visible, x: +h.pos.x.toFixed(1), z: +h.pos.z.toFixed(1), owner: h.owner, patchD: +Math.hypot(h.pos.x - g.patches[h.home].x, h.pos.z - g.patches[h.home].z).toFixed(1) }));
    }));
  }
  console.log(JSON.stringify(herds.map((hh) => hh.map((x) => x.coat + '@' + x.home + ':' + x.patchD))));
  await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, parts = B.parts, st = parts.stallion, g = parts.grapes, sn = parts.sneak, V = B.V;
    const out = {};
    // the even roll
    const freq = {}; for (const c of Object.keys(st.COAT_LABEL)) freq[c] = 0;
    for (let i = 0; i < 3000; i++) { st.reroll(i * 7 + 1); for (const h of st.wild) freq[h.coat]++; }
    out.freq = freq;
    st.reroll(4242);
    // per-coat tuning? (the herd's TUNE and the sneak's TUNE are shared; no per-stallion senses)
    out.perCoat = st.wild.some((h) => h.tune || h.senses || h.speedK);
    // pick a favourite: the one farthest from band B's patch... any one: look at it slowly from 14 m
    const fav = st.wild.find((h) => h.home === 1) || st.wild[0];
    out.favCoat = fav.coat; out.favLabel = st.label(fav.coat);
    let T = 0;
    while (st.fav !== fav && T < 6) {
      const p = new V(fav.pos.x + 14, Math.max(fav.pos.y, -1.2), fav.pos.z); P.pos.copy(p); P.vel.set(0, 0, 0); P.air = 30;
      B.aim(fav.pos, 1); d.step(1 / 30); B.t += 1 / 30; T += 1 / 30;
    }
    out.favAfter = +T.toFixed(1); out.isFav = st.fav === fav;
    out.toasts = [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent);
    // drop at patch B (in the weed): the favourite comes, wherever it was
    const W = g.patches[1];
    let dx = -126 - W.x, dz = 16 - W.z; const n = Math.hypot(dx, dz); dx /= n; dz /= n;
    let e = 0; while (d.world.weedDensity(W.x + dx * e, W.z + dz * e) >= 0.5 && e < 15) e += 0.25;
    const Q = new V(W.x + dx * (e - 1), -0.35, W.z + dz * (e - 1));
    for (let i = 0; i < 10; i++) { P.pos.copy(Q); P.vel.set(0, 0, 0); B.tick(); }
    for (let k = 0; k < 3; k++) { B.press('b'); B.wait(0.3); }
    T = 0; while (!(sn.visit && sn.visit.state === 'graze') && T < 20) { P.pos.copy(Q); P.vel.set(0, 0, 0); P.air = 30; B.tick(); T += 1 / 30; }
    out.visitor = sn.visit && sn.visit.h.coat;
    // the lock ring's name, in reach (we're hidden: it's ~2.8 m)
    for (let i = 0; i < 6; i++) { P.pos.copy(Q); P.vel.set(0, 0, 0); B.aim(sn.visit.h.pos, 1); B.tick(); }
    const lk = document.querySelector('.lock, #lock, [class*="lock"]');
    out.ringName = [...document.querySelectorAll('#hud *')].filter((el) => el.children.length === 0 && el.textContent === out.favLabel && el.offsetParent !== null).length;
    const c0 = sn.caught; B.press('a'); B.wait(0.7);
    out.caught = sn.caught > c0; out.caughtCoat = sn.last && sn.last.coat; out.caughtH = sn.last && sn.last.h === fav;
    out.toasts2 = [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent);
    out.modelCoat = fav.s.color || fav.s.coat || null;
    return out;
  });
  console.log(JSON.stringify(r));
  for (const [i, hh] of herds.entries()) {
    const coats = new Set(hh.map((x) => x.coat)), bands = [0, 1, 2].map((b) => hh.filter((x) => x.home === b).length);
    L.check(`load ${i + 1}: 7 wild out at once, ${coats.size} different coats, spread over the 3 flats (${bands})`, hh.length === 7 && coats.size >= 5 && coats.size === 7 && bands.every((n) => n >= 2) && hh.every((x) => x.vis && !x.owner), JSON.stringify(hh.map((x) => x.coat)));
    L.check(`load ${i + 1}: each roams by its own patch`, hh.every((x) => x.patchD < 40), JSON.stringify(hh.map((x) => x.patchD)));
  }
  const sig = herds.map((hh) => hh.map((x) => x.coat).join(','));
  L.check('every load (and so every replay) rolls a new herd', new Set(sig).size === 3, JSON.stringify(sig));
  const fv = Object.values(r.freq), mean = 3000 * 7 / 12;
  L.check('over 3000 rolls every coat is out about equally often (none rarer)', fv.length === 12 && fv.every((x) => Math.abs(x - mean) / mean < 0.08), JSON.stringify(r.freq));
  L.check('no coat has senses or speed of its own', r.perCoat === false);
  L.check(`looking at one slowly makes it the favourite, named in a toast ("${r.favLabel}")`, r.isFav && r.toasts.some((t) => t.includes(r.favLabel) && /tide stallion/.test(t)), JSON.stringify({ after: r.favAfter, toasts: r.toasts }));
  L.check('the favourite is the one that comes to the pile', r.visitor === r.favCoat, `${r.visitor} vs ${r.favCoat}`);
  L.check('the lock ring names its coat', r.ringName >= 1, `${r.ringName}`);
  L.check('caught: the favourite, its coat named at the catch, and it keeps its coat', r.caught && r.caughtH && r.caughtCoat === r.favCoat && r.toasts2.some((t) => /On its back!/.test(t) && t.includes(r.favLabel)), JSON.stringify(r.toasts2));
  L.summary(h);
};
