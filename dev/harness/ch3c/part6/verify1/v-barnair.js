// The stall routine on the snorkel, as a first-timer plays it: hop off at the Wet Barn's door (step rideback -> care),
// swim in at a steady pace to the stall front, read the toasts (1.5 s pause after each), FEED, BRUSH (2 s hold), BEDDING.
// Does the air warn? Where is the breathable band? Also: a dawdler (5 s look-around before starting).
// node harness.js ch3c/part6/verify1/v-barnair.js [--mobile]
const L = require('./vlib.js');
async function inPage(dawdle) {
  const d = window.__dive, P = d.P, st = d.input.state, B = window.__b, c = window.__ch3, p = c.parts, C = c.C, R = p.ride, V = P.pos.constructor;
  const wb = C.L.wetBarn, J = p.care.jobPoint, tick = (n = 1) => { for (let i = 0; i < n; i++) B.tick(); };
  const out = { barnY: wb.y, pocket: wb.pocket, J: [J.x, J.y, J.z].map((v) => +v.toFixed(2)), surfJ: d.world.surfaceAt(J), door: wb.door, band: d.TUNE.SURFACE_BAND };
  // ride to the door
  const h = R.h; R.place('near'); h.pos.set(wb.door.x - 20, -0.85, wb.door.z); h.yaw = Math.PI / 2; R.mount(null, { seated: true }); tick(3);
  B.bot = true; B.thr = 1; let t = 0; while (R.mounted && t < 12) { tick(); t += 1 / 30; } B.bot = false;
  if (R.mounted) R.toggle();
  tick(2); out.step = c.ch3.s.step; out.mode = R.mode;
  if (p.story.open) { out.cardAtDoor = document.getElementById('story-title').textContent; tick(60); p.story.hide(); }
  P.air = 30; B.minAir = 99; B.warn = false; B.floats = 0;
  const log = []; const mark = (w) => log.push([w, +B.t.toFixed(1), +P.air.toFixed(1), +P.pos.y.toFixed(2)]);
  mark('door');
  B.swim(new V(wb.door.x - 2, -3.6, wb.door.z), 0.8, 1.0, 20, 0.3);
  B.swim(new V(wb.door.x + 3, -4.0, wb.door.z), 0.8, 1.0, 20, 0.3);
  B.swim(J, 0.6, 0.6, 20, 0.3); mark('at stall');
  for (let i = 0; i < 30 * 10 && R.mode !== 'stall'; i++) tick();
  mark('stallion in');
  if (dawdle) { B.wait(dawdle); mark('looked around'); }
  const press = () => { st.b.pressed = true; st.b.down = true; tick(); st.b.down = false; st.b.released = true; tick(); };
  out.w0 = C.act.word; press(); B.wait(3.4); mark('fed'); B.wait(1.5);
  out.w1 = C.act.word; st.b.pressed = true; st.b.down = true; tick(); let k = 0; while (!p.care.done.brush && k < 120) { st.b.down = true; tick(); k++; } st.b.down = false; st.b.released = true; tick(); mark('brushed'); B.wait(1.5);
  out.w2 = C.act.word; press(); mark('bedded'); B.wait(1.0);
  out.done = { ...p.care.done }; out.card = p.story.open ? document.getElementById('story-title').textContent : null;
  out.log = log; out.minAir = +B.minAir.toFixed(1); out.warn = B.warn; out.floats = B.floats;
  return out;
}
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  const res = [];
  for (const dawdle of [0, 6]) {
    await L.gotoWV(page, h, L.seed6('rideback', { talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }, L.STAL('Pickle', 'plum', 1)));
    await L.dive(page, 'snorkel'); await L.setup(page);
    const r = await L.run(page, inPage, dawdle); res.push(r);
    console.log(JSON.stringify(r));
  }
  L.check('rideback -> care at the door', res[0].step === 'care', res[0].step);
  L.check('the three jobs done by BUBBLE', res.every((r) => r.done.feed && r.done.brush && r.done.bed && r.w0 === 'FEED' && r.w1 === 'BRUSH' && r.w2 === 'BEDDING'), res.map((r) => r.w0 + r.w1 + r.w2).join(' '));
  L.check('snorkel: no air warning in a steady routine', !res[0].warn && res[0].floats === 0, `min air ${res[0].minAir}`);
  L.check('snorkel: no air warning with a 6 s look-around first', !res[1].warn && res[1].floats === 0, `min air ${res[1].minAir}`);
  L.summary(h);
};
