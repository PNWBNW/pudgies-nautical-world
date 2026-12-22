const V = require('./v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await V.L.gotoWV(page, h, V.L.seed8());
  await V.L.dive(page, 'snorkel');
  await V.setup(page);
  await V.rideToLine(page);
  await V.talkStart(page);
  for (let k = 0; k < 40; k++) {
    const s = await page.evaluate(() => { const V = window.__v2, D = window.__ch3.parts.derby; for (let i = 0; i < 300; i++) { V.my = 0; V.mx = 0; V.tick(); } const st = D.state(); return { raceT: st.raceT, st: st.state, me: st.prog, tangle: st.tangle, sunny: st.riders.find((r) => r.id === 'sunny'), abe: st.riders.find((r) => r.id === 'abe'), done: st.riders.filter((r) => r.done).map((r) => r.id) }; });
    console.log(JSON.stringify(s));
    if (s.st !== 'race') break;
  }
  const log = await page.evaluate(() => window.__ch3.parts.derby.log.filter((e) => !/ring|wobble|leap/.test(e.ev)));
  console.log(JSON.stringify(log));
};
