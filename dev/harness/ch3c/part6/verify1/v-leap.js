// The doc's riding "Jump": at the surface, a gallop with the view tilted up leaps a wave; the rider stays seated through
// it and lands with a splash. Also: a gallop at the top without tilting does not leap (no accidental leaps).
// node harness.js ch3c/part6/verify1/v-leap.js [--mobile]
const L = require('./vlib.js');
module.exports = async (page, h) => {
  if (!process.argv.includes('--mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed6('derby', { talked: ['hello', 'hattie', 'dusty', 'saddled'] }, L.STAL('Pebble', 'coral', 1)));
  await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, L.installThumbs);
  const r = await page.evaluate(() => {
    const c = window.__ch3, R = c.parts.ride, d = window.__dive, B = window.__b, T = window.__T, st = d.input.state, P = d.P;
    const go = (tilt) => { if (R.mounted) R.dismount(); R.place('near'); R.h.pos.set(-150, -0.85, -150); R.h.yaw = 0; R.mount(null, { seated: true }); T.on = true; T.my = 1; T.ly = 0; for (let i = 0; i < 60; i++) B.tick(); const n0 = R.log.length; st.a.pressed = true; let maxY = -9, seatErr = 0; for (let i = 0; i < 70; i++) { if (tilt && i > 2) T.ly = 1; B.tick(); maxY = Math.max(maxY, R.h.pos.y); } T.ly = 0; T.my = 0; T.on = false; const ev = R.log.slice(n0).map((l) => l.ev); return { ev, maxY: +maxY.toFixed(2), riding: R.riding }; };
    return { flat: go(false), up: go(true) };
  });
  console.log(JSON.stringify(r));
  L.check('gallop + tilt up at the top: a leap and a splash, still riding', r.up.ev.includes('leap') && r.up.ev.includes('splash') && r.up.maxY > 0 && r.up.riding, JSON.stringify(r.up));
  L.check('gallop without tilting: no leap', !r.flat.ev.includes('leap'), JSON.stringify(r.flat));
  L.summary(h);
};
