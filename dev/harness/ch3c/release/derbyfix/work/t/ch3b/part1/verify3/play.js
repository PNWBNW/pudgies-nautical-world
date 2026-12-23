// verify3/play.js --mobile: first view (no Skip) over an old completed-ch2 save, real touch taps through all 16 panels.
const L = require('./lib.js');
const fs = require('fs');
const DIR = __dirname + '/shots';
const W = +(process.env.VW || 844), H = +(process.env.VH || 390), TAG = process.env.TAG || `${W}x${H}`;
const DOC = [
  'Back at the Berg, the Shardbearer\'s key is heavy in your satchel.',
  'Glass that holds a sun... You followed his story this far. Follow its light.',
  'The same mark.', 'Click.', 'Nobody has been in here for a very long time.', 'The Shardbearer\'s hat.', '',
  'Note to self: trade Tom Finley the compass. Don\'t forget this time. — X',
  'He never got round to it. You can.',
  'Well, I\'ll be. That\'s X\'s hat. And that, if my one good eye don\'t lie, is my compass.',
  'He promised me this a long, long time back. Always said he\'d bring it round. Looks like you finished his chore for him.',
  'A deal\'s a deal. Can\'t ride where you\'re goin\' without these. Treat that critter kind, now.',
  'Compass traded. Saddle and bridle received.',
  'Head for warm water. There\'s a place called Waterville, where folks ride the rolling shores on seahorses. Tell \'em Tom sent you.',
  'It\'s a little big. It\'ll do.', ''];
const norm = (s) => s.replace(/\u2014/g, '—').replace(/^(BRINEWICK|TOM)\s*/i, '').replace(/\s+/g, ' ').trim();
module.exports = async (page, h) => {
  fs.mkdirSync(DIR, { recursive: true });
  await L.instrument(page);
  await page.setViewportSize({ width: W, height: H });
  await L.seed(page, L.CH2_DONE, 'rime');
  const before = await L.storage(page);
  await page.goto(h.url + '?stills=blubber');
  await page.waitForFunction(() => window.__stillsPlayer && window.__stillsPlayer.index === 0, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  let s = await L.st(page);
  L.check(!s.skip, 'first view: no Skip button', JSON.stringify(s.skip));
  L.check(s.journal === true, 'game loop held still (G.journal) while playing');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  s = await L.st(page);
  L.check(s.idx === 0 && s.playing && s.log.grants.length === 0, 'Esc ignored on first view', JSON.stringify({ idx: s.idx, g: s.log.grants }));
  // draws while playing
  const d0 = await page.evaluate(() => window.__w.draws); await page.waitForTimeout(1500);
  const d1 = await page.evaluate(() => window.__w.draws);
  L.check(d1 - d0 === 0, 'no WebGL draws in 1.5 s while the cutscene plays', `${d1 - d0}`);
  // tap while popping on panel 1 finishes rather than advances
  const seen = [];
  for (let i = 0; i < 16; i++) {
    await page.waitForFunction((i) => window.__stillsPlayer.index === i, i, { timeout: 15000 });
    await page.waitForTimeout(120);
    if (i === 12) { const g = await page.evaluate(() => window.__stills.grants.slice()); L.check(JSON.stringify(g) === '[12]', 'grant fired once as panel 13 shows', JSON.stringify(g)); }
    if (i < 12) { const g = await page.evaluate(() => window.__stills.grants.length); if (g) L.check(false, 'grant before panel 13', `panel ${i + 1}`); }
    if (i === 6) { const a = await page.evaluate(() => window.__w.draws); await page.waitForTimeout(2000); const b = await page.evaluate(() => window.__w.draws); L.check(b - a === 0, 'no WebGL draws over 2 s at panel 7 (loop still)', `${b - a}`); }
    if (i === 1 || i === 9) {   // tap while words still popping (after the 250 ms tap gap, before the 2nd bubble)
      await page.waitForTimeout(400); await L.tapAt(page, W * 0.5, H * 0.5); await page.waitForTimeout(150);
      const t = await L.st(page);
      L.check(t.idx === i, `panel ${i + 1}: tap while words pop does not advance`, `idx ${t.idx}`);
      L.check(t.bubbles.length >= 2, `panel ${i + 1}: tap while popping shows every bubble`, JSON.stringify(t.bubbles));
      await page.waitForTimeout(300);
    } else {
      // let the panel play out (words + motion) before the shot
      await page.waitForTimeout(i === 7 ? 5200 : 3400);
    }
    const t = await L.st(page);
    await page.screenshot({ path: `${DIR}/${TAG}-p${String(i + 1).padStart(2, '0')}.png` });
    const text = norm([t.cap, ...t.bubbles, t.note.join(' ')].filter(Boolean).join(' ').replace(/(BRINEWICK|TOM)/g, ''));
    seen.push(text);
    const want = norm(DOC[i]);
    L.check(text === want, `panel ${i + 1} words match doc`, text === want ? '' : `\n   got  "${text}"\n   want "${want}"`);
    // advance: a double tap 100 ms apart on panel 4 must advance once
    if (i === 3) { await L.tapAt(page, W * 0.3, H * 0.5); await page.waitForTimeout(100); await L.tapAt(page, W * 0.3, H * 0.5); await page.waitForTimeout(500); const u = await L.st(page); L.check(u.idx === 4, 'two taps 100 ms apart advance once', `idx ${u.idx}`); continue; }
    if (i < 15) { await L.tapAt(page, W * 0.6, H * 0.4); }
  }
  let g = await page.evaluate(() => ({ ...window.__stills }));
  L.check(g.done === 0, 'not done before the last tap', JSON.stringify(g));
  await L.tapAt(page, W * 0.6, H * 0.4); await page.waitForTimeout(1200);
  g = await page.evaluate(() => ({ ...window.__stills }));
  L.check(g.done === 1 && g.grants.length === 1, 'done once after last tap, grant once in all', JSON.stringify(g));
  s = await L.st(page);
  L.check(!s.open, 'overlay gone after end');
  const ov = await page.evaluate(() => document.querySelectorAll('#stills').length);
  L.check(ov === 0, 'no #stills left in DOM after end (click catcher gone)', `${ov}`);
  L.check(s.journal === false, 'game loop released after end');
  const d2 = await page.evaluate(() => window.__w.draws); await page.waitForTimeout(1500); const d3 = await page.evaluate(() => window.__w.draws);
  L.check(d3 - d2 > 0, 'WebGL draws again after end', `${d3 - d2}`);
  const after = await L.storage(page);
  L.check(after === before, 'storage byte-identical after the whole play');
  const w = await page.evaluate(() => window.__w);
  L.check(w.writes.length === 0, 'no storage writes at all', JSON.stringify(w.writes.slice(0, 5)));
  L.check(w.idb.length === 0, 'no IndexedDB opened', JSON.stringify(w.idb));
  const mode = await page.evaluate(() => ({ map: window.__dive.mapId, mode: window.__dive.G.mode, url: location.href }));
  L.check(mode.mode !== 'play', 'still on the title after end (no click-through into a dive)', JSON.stringify(mode));
  const errs = L.errors(h);
  L.check(errs.length === 0, 'no console errors / page errors', JSON.stringify(errs.slice(0, 5)));
  L.done('verify3/play ' + TAG);
};
