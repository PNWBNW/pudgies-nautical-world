// probe: why BUBBLE reads TALK at the stall front after riding home
const L = require('./vlib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('rideback', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }, L.STAL('Pickle', 'plum', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page);
  const r = await page.evaluate(() => {
    const d = window.__dive, P = d.P, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = B.V, wb = C.L.wetBarn, J = p.care.jobPoint;
    const tick = (n = 1) => { for (let i = 0; i < n; i++) B.tick(); };
    R.place('near'); R.h.pos.set(wb.door.x - 20, -0.85, wb.door.z); R.h.yaw = Math.PI / 2; R.mount(null, { seated: true }); tick(3);
    B.bot = true; B.thr = 1; let t = 0; while (R.mounted && t < 12) { tick(); t += 1 / 30; } B.bot = false;
    const out = { afterDoor: { open: p.story.open, title: document.getElementById('story-title').textContent } };
    if (p.story.open) { tick(45); p.story.hide(); }
    B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1.0, 20, 0.3); B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.3); B.swim(J, 0.6, 0.35, 20, 0.3);
    const dump = (tag) => ({ tag, mode: R.mode, inStall: R.inStall, open: p.story.open, word: C.act.word, P: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(2)), dJ: +P.pos.distanceTo(J).toFixed(2), rows: C.act.rows.filter((r) => r._d != null).map((r) => [r.id, +r._d.toFixed(2)]) });
    out.a = dump('arrived');
    for (let i = 0; i < 300 && R.mode !== 'stall'; i++) tick();
    out.b = dump('stall');
    tick(30); out.c = dump('+1s');
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
};
