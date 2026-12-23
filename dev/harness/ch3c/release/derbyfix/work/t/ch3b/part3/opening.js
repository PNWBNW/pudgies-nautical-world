// Exit: the first Dive in on Waterville plays the Blubber Bay opening; a reload before panel 13 changes nothing;
// panel 13 grants (ch3.traded, relics hat/saddle/bridle, saved there); the end marks it seen and starts the dive in the
// water with the hat on; the second Dive in goes straight to the water. No Skip on the first viewing.
const L = require('./lib.js');
module.exports = async (page, h) => {
  const { check } = L;
  await L.goto(page, h, L.ch2Done(), 'waterville');
  check('on Waterville', (await page.evaluate(() => window.__dive.mapId)) === 'waterville');
  check('hat toggle hidden without the hat', await page.evaluate(() => document.getElementById('hat-toggle').hidden));
  check('no hat on the penguin', !(await L.hatShown(page)));
  const before = await L.raw(page);
  // first viewing, then a reload mid-scene (before 13)
  await page.click('#start');
  await L.waitStills(page);
  check('the opening plays on the first Dive in', (await L.stillsIndex(page)) === 0);
  check('the game stands still (cutscene mode)', (await page.evaluate(() => window.__dive.G.mode)) === 'cutscene');
  check('title hidden', await page.evaluate(() => document.getElementById('title').classList.contains('hidden')));
  check('no Skip on the first viewing', await page.evaluate(() => { const b = document.querySelector('#stills .st-skip, #stills [class*="skip"]'); return !b || b.hidden || getComputedStyle(b).display === 'none'; }));
  const t0 = await page.evaluate(() => window.__dive.G.time);
  await page.waitForTimeout(600);
  check('no game time passes during the cutscene', (await page.evaluate(() => window.__dive.G.time)) === t0);
  await L.tapTo(page, 8);
  check('save unchanged mid-scene', (await L.raw(page)) === before);
  await page.reload(); await L.ready(page); await page.waitForTimeout(300);
  check('after a reload before panel 13: save byte-identical', (await L.raw(page)) === before);
  check('back on the title after the reload', (await page.evaluate(() => window.__dive.G.mode)) === 'title');
  // and through to the end
  await page.click('#start');
  await L.waitStills(page);
  await L.tapTo(page, 11);
  check('before panel 13: nothing traded', (await L.raw(page)) === before);
  await L.tapTo(page, 12);
  await page.waitForTimeout(400);
  let s = await L.read(page);
  check('panel 13 trades and saves', s.ch3 && s.ch3.traded === true && s.ch3.seenOpening === false, JSON.stringify(s.ch3));
  check('relics: hat, saddle, bridle added after chapter two\'s', JSON.stringify(s.relics) === JSON.stringify({ ...L.RELICS2, hat: true, saddle: true, bridle: true }), JSON.stringify(s.relics));
  check('the penguin wears the hat from the trade on', await L.hatShown(page));
  for (const k of ['ch2', 'story', 'shellIds', 'rimeShellIds', 'completed']) check(`${k} untouched by the trade`, JSON.stringify(s[k]) === JSON.stringify(L.ch2Done()[k]));
  check('no ranch, ch3paid or look written', !('ranch' in s) && !('ch3paid' in s) && !('look' in s));
  await L.tapTo(page, Infinity);
  await page.waitForTimeout(800);
  s = await L.read(page);
  check('seenOpening at the end', s.ch3.seenOpening === true);
  const m = await page.evaluate(() => ({ mode: window.__dive.G.mode, y: window.__dive.P.pos.y, title: document.getElementById('title').classList.contains('hidden'), stills: !!document.querySelector('#stills:not(.st-gone)') && !document.querySelector('#stills').hidden }));
  check('the dive starts in the water', m.mode === 'play' && m.y < 0.5 && m.title, JSON.stringify(m));
  await page.screenshot({ path: __dirname + '/shots/opening-after' + (h.context._options?.isMobile ? '-mobile' : '') + '.png' });
  check('hat on in the water', await L.hatShown(page));
  // main menu, Dive in again: straight to the water
  await page.evaluate(() => document.getElementById('menu').click()); await page.waitForTimeout(300);
  await Promise.all([page.waitForNavigation({ timeout: 90000 }), page.evaluate(() => document.getElementById('jhome').click())]); await L.ready(page); await page.waitForTimeout(400);
  check('hat toggle shown on the title once held', await page.evaluate(() => !document.getElementById('hat-toggle').hidden));
  await page.click('#start'); await page.waitForTimeout(800);
  check('the second Dive in goes straight to the water', (await page.evaluate(() => window.__dive.G.mode)) === 'play' && !(await page.evaluate(() => window.__dive.stills())));
  L.summary(h);
};
