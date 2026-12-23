// small things put right in the last pass: the not-saving line, the old ink switch, mending day's words, the ink when the phone turns, the charm, the gate's ribbon
const L = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/part10/lib.js'); const MOB = process.argv.includes('--mobile'), M = MOB ? '-m' : '';
module.exports = async (page, h) => {
  const { check } = L, shot = (n) => page.screenshot({ path: __dirname + `/../shots/sm-${n}${M}.png`, scale: 'css' });
  await page.setViewportSize({ width: 844, height: 390 });
  // a browser that won't save
  await page.addInitScript(() => { if (sessionStorage.nosave) { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === localStorage && k === 'pnw-try') throw new Error('full'); return o.call(this, k, v); }; } });
  await L.gotoWV(page, h, L.seedDone());
  check('a browser that saves: no notice, the controls help is there', await page.evaluate(() => document.getElementById('nosave').hidden && document.getElementById('how').textContent.length > 30));
  await page.evaluate(() => { sessionStorage.nosave = '1'; localStorage.setItem('ink', '0'); }); await page.reload(); await page.waitForTimeout(2500);
  for (const [w, hh] of [[844, 390], [667, 330], [390, 844], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const a = document.getElementById('how').getBoundingClientRect(), b = document.getElementById('nosave').getBoundingClientRect(), p = document.querySelector('#title .panel').getBoundingClientRect(); return { how: a.height, y: [a.bottom, b.top, b.bottom, p.bottom], h: b.height, ink: localStorage.getItem('ink'), t: document.getElementById('nosave').textContent }; });
    check(`${w}x${hh}: the not-saving line shows, under the controls help`, r.h > 8 && (hh < 341 || (r.how > 8 && r.y[1] >= r.y[0] - 1)) && r.y[2] <= r.y[3] + 1, JSON.stringify(r)); await shot(`nosave-${w}`);
    if (w === 844) check('an old saved ink=0 is ignored and cleared', r.ink === null && await page.evaluate(async () => (await import('/js/inkstyle.js')).INK_ON === true));
  }
  await page.evaluate(() => { delete sessionStorage.nosave; }); await page.setViewportSize({ width: 844, height: 390 });
  // mending day's words
  await L.gotoWV(page, h, L.seed7()); await L.dive(page, 'snorkel'); await L.setup(page); await L.run(page, 1);
  const w = await page.evaluate(() => { const c = window.__ch3, S = c.parts.story, B = window.__b, out = []; for (const id of ['hattie', 'sunny', 'hollis']) { S.talkTo(id); while (S.open) { out.push([id, document.getElementById('story-title').textContent, document.getElementById('story-text').textContent]); B.press('b'); for (let i = 0; i < 6; i++) B.tick(); } } return out; });
  console.log(JSON.stringify(w));
  check('mending day: the swell and the pieces are told, only the rule is spoken', w.filter((p) => p[0] === 'hattie').length === 2 && !/"/.test(w[0][2]) && /A big swell has knocked loose the posts of corral #3\..*Broken coral pieces lie in the sand near the corral\./.test(w[0][2]) && w[1][2] === '"Everybody helps, everybody eats."');
  check('and Sunny\'s rope', !/"/.test(w[2][2]) && /One gate needs new rope\..*Fetch a strand from the kelp by Saddle Key\./.test(w[2][2]));
  await page.evaluate(() => window.__ch3.parts.story.talkTo('hattie')); await page.waitForTimeout(300); await shot('mend');
  await page.evaluate(() => window.__ch3.parts.story.hide());
  // the ink, and the phone turned
  const ink = async (tag) => { const r = await page.evaluate(() => [...document.getElementById('inkblind').children].map((e) => e.style.left + ' ' + e.style.top).join('|')); await shot('ink-' + tag); return r; };
  await page.evaluate(() => { window.__dive.P.inkT = window.__dive.TUNE.INK_BLIND; window.__dive.step(1 / 30); }); await page.waitForTimeout(250); const i0 = await ink('across');
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200); const i1 = await ink('up');
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(150); const i2 = await ink('across2');
  check('the phone turned while inked: the blobs are laid out again, and back', i0 !== i1 && i0 === i2, [i0, i1, i2].join('  //  '));
  // the charm, and the ribbon's one place
  const at = () => page.evaluate(() => { const p = window.__ch3.parts, D = p.derby; return { charm: p.snails.meshes.charm.visible, charmed: p.snails.state().charmed, bridle: D.ribbonMesh.visible, gate: !!D.ribbonGate?.visible }; });
  const all = { snailsGiven: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'], wandererFound: true }, paid = { snails: all.snailsGiven, wanderer: true };
  const load = async (s) => { await L.gotoWV(page, h, s); await L.dive(page, 'snorkel'); await L.setup(page); await page.evaluate(() => { const R = window.__ch3.parts.ride; R.place('near'); R.mount(null, { seated: true }); for (let i = 0; i < 20; i++) window.__b.tick(); }); return at(); };
  let r = await load({ ...L.seedDone({}, all), ch3paid: paid }); check('all eight found: the charm is on the saddle; the chapter over: the ribbon on corral #1\'s gate only', r.charm && !r.bridle && r.gate, JSON.stringify(r));
  r = await load({ ...L.seed8({}, 1, 'graze'), ch3paid: paid }); check('played again, no snail found yet (all paid before): no charm, no ribbon', !r.charm && !r.bridle && !r.gate, JSON.stringify(r));
  r = await load(L.seed8({ derbyWon: true, tries: 1 }, 1, 'derby')); check('won, the chapter not over: the ribbon on the bridle only', r.bridle && !r.gate, JSON.stringify(r));
  L.summary(h);
};
