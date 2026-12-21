// Part 1 exit: tap advances; no Skip on a first view; the grant comes once, at panel 13; the end once; the player stores
// nothing (localStorage and sessionStorage byte-identical before and after); taps under 250 ms apart count once; a tap
// while the words are popping finishes the panel instead of moving on. Run with --mobile (real touch taps, sideways).
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  const W = +(process.env.W || 844), H = +(process.env.H || 390);
  await L.openTitle(page, h, { w: W, hh: H });
  const before = await L.storage(page);
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).filter((u) => /stills|blubberbay/.test(u)));
  check(loaded.length === 0, 'a normal load (no ?stills) never fetches stills.js or blubberbay.js', JSON.stringify(loaded));
  const n = await L.play(page, { skippable: false });
  await L.waitIndex(page, 0);
  const tapAt = () => (h.context._options && h.context._options.hasTouch !== false ? page.touchscreen.tap(W / 2, H / 2) : page.mouse.click(W / 2, H / 2));
  let st = await L.state(page);
  check(st.open && st.playing, 'overlay up, playing');
  check(!st.skip, 'no Skip on a first view');
  // Esc does nothing when Skip is not allowed
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  st = await L.state(page); check(st.index === 0 && st.playing, 'Esc ignored without Skip', JSON.stringify({ i: st.index }));
  const B = await page.evaluate(async () => (await import('/js/blubberbay.js')).BLUBBER_BAY.map((p) => ({ caps: p.words ? p.words.filter((w) => w.cap).length : 0, says: p.words ? p.words.filter((w) => !w.cap).length : 0, grant: !!p.grant })));
  let doubleTapOK = null, finishOK = null, grantSeen = 0;
  for (let i = 0; i < n; i++) {
    await L.waitIndex(page, i);
    if (i === 1) {   // a tap right as the panel opens: its words come out at once, the panel stays
      await page.waitForTimeout(350);
      await tapAt(); await page.waitForTimeout(120);
      st = await L.state(page);
      finishOK = st.index === 1 && st.bubbles === B[1].says;
      check(finishOK, 'a tap while words pop finishes the panel, no advance', JSON.stringify({ i: st.index, bubbles: st.bubbles, want: B[1].says }));
      await page.waitForTimeout(300);
      // two taps 100 ms apart: one advance only
      await tapAt(); await page.waitForTimeout(100); await tapAt(); await page.waitForTimeout(250);
      st = await L.state(page);
      doubleTapOK = st.index === 2;
      check(doubleTapOK, 'two taps 100 ms apart advance once', JSON.stringify({ i: st.index }));
      i = 1; continue;
    }
    // let the words finish popping on their own, then one tap moves on
    await page.waitForFunction(() => document.querySelector('#stills .st-hint').style.opacity !== '0', null, { timeout: 9000 }).catch(() => {});
    await page.waitForTimeout(200);
    st = await L.state(page);
    if (B[i].caps) check(st.cap.length > 0, `panel ${i + 1}: caption shown`, JSON.stringify(st.cap));
    if (B[i].says) check(st.bubbles === B[i].says, `panel ${i + 1}: ${B[i].says} bubble(s)`, JSON.stringify({ got: st.bubbles }));
    check(!st.skip, `panel ${i + 1}: no Skip`);
    if (i === 12) { grantSeen = st.T.grants.length; check(st.T.grants.length === 1 && st.T.grants[0].i === 12 && st.T.grants[0].showing === 12, 'grant once, as panel 13 shows', JSON.stringify(st.T.grants)); }
    if (i < 12) check(st.T.grants.length === 0, `panel ${i + 1}: no grant yet`);
    check(st.T.done.length === 0, `panel ${i + 1}: not done yet`);
    await page.waitForTimeout(250);
    await tapAt();
    await page.waitForTimeout(260);
  }
  await page.waitForTimeout(500);
  st = await L.state(page);
  check(!st.playing && !st.open, 'overlay gone after the last panel');
  check(st.T.done.length === 1, 'onDone once, on the tap after panel 16 (not before: see each panel above)', JSON.stringify(st.T.done));
  check(st.T.grants.length === 1, 'grant still once', JSON.stringify(st.T.grants));
  check(st.T.result && st.T.result.done === true, 'play() resolved done', JSON.stringify(st.T.result));
  // stop() mid-scene: no grant, no onDone, resolves stopped
  await L.play(page, { skippable: false }); await L.waitIndex(page, 0);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(270); await page.evaluate(() => window.__S.tap()); await page.waitForTimeout(270); }
  await page.evaluate(() => window.__S.stop()); await page.waitForTimeout(100);
  st = await L.state(page);
  check(!st.open && st.T.grants.length === 0 && st.T.done.length === 0 && st.T.result && st.T.result.stopped, 'stop() before 13: no grant, no onDone, resolves stopped', JSON.stringify(st.T));
  const after = await L.storage(page);
  check(before === after, 'localStorage and sessionStorage byte-identical', before === after ? '' : before + ' vs ' + after);
  const idb = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).length : 0));
  check(idb === 0, 'no IndexedDB', String(idb));
  const errs = L.errors(h); check(errs.length === 0, 'page errors: 0', errs.slice(0, 3).join(' | '));
  L.done('STILLS-PLAY');
};
