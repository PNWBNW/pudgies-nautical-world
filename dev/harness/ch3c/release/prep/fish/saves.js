// Old saves, and the other two maps. Run it on the base first, then here: the Reef's and the Rime Coast's saves (as
// loaded and saved again, after a catch, and after a replay) and their creatures' order must come out byte for byte the same.
const L = require('./lib.js'); const fs = require('fs'); const path = require('path');
const KEY = 'deep-breath-v1', OUT = path.join(__dirname, 'logs', 'saves-base.json');
module.exports = async (page, h) => {
  const got = {}, asked = []; page.on('request', (r) => asked.push(r.url()));
  const old = L.seed7(); Object.assign(old, { score: 4321, shells: 12, bait: 3, counts: { pipkin: 14, zebra: 2, krill: 9, sergeant: 21, turtle: 2, lemon: 1, wvsquid: 3 }, records: { pipkin: 61, zebra: 300, krill: 4, sergeant: 150, lemon: 9000, wvsquid: 800 }, firstDepth: { pipkin: 3, zebra: 9, krill: 4, sergeant: 2, turtle: 3, lemon: 3, wvsquid: 2 }, seen: { pipkin: true, sergeant: true, lemon: false } });
  const load = async (map, save) => { asked.length = 0; await L.seed(page, h, save, map); await page.goto(h.url); await page.waitForFunction(() => window.__dive, null, { timeout: 90000 }); };
  // (a replay loads the page again: wait till it is up)
  const settled = async () => { for (let k = 0; k < 40; k++) { try { await page.waitForTimeout(500); if (await page.evaluate(() => !!window.__dive && document.readyState === 'complete' && performance.now() > 1500 && !window.__old)) return; } catch (_) { /* loading */ } } };
  const raw = () => page.evaluate((k) => localStorage.getItem(k), KEY);
  for (const map of ['reef', 'rime']) {
    await load(map, old);
    got[map] = { species: await page.evaluate(() => window.__dive.SPECIES.map((s) => [s.id, s.index])) };
    await page.evaluate(() => window.__dive.save()); got[map].saved = await raw();
    await page.evaluate(() => { const d = window.__dive; d.G.counts[d.SPECIES[1].id]++; d.save(); }); got[map].more = await raw();
    got[map].files = [...new Set(asked.map((u) => u.replace(/^.*?\/\/[^/]+/, '').split('?')[0]))].sort();
    await load(map, null); await page.evaluate(() => window.__dive.save()); got[map].fresh = await raw();
    for (const n of [1, 2]) { await load(map, old); await page.evaluate((n) => { window.__old = 1; try { window.__dive.replayChapter(n); } catch (e) { window.__e = String(e); } }, n).catch(() => {}); await settled(); got[map]['replay' + n] = (await raw()).replace(/"(replay|started|at|t)[A-Za-z]*":\d{10,}/g, ''); }
  }
  await load('reef', old);
  got.all = await page.evaluate(() => window.__dive.ALL_SPECIES.map((s) => s.id));
  if (!L.SEA) { fs.writeFileSync(OUT, JSON.stringify(got)); console.log('base numbers kept'); L.summary(h); return; }
  const base = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  for (const map of ['reef', 'rime']) for (const k of ['species', 'saved', 'more', 'fresh', 'replay1', 'replay2', 'files']) L.check(`${map}: ${k} the same as the base, to the byte`, JSON.stringify(got[map][k]) === JSON.stringify(base[map][k]), JSON.stringify(got[map][k]) === JSON.stringify(base[map][k]) ? `${JSON.stringify(got[map][k]).length} bytes` : `\n  base ${JSON.stringify(base[map][k]).slice(0, 700)}\n  here ${JSON.stringify(got[map][k]).slice(0, 700)}`);
  L.check('every species keeps its place; the two new ones come last', got.all.slice(0, base.all.length).join() === base.all.join() && got.all.slice(base.all.length).join() === 'skipper,flutter', got.all.slice(-4).join());
  L.check('nothing of Waterville\'s fetched on the other maps', !got.reef.files.concat(got.rime.files).some((f) => /wv(fish|shoals)/.test(f)), '');
  // Waterville: an old save's nine, untouched
  await load('waterville', old); await page.evaluate(() => window.__dive.save());
  const s = JSON.parse(await raw());
  const same = (k) => Object.entries(old[k]).every(([id, v]) => s[k][id] === v);
  L.check('Waterville: an old save loads with every old count, record, depth and seen mark', ['counts', 'records', 'firstDepth', 'seen'].every(same) && s.score === old.score && s.shells === 12 && s.bait === 3, JSON.stringify(s.counts));
  L.check('and the new two start at nothing', !s.counts.skipper && !s.counts.flutter, '');
  // caught here, carried through the other maps
  await page.evaluate(() => { const d = window.__dive; d.G.counts.skipper = 4; d.G.records.skipper = 333; d.G.firstDepth.skipper = 1; d.save(); }); const s2 = await raw();
  await load('reef', s2); await page.evaluate(() => window.__dive.save()); const s3 = JSON.parse(await raw());
  L.check('caught in Waterville, still in the save after a visit to the reef', s3.counts.skipper === 4 && s3.records.skipper === 333 && s3.counts.flutter === undefined, JSON.stringify(s3.counts).slice(-80));
  await load('waterville', old); await page.evaluate(() => { window.__old = 1; try { window.__dive.replayChapter(3); } catch (_) { /* reload */ } }).catch(() => {}); await settled();
  const s4 = JSON.parse(await raw()); L.check('replaying chapter three empties all eleven, and only them', s4.counts.pipkin === 14 && !s4.counts.sergeant && !s4.counts.skipper, JSON.stringify(s4.counts));
  L.summary(h);
};
