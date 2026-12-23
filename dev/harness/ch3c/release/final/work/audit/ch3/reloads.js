// Reload the page in the middle of every step and carry on, start to finish. FROM=<k> starts at a part (its save kept).
const A = require('./lib.js'); const fs = require('fs');
module.exports = async (page, h) => {
  const { check, leg } = A; const ev = (f, a) => page.evaluate(f, a); const st = () => ev(() => R.st());
  const stop = async (name, args, at) => { // run a leg until the yield named `at`, then leave it there
    await ev(([n, a]) => { window.__it = R[n](...a); }, [name, args || []]); let r; do { r = await ev(() => { const r = __it.next(); return { done: !!r.done, v: r.value ?? null }; }); if (r.v?.tap) { await page.waitForTimeout(150); await A.tapSel(page, r.v.tap); await page.waitForTimeout(200); } } while (!r.done && r.v !== at); return r; };
  const re = async (name) => { const b = await st(); await A.reload(page); await ev(() => R.wait(1)); const a = await st(); console.log(`-- reload: ${name}\n   before ${JSON.stringify(b)}\n   after  ${JSON.stringify(a)}\n   ? "${await ev(() => __ch3.parts.story.goalText())}"`); await A.shot(page, 'reload-' + name); return [b, a]; };
  const FROM = +(process.env.FROM || 0), file = (k) => `${__dirname}/save-r${k}-${A.TAG}.json`; const keep = async (k) => fs.writeFileSync(file(k), JSON.stringify(await A.L.read(page)));
  if (!FROM) { await A.boot(page, h, A.fresh()); await A.ready(page);
    // closing the page in the opening before the trade: nothing changed; after it: the trade kept, the opening again
    await A.tapSel(page, '#start'); await A.L.waitStills(page); for (let i = 0; i < 12; i++) { await page.mouse.click(400, 200); await page.waitForTimeout(290); } let s = await A.L.read(page); check('opening left early: nothing traded', !s.ch3?.traded, s.ch3); await page.reload(); await A.ready(page);
    const op = await A.opening(page, false); check('opening plays again in full', op.n === 16, String(op.n));
    await stop('arrive', [], 'barn-in'); let [b, a] = await re('arrive-after-hello'); check('arrive kept', a.step === 'arrive' && a.talked.includes('hello'), a.talked);
    let r = await leg(page, 'arrive'); check('arrive: no second hello, Dusty', r.dusty === 'Dusty Reed' && r.step === 'grapes', r);
    await ev(() => { R.want = 2; }); await leg(page, 'grapes'); [b, a] = await re('grapes-two'); check('two grapes kept', a.grapes === 2, a.grapes); r = await leg(page, 'grapes'); check('-> catch', r.step === 'catch', r);
    [b, a] = await re('catch-start'); check('three grapes kept at catch', a.grapes === 3 && a.step === 'catch', a); await stop('catchIt', [], 'stallion-grazes'); [b, a] = await re('catch-grazing'); check('catch again', a.step === 'catch', { grapes: a.grapes }); await keep(1); }
  else { await A.boot(page, h, JSON.parse(fs.readFileSync(file(FROM)))); await A.dive(page); }
  let r, a, b;
  if (FROM <= 1) {
    if ((await st()).grapes < 3) await leg(page, 'grapes'); r = await leg(page, 'catchIt'); if (!r.busy) { await leg(page, 'grapes'); r = await leg(page, 'catchIt'); } check('caught', r.busy, r);
    await stop('tame', [], 'tame-left'); [b, a] = await re('tame-bucking'); check('tame: on foot again, no stallion lost', ['tame', 'catch'].includes(a.step), a);
    if ((await st()).grapes < 3) await leg(page, 'grapes'); r = await leg(page, 'catchIt'); check('caught again', r.busy, r); r = await leg(page, 'tame'); check('names up', r.names.length === 3, r.names);
    [b, a] = await re('names-card'); console.log('  after leaving on the names card', JSON.stringify(a.stal));
    if (!a.stal) { await leg(page, 'grapes'); r = await leg(page, 'catchIt'); if (!r.busy) { await leg(page, 'grapes'); r = await leg(page, 'catchIt'); } r = await leg(page, 'tame'); console.log(JSON.stringify(r)); await A.tapSel(page, '#ch3-name-pick button:nth-child(1)'); await page.waitForTimeout(400); }
    check('rideback', (await st()).step === 'rideback', await st()); await ev(() => R.rideTo(-90, -40, 6, 4)); [b, a] = await re('rideback-mid'); check('rideback: the stallion near', a.stal && a.step === 'rideback', a.ride);
    r = await leg(page, 'rideback'); check('-> care', r.step === 'care', r); await keep(2); }
  if (FROM <= 2) {
    if (FROM < 2) { [b, a] = await re('care-start'); } await stop('care', [], 'care-brush'); [b, a] = await re('care-fed'); r = await leg(page, 'care'); check('care done after a reload half way', r.step === 'mend', r);
    [b, a] = await re('mend-start'); await ev(() => { R.go(-34, -80, 4, 120); R.go(18, -86, 4, 120); for (let i = 0; i < 2; i++) { const m = __ch3.parts.mend; R.piece(m.pieces.findIndex((q) => q.where === 'sand')); R.plant(); R.breathe(); } R.piece(__ch3.parts.mend.pieces.findIndex((q) => q.where === 'sand')); });
    [b, a] = await re('mend-two-planted-one-held'); check('two planted kept', a.mend.mended === 2, a.mend); await keep(3); }
  if (FROM <= 3) {
    await stop('mend', [], 'mend-strand'); [b, a] = await re('mend-strand-held'); check('five kept', a.mend.mended === 5, a.mend); await stop('mend', [], 'supper'); check('supper up', (await st()).open); [b, a] = await re('supper-card'); check('supper card closed by a reload: derby', a.step === 'derby', a); await keep(4); }
  if (FROM <= 4) {
    r = await leg(page, 'toLine'); check('to the line', r.word === 'TALK', r); [b, a] = await re('at-the-line'); r = await leg(page, 'toLine'); await ev(() => { R.press('b'); R.wait(0.4); }); await stop('race', [{ seed: 4 }], 'race-c'); [b, a] = await re('mid-race'); check('mid-race: derby again', a.step === 'derby' && a.derby === 'line', a);
    r = await leg(page, 'toLine'); check('to the line again', r.word === 'TALK', r); await ev(() => { R.press('b'); R.wait(0.4); }); r = await leg(page, 'race', { seed: 6, shots: false }); console.log(JSON.stringify(r)); await stop('afterRace', [], 'card-the-blue-ribbon-1'); await keep(5); [b, a] = await re('ribbon-card'); console.log('SAVE', JSON.stringify((await A.L.read(page)).ch3)); await keep(6); }
  if (FROM <= 6) {
    // won, then left before Jinx came: what now? wait as a player might, then go to the line
    const w = await ev(() => { const o = { t: R.until(() => __ch3.ch3.s.step === 'done' || __ch3.parts.story.open, 60), st: R.st() }; if (o.st.open) R.keep(); return o; }); console.log('waited after the ribbon reload', JSON.stringify(w), await ev(() => __ch3.parts.story.goalText())); await A.shot(page, 'after-ribbon-reload');
    if (w.st.step !== 'done') { r = await leg(page, 'toLine'); console.log(JSON.stringify(r)); await ev(() => { R.press('b'); R.wait(0.4); }); r = await leg(page, 'race', { seed: 8, shots: true }); console.log(JSON.stringify(r)); await stop('afterRace', [], 'card-jinx-tanner-2'); [b, a] = await re('jinx-card'); r = await leg(page, 'toLine'); await ev(() => { R.press('b'); R.wait(0.4); }); r = await leg(page, 'race', { seed: 9, shots: false }); }
    r = await leg(page, 'afterRace'); check('the ending card', r.up, r); await keep(7); await page.reload(); await A.dive(page); const up = await page.waitForFunction(() => __ch3.parts.end.open, null, { timeout: 20000 }).then(() => true, () => false); check('ending unread: shown again on the next dive', up); await A.shot(page, 'ending-after-reload'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); [b, a] = await re('done'); check('ending not shown twice', !(await ev(() => __ch3.parts.end.open))); }
  await A.summary(page, h, 'reloads');
};
