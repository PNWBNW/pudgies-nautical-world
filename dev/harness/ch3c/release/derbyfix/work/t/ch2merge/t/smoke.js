// prep smoke: the Rime Coast with whatever chapter-two parts the copy has. EXPECT=none|all
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  const expect = process.env.EXPECT || 'none';
  let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(800);
  const t = await page.evaluate(() => ({ map: __dive.mapId, parts: __dive.story.parts, sub: document.querySelector('[data-map=rime] .msub').textContent,
    q: getComputedStyle(document.getElementById('quest')).display, hudHidden: document.getElementById('hud').classList.contains('hidden') }));
  console.log('title', JSON.stringify(t));
  ok(t.map === 'rime', 'on the Rime');
  if (expect === 'none') ok(!t.parts.pups && !t.parts.story && !t.parts.clam && t.sub === 'Chapter two · early look, pups coming soon', 'no parts: early look subtitle');
  else if (expect === 'stub') ok(!t.parts.pups && t.parts.story && t.parts.clam && t.sub === 'Chapter two', 'story+clam, stub pups, subtitle Chapter two');
  else ok(t.parts.pups && t.parts.story && t.parts.clam && t.sub === 'Chapter two', 'all parts loaded, subtitle Chapter two');
  await page.evaluate(() => __dive.startDive()); await page.waitForTimeout(600);
  const d = await page.evaluate(() => ({ card: !document.getElementById('story').classList.contains('hidden'), title: document.getElementById('story-title').textContent,
    q: getComputedStyle(document.getElementById('quest')).display, qcls: document.getElementById('quest').className, ghost: getComputedStyle(document.getElementById('story-ghost')).display,
    save: JSON.parse(localStorage.getItem('deep-breath-v1')), pupsN: (__dive.pups && __dive.pups.list || []).length, hold: __dive.story.hold(), stub: !!(__dive.pups && __dive.pups.stub) }));
  console.log('dive', JSON.stringify({ ...d, save: { ch2: d.save.ch2, relics: d.save.relics, ch2clam: d.save.ch2clam } }));
  ok(d.ghost === 'none', 'no ghost button on the Rime');
  if (expect === 'none') {
    ok(d.card && /early look/.test(d.title), 'early-look card');
    ok(d.q === 'none', '? hidden without the story');
    ok(!('ch2' in d.save), 'save untouched (no ch2) without parts');
    ok(d.pupsN === 0, 'no pups in the water');
  } else {
    ok(d.card && /Brinewick/.test(d.title), "Brinewick's card " + d.title);
    ok(d.q !== 'none', '? shows on the Rime with the story');
    ok(d.save.ch2 && d.save.ch2.step === 'clues' && d.save.relics && d.save.ch2clam, 'saved ch2/relics/ch2clam ' + JSON.stringify(d.save.ch2));
    if (expect === 'all') ok(await page.evaluate(() => Number.isFinite(__ch2.pups.stats.intercepted)), 'pups.stats.intercepted for the clam');
    ok(d.pupsN === 7 && d.stub === (expect === 'stub'), 'seven pups, stub ' + d.stub);
    // '?' re-reads the story
    await page.evaluate(() => document.getElementById('story').classList.add('hidden'));
    await page.locator('#quest').dispatchEvent('pointerdown');
    await page.waitForTimeout(300);
    const rr = await page.evaluate(() => ({ card: !document.getElementById('story').classList.contains('hidden'), title: document.getElementById('story-title').textContent }));
    ok(rr.card && /story/i.test(rr.title), '? re-reads ' + rr.title);
    // win an object -> saved + satchel tab
    await page.evaluate(() => __dive.ch2.win('compass')); await page.waitForTimeout(200);
    const s2 = await page.evaluate(() => ({ held: JSON.parse(localStorage.getItem('deep-breath-v1')).ch2.held, rel: JSON.parse(localStorage.getItem('deep-breath-v1')).relics, pips: document.querySelectorAll('#ch2-pips i.on').length }));
    ok(s2.held.join() === 'compass' && s2.rel.compass && s2.pips === 1, 'win saves, pip lights ' + JSON.stringify(s2));
    await page.evaluate(() => document.getElementById('menu').dispatchEvent(new Event('pointerdown'))).catch(() => {});
    // reload: progress back
    await page.reload(); await page.waitForFunction(() => window.__dive && window.__dive.story); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ held: __dive.story.ch2.s.held, obj: __dive.story.pups.objects.map((o) => o.id + ':' + o.state).join(' ') }));
    ok(r.held.join() === 'compass', 'reload keeps the compass ' + JSON.stringify(r));
    // replay chapter two
    await page.evaluate(() => { __dive.startDive(); __dive.story.ch2.reset(); }); await page.waitForTimeout(200);
    const rs = await page.evaluate(() => ({ held: __dive.story.ch2.s.held.length, relic: !!__dive.story.ch2.relics.compass, withPups: __dive.story.pups.objects.filter((o) => o.state !== 'won').length }));
    ok(rs.held === 0 && rs.relic && rs.withPups === 4, 'reset: pups have all four, relic kept ' + JSON.stringify(rs));
  }
  if (expect !== 'none') {   // Main menu: end() puts '?' away
    const e = await page.evaluate(() => { __dive.story.end(); return getComputedStyle(document.getElementById('quest')).display; });
    ok(e === 'none', 'end(): ? hidden again ' + e);
    await page.evaluate(() => __dive.story.begin());
  }
  // hold-still hook: fake a tray
  const hold = await page.evaluate(async () => { const st = __dive.story, h0 = st.hold, P = __dive.P; const run = (on) => { st.hold = () => on; P.vel.set(3, 0, 0); for (let i = 0; i < 6; i++) __dive.step(1 / 30); return P.vel.length(); }; const a = run(false), b = run(true); st.hold = h0; return [a, b]; });
  ok(hold[1] < hold[0] * 0.7, 'hold() slows the penguin to a hover ' + hold.map((x) => x.toFixed(2)).join(' -> '));
  const errs = h.log.filter((l) => /pageerror|\[error\]/.test(l));
  ok(errs.length === 0, 'errors: ' + errs.length + ' ' + errs.slice(0, 3).join(' | '));
  console.log(fails ? 'SMOKE: ' + fails + ' FAILED' : 'SMOKE: ALL PASS');
};
