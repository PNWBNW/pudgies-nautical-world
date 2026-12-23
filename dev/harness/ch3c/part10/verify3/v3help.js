// verify3: in a harder derby you can still get to Abe first and HELP; the story's choice (helpedAbe) and tries stay.
const V = require('./v3lib.js');
const L = require('../lib.js');
module.exports = async (page, h) => {
  const { check } = V;
  const s = L.seedDone({ helpedAbe: false }); await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page);
  await page.evaluate(() => { const c = window.__ch3; if (c.parts.end.open) c.parts.end.hide(); });
  const outs = [];
  for (const [tier, seed] of [['reef', 1], ['crown', 2]]) {
    const r = await L.raceTier(page, tier, { seed, help: true, react: 0.1, rings: 0.9, gallop: true }, 420, 1);
    outs.push({ tier, by: r.tangle.by, helped: r.helped, place: r.place });
    await page.evaluate(() => { const B = window.__b, c = window.__ch3; for (let i = 0; i < 300; i++) { if (c.parts.story.open) B.press('b'); else B.tick(); } });
  }
  console.log(JSON.stringify(outs));
  check('HELP works in a harder derby (you free Abe at least once, or Jinx got there first)', outs.every((o) => o.by === 'you' || o.by === 'jinx') && outs.some((o) => o.by === 'you'), JSON.stringify(outs));
  const sv = await V.read(page);
  check('the story\'s helpedAbe and tries are untouched by harder derbies', sv.ch3.helpedAbe === false && sv.ch3.tries === 1, JSON.stringify({ h: sv.ch3.helpedAbe, t: sv.ch3.tries }));
  V.summary(h);
};
