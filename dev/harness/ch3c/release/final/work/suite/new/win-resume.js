// won, and the page left before Jinx had spoken: the next dive goes on to Jinx and the ending, no second race
const A = require('../../fix1/ch3/lib.js'); const fs = require('fs');
module.exports = async (page, h) => {
  const { check, leg, shot } = A; const ev = (f, a) => page.evaluate(f, a);
  for (const [k, sv] of [['ribbon', 'save-r5-rl.json'], ['ribbon2', 'save-r6-rl.json']]) {
    const s = JSON.parse(fs.readFileSync(`${__dirname}/data/${sv}`)); console.log(k, s.ch3.step, s.ch3.derbyWon, s.ch3.helpedAbe);
    await A.boot(page, h, s); await A.dive(page);
    for (const t of [0.1, 0.6, 1.2]) { await ev((x) => R.wait(x), t); await shot(page, `${k}-t${t}`); }
    const t = await ev(() => R.until(() => __ch3.parts.story.open, 20));
    const c = await ev(() => ({ who: __ch3.parts.story.speaker, title: document.getElementById('story-title').textContent, riding: __ch3.parts.ride.riding, st: __ch3.parts.derby.state().after }));
    check(`${k}: Jinx speaks by himself`, c.who === 'jinx' && t >= 0, { t, ...c }); await ev(() => R.wait(0.6)); await shot(page, `${k}-jinx`);
    const r = await leg(page, 'afterRace'); check(`${k}: the ending card`, r.up, r); await shot(page, `${k}-end`);
    const sv2 = await A.L.read(page); check(`${k}: done, saved`, sv2.ch3.step === 'done' && sv2.ch3.derbyWon, sv2.ch3);
    if (r.up) await page.keyboard.press('Enter'); await ev(() => R.wait(2)); await shot(page, `${k}-after`);
  }
  await A.summary(page, h, 'resume');
};
