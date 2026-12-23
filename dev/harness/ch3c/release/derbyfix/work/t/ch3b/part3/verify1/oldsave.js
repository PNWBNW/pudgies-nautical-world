// Old saves: a REAL save made by the live game after playing chapter two through (old-ch2done.json, from mkold.js),
// a chapter-one-only save, and broken saves. Then Start the journal over on Waterville and on the Rime with the hat.
const fs = require('fs');
const V = require('./vlib.js');
module.exports = async (page, h) => {
  const { check } = V, mob = V.isMobile(h), tag = mob ? '-m' : '';
  const oldRaw = fs.readFileSync(__dirname + '/old-ch2done.json', 'utf8');
  const old = JSON.parse(oldRaw);
  const newKeys = ['ch3', 'ranch', 'look', 'ch3paid'];
  for (const m of ['reef', 'rime']) {
    await V.goto(page, h, oldRaw, m);
    check(`${m}: real old save loads`, (await V.mapId(page)) === m);
    check(`${m}: save untouched on load`, (await V.raw(page)) === oldRaw);
    check(`${m}: no hat, no toggle`, !(await V.hat(page)) && (await page.evaluate(() => document.getElementById('hat-toggle').hidden)));
    check(`${m}: Waterville unlocked`, await page.evaluate(() => !document.querySelector('.map-card[data-map="waterville"]').classList.contains('locked')));
    check(`${m}: replay 3 hidden`, await page.evaluate(() => document.querySelector('#replays .replay[data-ch="3"]').classList.contains('hidden')));
    await V.clickSel(page, '#start', mob); await page.waitForTimeout(1500);
    await V.swim(page, 1000);
    await page.evaluate(() => window.__dive.save());
    const s = await V.read(page);
    check(`${m}: no ch3 keys written`, newKeys.every((k) => !(k in s)), Object.keys(s).join(','));
    const changed = Object.keys(old).filter((k) => !['counts', 'records', 'firstDepth', 'seen', 'score'].includes(k) && JSON.stringify(old[k]) !== JSON.stringify(s[k]) && !(k === 'relics' && JSON.stringify(Object.entries(old[k]).sort()) === JSON.stringify(Object.entries(s[k]).sort())));   // (the live game reorders relics on a Rime write too: basecmp.js)
    check(`${m}: every old key keeps its value (bar fish/score)`, changed.length === 0, changed.join(',') + ' ' + changed.map((k) => JSON.stringify(old[k]) + '->' + JSON.stringify(s[k])).join(' '));
    const lost = Object.keys(old).filter((k) => !(k in s));
    check(`${m}: no key lost`, lost.length === 0, lost.join(','));
    const fishKeys = Object.keys(old.counts).filter((k) => old.counts[k] !== s.counts[k] && k !== undefined);
    check(`${m}: old fish counts kept or grew`, Object.keys(old.counts).every((k) => s.counts[k] >= old.counts[k]));
    const si = await V.satchelInfo(page);
    if (m === 'reef') check('reef: satchel shows the four relics + key, compass not traded', si.tab && si.traded.length === 0 && ['tooth', 'horn', 'lens', 'key'].every((k) => si.items.some((i) => i.startsWith(k + ':'))) && /Brass compass/.test(si.txt), JSON.stringify(si.items));
    else check('rime: satchel compass not traded', si.tab && si.traded.length === 0, JSON.stringify(si.items));
    if (m === 'reef') await page.screenshot({ path: __dirname + `/shots/old-reef-satchel${tag}.png` });
    await V.closeJournal(page);
  }
  // Waterville with the real old save: the cutscene plays, then the trade
  await V.goto(page, h, oldRaw, 'waterville');
  check('WV: real old save on Waterville', (await V.mapId(page)) === 'waterville');
  check('WV: save untouched on load', (await V.raw(page)) === oldRaw);
  await V.clickSel(page, '#start', mob); await V.stillsOn(page);
  check('WV: opening plays for the old save, no Skip', await page.evaluate(() => { const b = document.querySelector('#stills .st-skip'); return window.__dive.stills().index === 0 && (!b || b.hidden); }));
  await V.tapStills(page, mob); await page.waitForTimeout(1500);
  let s = await V.read(page);
  check('WV: traded, seen, relics added (hat saddle bridle), old relics intact', s.ch3?.traded && s.ch3.seenOpening && s.relics.hat && s.relics.saddle && s.relics.bridle && ['compass', 'tooth', 'horn', 'lens', 'key'].every((k) => s.relics[k] === old.relics[k]), JSON.stringify(s.relics));
  check('WV: ch2 byte-identical after the dive', JSON.stringify(s.ch2) === JSON.stringify(old.ch2));
  // ch1-only save on every map (WV must be locked; world falls back)
  const ch1 = JSON.stringify({ outfit: 'scuba', story: { step: 5, done: true, hints: 1 }, score: 50, shells: 2, counts: { puff: 1 } });
  await V.goto(page, h, ch1, 'waterville');
  check('ch1-only + map=waterville: falls back off Waterville', (await V.mapId(page)) !== 'waterville', await V.mapId(page));
  check('ch1-only: WV card locked, says finish chapter two', await page.evaluate(() => { const c = document.querySelector('.map-card[data-map="waterville"]'); return c.classList.contains('locked') && /Finish chapter two to unlock/.test(c.innerText); }));
  check('ch1-only: save untouched', (await V.raw(page)) === ch1);
  // broken / hand-edited saves
  for (const bad of ['{not json', JSON.stringify({ ...old, ch3: 'x', ranch: 5, look: null, relics: { ...old.relics, hat: 'yes' } }), JSON.stringify({ ...old, ch3: { step: 'zzz', grapes: 99, talked: 'a', traded: 1 } })]) {
    await V.goto(page, h, bad, 'waterville');
    check('odd save loads to the title: ' + bad.slice(0, 20), (await page.evaluate(() => window.__dive.G.mode)) === 'title');
  }
  // Start the journal over on Waterville with the hat
  const full = { ...old, ch3: { step: 'care', seenOpening: true, traded: true, talked: [], grapes: 1, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false },
    ranch: { stallion: null, snailsGiven: [], wandererFound: false, best: {}, tiers: [] }, ch3paid: { snails: ['s1'], wanderer: false }, look: { hat: true }, watervilleShellIds: [1],
    relics: { ...old.relics, hat: true, saddle: true, bridle: true } };
  for (const m of ['waterville', 'rime']) {
    await V.goto(page, h, full, m);
    check(`${m}: hat on before reset`, await V.hat(page));
    await V.clickSel(page, '#start', mob); await page.waitForTimeout(1500);
    if (await page.evaluate(() => window.__dive.stills()?.playing)) { await V.tapStills(page, mob); await page.waitForTimeout(1500); }
    await V.openJournal(page);
    await page.evaluate(() => document.getElementById('jreset').click()); await page.waitForTimeout(600);
    const armed = await page.evaluate(() => document.getElementById('jreset').innerText);
    check(`${m}: armed reset text`, armed === 'Tap again to clear every fish, all points and every chapter', armed);
    await V.navWith(page, () => page.evaluate(() => document.getElementById('jreset').click()));
    s = await V.read(page);
    check(`${m}: reset goes to the reef`, (await V.mapId(page)) === 'reef');
    check(`${m}: reset clears ch3 ranch look ch3paid completed; relics none or {} (as live); shells none or []`, ['ch3', 'ranch', 'look', 'ch3paid', 'completed'].every((k) => !(k in s)) && (!s.relics || JSON.stringify(s.relics) === '{}') && ['watervilleShellIds', 'shellIds', 'rimeShellIds'].every((k) => !(k in s) || JSON.stringify(s[k]) === '[]') && (!s.ch2 || s.ch2.step === 'intro'), Object.keys(s).join(',') + ' relics=' + JSON.stringify(s.relics) + ' wv=' + JSON.stringify(s.watervilleShellIds));
    check(`${m}: no hat after reset, toggle hidden`, !(await V.hat(page)) && (await page.evaluate(() => document.getElementById('hat-toggle').hidden)));
    check(`${m}: WV and Rime locked`, await page.evaluate(() => ['rime', 'waterville'].every((x) => document.querySelector(`.map-card[data-map="${x}"]`).classList.contains('locked'))));
    check(`${m}: no replays shown`, await page.evaluate(() => document.getElementById('replays').classList.contains('hidden')));
    await V.clickSel(page, '#start', mob); await page.waitForTimeout(1200); await page.evaluate(() => window.__dive.save());
    s = await V.read(page);
    check(`${m}: after a reef dive still nothing of ch3/relics`, ['ch3', 'ranch', 'look', 'ch3paid'].every((k) => !(k in s)) && (!s.relics || JSON.stringify(s.relics) === '{}'), Object.keys(s).join(',') + JSON.stringify(s.relics));
    const si = await V.satchelInfo(page);
    check(`${m}: reef satchel tab hidden after reset`, !si.tab || await page.evaluate(() => { const t = document.querySelector('#jtabs .jtab.t-satchel'); return !t || t.hidden || t.offsetParent === null; }), JSON.stringify(si.items));
    await V.closeJournal(page);
  }
  V.summary(h);
};
