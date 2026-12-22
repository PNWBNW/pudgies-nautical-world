// old saves on all three maps, base and sea: raw bytes written to logs, compared by cmp-saves.js. Console clean.
const L = require('./lib.js'), fs = require('fs'), path = require('path');
module.exports = async (page, h) => {
  const got = { errs: [] };
  const old = L.ch2Done({ score: 4321, shells: 12, bait: 3, counts: { pipkin: 14, krill: 9 }, records: { pipkin: 61, krill: 4 }, firstDepth: { pipkin: 3, krill: 4 }, seen: { pipkin: true, krill: false } });
  const older = L.ch2Done({ counts: { pipkin: 14 }, records: { pipkin: 61 } });          // before the journal had seen / firstDepth
  const bare = { story: { step: 5, done: true }, ch2: { done: true, step: 'done' } };    // no counts at all
  const nine = { ...old, counts: { ...old.counts, sergeant: 21, boxfish: 4, needle: 1, parrot: 2, prickle: 1, turtle: 2, wvsquid: 3 }, records: { ...old.records, sergeant: 39, wvsquid: 800 } };
  const bad = { ...old, counts: 'x', records: null, seen: 7 };
  for (const [sn, s] of Object.entries({ old, older, bare, nine, bad })) for (const map of ['reef', 'rime', 'waterville']) {
    await L.goto(page, h, s, map); const k = sn + ':' + map; got[k] = { id: await page.evaluate(() => [...document.querySelectorAll('.map-card.on, .map-card[aria-pressed=true]')].map((e) => e.dataset.map).join()) };
    await page.evaluate(() => window.__dive.save()); got[k].load = await L.raw(page);
    got[k].sp = await page.evaluate(() => window.__dive.SPECIES.map((q) => q.id + ':' + q.index + ':' + q.pts + ':' + q.group + ':' + q.groups).join());
    // a catch, through the game's own catchIt path is module-private: count up as catchIt does, then save
    await L.startDive(page, 'snorkel'); await page.waitForTimeout(500);
    await page.evaluate(() => { const d = window.__dive, q = d.SPECIES[2].id; d.G.counts[q]++; d.G.records[q] = 99; d.G.firstDepth[q] = 2; d.G.seen[q] = false; d.save(); for (let i = 0; i < 60; i++) d.step(1 / 30); d.G.score = 5000; d.save(); });
    got[k].caught = await L.raw(page);
  }
  // replays 1 and 2 pressed from each map; 3 from the reef
  for (const map of ['reef', 'rime']) for (const n of [1, 2, 3]) {
    await L.goto(page, h, nine, map); let e = await page.evaluate((n) => { try { window.__dive.replayChapter(n); return ''; } catch (e) { return String(e); } }, n).catch(() => '');
    await page.waitForTimeout(400); await page.waitForLoadState('load'); await L.ready(page); got['replay' + n + ':' + map] = { e, raw: await L.raw(page) };
  }
  got.all = await page.evaluate(() => window.__dive.ALL_SPECIES.map((q) => q.id).join());
  got.errs = L.errors(h); fs.writeFileSync(path.join(L.OUT, `saves-${L.TAG}.json`), JSON.stringify(got)); console.log('errors', got.errs.length, got.errs.slice(0, 5));
  const w = h.log.filter((l) => /\[warning\]/.test(l) && !/GL Driver|GPU stall/.test(l)); console.log('warnings', w.length, [...new Set(w)].slice(0, 6));
};
