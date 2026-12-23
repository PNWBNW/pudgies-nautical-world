// Replay chapter three, from the reef title (two real taps) and from the Waterville journal: a full reset (ch3, ranch,
// WV fish), everything else byte-identical; the compass back (Rime satchel, before Waterville); the full 16-panel
// cutscene with Skip offered; the trade again; relics/look/ch3paid untouched. Skip path: jumps to the grant.
const V = require('./vlib.js');
const traded3 = { step: 'care', seenOpening: true, traded: true, talked: ['tom'], grapes: 3, trust: 0.5, snailsCarried: ['s2'], mended: 2, helpedAbe: true, derbyWon: false, tries: 1, done: false };
module.exports = async (page, h) => {
  const { check } = V, mob = V.isMobile(h), tag = mob ? '-m' : '';
  // a WV species id, from the build
  await V.goto(page, h, V.ch2Done(), 'reef');
  const wv = await page.evaluate(() => window.__dive.ALL_SPECIES.filter((s) => s.map === 'waterville').map((s) => s.id));
  check('Waterville has species', wv.length > 0, wv.join(','));
  const base = V.ch2Done({ shells: 40, watervilleShellIds: [5, 6],
    ch3: traded3, ranch: { stallion: { name: 'Biscuit', coat: 'sand', energy: 0.7 }, snailsGiven: ['s1'], wandererFound: true, best: { reef: 61.2 }, tiers: ['reef'] },
    ch3paid: { snails: ['s1'], wanderer: true }, look: { hat: false },
    relics: { ...V.RELICS2, hat: true, saddle: true, bridle: true } });
  base.counts = { puff: 2, [wv[0]]: 3 }; base.records = { puff: 120, [wv[0]]: 400 }; base.firstDepth = { puff: 3, [wv[0]]: 2 }; base.seen = { puff: true, [wv[0]]: true };
  await V.goto(page, h, base, 'reef');
  const pre = await V.read(page);
  check('replay 3 offered on the reef title', await page.evaluate(() => !document.querySelector('#replays .replay[data-ch="3"]').classList.contains('hidden')));
  const lbl = await page.evaluate(() => document.querySelector('#replays .replay[data-ch="3"]').innerText);
  await V.clickSel(page, '#replays .replay[data-ch="3"]', mob); await page.waitForTimeout(700);
  const armed = await page.evaluate(() => document.querySelector('#replays .replay[data-ch="3"]').innerText);
  check('armed confirm text', /Tap again to replay chapter three: its story, your stallion and Waterville's fish start over/.test(armed), lbl + ' / ' + armed);
  await page.screenshot({ path: __dirname + `/shots/r3-armed${tag}.png` });
  await V.navWith(page, () => V.clickSel(page, '#replays .replay[data-ch="3"]', mob));
  check('lands on Waterville', (await V.mapId(page)) === 'waterville');
  let s = await V.read(page);
  check('ch3 deleted', !('ch3' in s), JSON.stringify(s.ch3));
  check('ranch deleted', !('ranch' in s));
  for (const k of ['relics', 'look', 'ch3paid', 'watervilleShellIds', 'shells', 'bait', 'score', 'completed', 'ch2', 'story', 'shellIds', 'rimeShellIds', 'outfit'])
    check(`kept byte-identical: ${k}`, JSON.stringify(s[k]) === JSON.stringify(pre[k]), JSON.stringify(s[k]) + ' vs ' + JSON.stringify(pre[k]));
  check('WV fish cleared', s.counts[wv[0]] === 0 && s.records[wv[0]] === 0 && s.firstDepth[wv[0]] === 0 && s.seen[wv[0]] === false, JSON.stringify([s.counts[wv[0]], s.records[wv[0]], s.firstDepth[wv[0]], s.seen[wv[0]]]));
  check('other fish kept', s.counts.puff === 2 && s.records.puff === 120 && s.firstDepth.puff === 3 && s.seen.puff === true);
  check('hat still off (look kept)', !(await V.hat(page)));
  // compass back: the Rime satchel before diving in on Waterville
  await V.pickMap(page, 'rime', mob);
  let si = await V.satchelInfo(page);
  check('rime satchel journal tab: compass NOT greyed after replay 3', si.tab && si.traded.length === 0 && /Brass compass/.test(si.txt), JSON.stringify(si.items));
  await page.screenshot({ path: __dirname + `/shots/r3-rime-satchel-compass-back${tag}.png` });
  await V.closeJournal(page);
  s = await V.read(page);
  check('rime title: no ch3 written back', !('ch3' in s) && !('ranch' in s));
  await V.pickMap(page, 'waterville', mob);
  // Dive in: the full cutscene from panel 1, Skip offered
  await V.clickSel(page, '#start', mob); await V.stillsOn(page);
  check('replay cutscene starts at panel 1', (await page.evaluate(() => window.__dive.stills().index)) === 0);
  await page.waitForTimeout(600);
  check('Skip offered on replay', await page.evaluate(() => { const b = document.querySelector('#stills .st-skip'); return b && !b.hidden && b.getBoundingClientRect().width >= 44; }));
  const seen = new Set();
  const vp = page.viewportSize();
  for (let i = 0; i < 260; i++) {
    const st = await page.evaluate(() => { const x = window.__dive.stills(); return { p: x.playing, i: x.index }; });
    if (!st.p) break; seen.add(st.i);
    if (st.i === 12 && !seen.has('shot')) { seen.add('shot'); await page.waitForTimeout(500); await page.screenshot({ path: __dirname + `/shots/r3-p13${tag}.png` }); }
    if (mob) await page.touchscreen.tap(vp.width * 0.4, vp.height * 0.55); else await page.mouse.click(vp.width * 0.4, vp.height * 0.55);
    await page.waitForTimeout(300);
  }
  seen.delete('shot');
  check('every one of 16 panels shown', [...Array(16).keys()].every((i) => seen.has(i)), [...seen].sort((a, b) => a - b).join(','));
  await page.waitForTimeout(1200);
  s = await V.read(page);
  check('traded again', s.ch3?.traded === true && s.ch3.seenOpening === true, JSON.stringify(s.ch3));
  check('ch3 fresh otherwise', s.ch3.step === 'arrive' && s.ch3.grapes === 0 && s.ch3.mended === 0 && s.ch3.talked.length === 0 && s.ch3.helpedAbe === null);
  check('relics byte-identical after re-grant', JSON.stringify(s.relics) === JSON.stringify(pre.relics), JSON.stringify(s.relics));
  check('look and ch3paid untouched', JSON.stringify(s.look) === JSON.stringify(pre.look) && JSON.stringify(s.ch3paid) === JSON.stringify(pre.ch3paid));
  check('no ranch yet', !('ranch' in s));
  check('in the water', (await page.evaluate(() => window.__dive.G.mode)) === 'play');
  si = await V.satchelInfo(page);
  check('WV satchel: compass greyed again', si.tab && si.traded.length === 1 && /Traded to Tom Finley/.test(si.traded[0]), JSON.stringify(si.items));
  await page.screenshot({ path: __dirname + `/shots/r3-wv-satchel${tag}.png` });
  // second replay, from the Waterville journal; use Skip this time
  const jb = await page.evaluate(() => { const b = document.getElementById('jreplay'); const b2 = document.getElementById('jreplay2'); const v = [b, b2].find((x) => x && !x.classList.contains('hidden') && x.offsetParent); return v ? { id: v.id, ch: v.dataset.ch, t: v.innerText } : null; });
  check('journal offers replay chapter three on WV', jb && jb.ch === '3' && /three/.test(jb.t), JSON.stringify(jb));
  if (jb) {
    await page.evaluate((id) => document.getElementById(id).click(), jb.id); await page.waitForTimeout(700);
    await V.navWith(page, () => page.evaluate((id) => document.getElementById(id).click(), jb.id));
    s = await V.read(page);
    check('journal replay: ch3 gone', !('ch3' in s) && JSON.stringify(s.relics) === JSON.stringify(pre.relics));
    await V.clickSel(page, '#start', mob); await V.stillsOn(page);
    await V.tapStills(page, mob, 3);
    await page.waitForTimeout(500);
    await V.clickSel(page, '#stills .st-skip', mob);
    await page.waitForTimeout(800);
    const mid = await page.evaluate(() => { const x = window.__dive.stills(); return { p: x.playing, i: x.index }; });
    s = await V.read(page);
    check('Skip granted the trade', s.ch3?.traded === true, JSON.stringify(mid) + JSON.stringify(s.ch3));
    // let it finish
    await V.tapStills(page, mob); await page.waitForTimeout(1500);
    s = await V.read(page);
    check('after skip: seen, in water, relics identical', s.ch3.seenOpening === true && (await page.evaluate(() => window.__dive.G.mode)) === 'play' && JSON.stringify(s.relics) === JSON.stringify(pre.relics), JSON.stringify(mid));
  }
  V.summary(h);
};
