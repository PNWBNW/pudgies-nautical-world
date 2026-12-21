// Exit: a save with relics.hat keeps it after a Rime Coast dive and a save (and a reef dive, and Waterville and back);
// a chapter two replay after the trade keeps the compass traded (greyed in the satchel), even once it is won again;
// the satchel shows on the reef and Waterville too; an old save (no ch3 at all) loads on all three maps, and gets
// nothing of chapter three written into it.
const L = require('./lib.js');
const TRADED = () => L.ch2Done({ ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false },
  relics: { ...L.RELICS2, hat: true, saddle: true, bridle: true } });
async function satchelPage(page) {   // open the journal on the satchel tab (in a dive), return its html ('' if no tab)
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(350);
  const has = await page.evaluate(() => !!document.querySelector('#jtabs .jtab.t-satchel'));
  let html = '';
  if (has) { await page.evaluate(() => document.querySelector('#jtabs .jtab.t-satchel').click()); await page.waitForTimeout(200); html = await page.evaluate(() => document.getElementById('jgrid').innerHTML); }
  await page.evaluate(() => document.getElementById('jclose').click()); await page.waitForTimeout(300);
  return { has, html };
}
const traded = (html) => /sat-it traded/.test(html) && html.includes('Traded to Tom Finley');
module.exports = async (page, h) => {
  const { check } = L;
  const save0 = TRADED(), rel0 = JSON.stringify(save0.relics), ch30 = JSON.stringify(save0.ch3);
  // ---- the hat through every map, with a dive and a save on each ----
  await L.goto(page, h, save0, 'rime');
  for (const m of ['rime', 'reef', 'waterville', 'rime', 'reef']) {
    if ((await page.evaluate(() => window.__dive.mapId)) !== m) await L.setMap(page, m);
    check(`${m}: title shows the hat`, await L.hatShown(page));
    await L.startDive(page);
    await page.evaluate(() => { const d = window.__dive; for (let i = 0; i < 30; i++) d.step(1 / 30); d.save(); });
    const s = await L.read(page);
    check(`${m}: after a dive and a save relics keep the hat (byte-identical)`, JSON.stringify(s.relics) === rel0, JSON.stringify(s.relics));
    check(`${m}: ch3 byte-identical`, JSON.stringify(s.ch3) === ch30, JSON.stringify(s.ch3));
    check(`${m}: hat on in the dive`, await L.hatShown(page));
    const sat = await satchelPage(page);
    check(`${m}: the satchel shows the compass traded, and the hat, saddle and bridle`, sat.has && traded(sat.html) && ['hat', 'saddle', 'bridle'].every((k) => sat.html.includes(`data-relic="${k}"`)), sat.has ? '' : 'no satchel tab');
    if (m === 'rime') await page.screenshot({ path: __dirname + '/shots/satchel-rime.png' });
  }
  // (a screenshot of the satchel page on Waterville)
  await L.setMap(page, 'waterville'); await L.startDive(page);
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(350);
  await page.evaluate(() => document.querySelector('#jtabs .jtab.t-satchel').click()); await page.waitForTimeout(400);
  await page.screenshot({ path: __dirname + '/shots/satchel-waterville.png' });
  await page.evaluate(() => document.getElementById('jclose').click()); await page.waitForTimeout(300);

  // ---- a chapter two replay after the trade: the compass stays traded ----
  await L.setMap(page, 'rime');
  check('Replay chapter two offered', await page.evaluate(() => !document.querySelector('#replays .replay[data-ch="2"]').classList.contains('hidden')));
  check('Replay chapter three offered on the title too', await page.evaluate(() => !document.querySelector('#replays .replay[data-ch="3"]').classList.contains('hidden')));
  await page.evaluate(() => document.querySelector('#replays .replay[data-ch="2"]').click()); await page.waitForTimeout(600);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.querySelector('#replays .replay[data-ch="2"]').click())]); await L.ready(page); await page.waitForTimeout(400);
  let s = await L.read(page);
  check('ch2 replay: ch2 gone, ch3 (the trade) kept byte for byte', !s.ch2 && JSON.stringify(s.ch3) === ch30, JSON.stringify({ ch2: s.ch2, ch3: s.ch3 }));
  check('ch2 replay: relics kept', JSON.stringify(s.relics) === rel0);
  check('ch2 replay: Waterville still open', await page.evaluate(() => !document.querySelector('.map-card[data-map="waterville"]').classList.contains('locked')));
  await L.startDive(page);
  let sat = await satchelPage(page);
  check('ch2 replay: the satchel still shows the compass traded', traded(sat.html));
  // win the compass back from the pups, and finish chapter two again
  await page.evaluate(() => { const c = window.__dive.story.ch2; c.meet(); c.win('compass'); window.__dive.save(); });
  s = await L.read(page);
  check('won the compass again: ch3.traded still true', s.ch3.traded === true && s.relics.compass === true && s.relics.hat === true);
  sat = await satchelPage(page);
  check('won the compass again: still greyed', traded(sat.html));
  await page.evaluate(() => { const c = window.__dive.story.ch2; for (const o of ['tooth', 'horn', 'lens']) c.win(o); c.takeKey(); window.__dive.save(); });
  s = await L.read(page);
  check('chapter two done again: the trade wins (traded, relics with the hat kept)', s.ch3.traded === true && s.ch2.done && JSON.stringify(s.relics) === rel0, JSON.stringify(s.relics));
  sat = await satchelPage(page);
  check('chapter two done again: compass still greyed', traded(sat.html));
  await page.reload(); await L.ready(page); await L.startDive(page);
  sat = await satchelPage(page);
  check('after a reload: compass still greyed', traded(sat.html));

  // ---- the satchel on the reef: hidden until something is kept ----
  await L.goto(page, h, { score: 3, story: { step: 2, done: false, hints: 1 } }, 'reef');
  await L.startDive(page);
  sat = await satchelPage(page);
  check('reef, nothing kept: no satchel tab', !sat.has);
  await L.goto(page, h, L.ch2Done(), 'reef'); await L.startDive(page);
  sat = await satchelPage(page);
  check('reef, chapter two kept: satchel with the compass not greyed', sat.has && !traded(sat.html) && sat.html.includes('data-relic="compass"'));

  // ---- old saves (from before chapter three) load on every map; nothing of chapter three is written into them ----
  const olds = {
    ch1only: { score: 120, shells: 2, counts: { pipkin: 1 }, records: { pipkin: 12 }, story: { step: 5, done: true, hints: 0 }, shellIds: [0] },
    ch2done: { score: 120, shells: 2, counts: { pipkin: 1 }, records: { pipkin: 12 }, story: { step: 5, done: true, hints: 0 }, shellIds: [0], ch2: { done: true, key: true, step: 'done' }, relics: { ...L.RELICS2 }, completed: { ch1: true, ch2: true } },
  };
  for (const [name, old] of Object.entries(olds)) {
    for (const m of ['reef', 'rime', 'waterville']) {
      await L.goto(page, h, old, m);
      const map = await page.evaluate(() => window.__dive.mapId);
      const want = name === 'ch1only' && m === 'waterville' ? 'reef' : m;
      check(`old save ${name} loads on ${m} (${map})`, map === want && (await page.evaluate(() => window.__dive.G.score)) === 120);
      check(`old save ${name} on ${m}: no hat, no toggle`, !(await L.hatShown(page)) && (await page.evaluate(() => document.getElementById('hat-toggle').hidden)));
      await L.startDive(page);
      await page.evaluate(() => window.__dive.save());
      const s2 = await L.read(page);
      check(`old save ${name} on ${map}: nothing of chapter three written`, !('ch3' in s2) && !('ranch' in s2) && !('ch3paid' in s2) && !('look' in s2) && !(s2.relics && s2.relics.hat), Object.keys(s2).join(','));
      if (old.relics) check(`old save ${name} on ${map}: relics as they were`, JSON.stringify(s2.relics) === JSON.stringify(old.relics), JSON.stringify(s2.relics));
    }
  }
  // a broken ch3 block loads (sanitised) and the opening still works
  await L.goto(page, h, L.ch2Done({ ch3: { step: 'nope', traded: 'yes', grapes: 99, trust: -4, talked: [1, 'dusty', 'dusty', '<b>'], snailsCarried: ['s2', 's99'], done: 0 }, ranch: { stallion: { name: 5, energy: 7 }, tiers: ['x', 'reef'] }, ch3paid: 'bad', look: [] }), 'waterville');
  const st = await page.evaluate(() => ({ s: window.__dive.story.ch3.s, r: window.__dive.story.ch3.ranch, p: window.__dive.story.ch3.paid }));
  check('a hand-edited ch3 is sanitised', st.s.step === 'arrive' && st.s.traded === true && st.s.grapes === 6 && st.s.trust === 0 && JSON.stringify(st.s.talked) === '["dusty"]' && JSON.stringify(st.s.snailsCarried) === '["s2"]'
    && st.r.stallion.name === '' && st.r.stallion.energy === 1 && JSON.stringify(st.r.tiers) === '["reef"]' && JSON.stringify(st.p) === '{"snails":[],"wanderer":false}', JSON.stringify(st));
  L.summary(h);
};
