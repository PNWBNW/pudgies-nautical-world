// part 7c copy: the folk swim now (docs/CHAPTER3.md 'Decided' 10); a swimmer (Dusty, the kids) comes up to the surface
// to talk once you are by them, so this waits for that (about a second) where the original talked at once.
// Part 4: the mark, the card and the word fit at 844x390, 667x375, 568x320 and 1280x720 (and the phone, --mobile):
// the mark is 44 px+ and whole on the screen; the card (the longest pages: the hello's third, Dusty's first, the
// rules) is whole on the screen with its buttons 44 px+ and its words not cut off; three marks side by side do not
// overlap; BUBBLE's word fits its button, TALK and the longest to come, LEAVE HER; with a word the button never
// looks switched off. Shots in shots/fit-*.png (deviceScaleFactor 1 on the desktop sizes).
// node harness.js ch3c/part4/fit.js [--mobile]
const L = require('../../../part4/lib.js');
module.exports = async (page, h) => {
  const mobile = process.argv.includes('--mobile');
  const sizes = mobile ? [[0, 0]] : [[844, 390], [667, 375], [568, 320], [1280, 720]];
  await L.gotoWV(page, h, L.seedStep('arrive', { talked: ['hello', 'hattie'] }));
  await L.dive(page);
  const rect = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
  const inView = (r, vw, vh) => r && r.x >= 0 && r.y >= 0 && r.r <= vw + 0.5 && r.b <= vh + 0.5;
  for (const [w, hh] of sizes) {
    if (w) { await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(300); }
    const vp = await page.evaluate(() => [window.innerWidth, window.innerHeight]);
    const tag = mobile ? `phone ${vp[0]}x${vp[1]}` : `${w}x${hh}`;
    const near = async (id, dz) => { const f = await L.who(page, id); await L.put(page, f.ax, Math.min(-0.4, f.ay + 0.6), f.az + dz, 0, 0, 40); await L.run(page, 2); await page.waitForTimeout(250); };
    // the mark and the word, by Ma Hattie
    await page.evaluate(() => window.__ch3.parts.story.hide());
    await near('hattie', -4);
    const mk = await rect('#ch3-marks .ch3-mark:not(.hidden)');
    L.check(`${tag}: the speech mark is 44 px+ and whole on the screen`, mk && mk.w >= 44 && mk.h >= 44 && inView(mk, vp[0], vp[1]), JSON.stringify(mk));
    const word = async () => page.evaluate(() => { const b = document.getElementById('btnB'), s = b.querySelector('span'), br = b.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(s); const rs = [...range.getClientRects()]; const cx = br.x + br.width / 2, cy = br.y + br.height / 2, rad = br.width / 2 - 4; const far = Math.max(...rs.flatMap((r) => [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]]).map(([x, y]) => Math.hypot(x - cx, y - cy))); return { text: s.textContent, lines: rs.length, px: parseFloat(getComputedStyle(s).fontSize), far: +far.toFixed(1), rad, btn: br.width, filter: getComputedStyle(b).filter, onTop: document.elementFromPoint(cx, cy) === b || b.contains(document.elementFromPoint(cx, cy)) }; });
    let wd = await word();
    L.check(`${tag}: TALK fits inside BUBBLE's circle (${wd.px}px, one line)`, wd.text === 'TALK' && wd.lines === 1 && wd.far <= wd.rad && wd.px >= 11, JSON.stringify(wd));
    L.check(`${tag}: with a word BUBBLE is never dimmed`, wd.filter === 'none' && wd.onTop, wd.filter);
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-mark.png` });
    // the longest word to come
    await page.evaluate(() => { window.__ch3.C.act.add({ id: 'test-long', word: 'LEAVE HER', prio: 9, near: () => 0.01, run() {} }); });
    await L.run(page, 0.2);
    wd = await word();
    L.check(`${tag}: LEAVE HER fits too (${wd.px}px, ${wd.lines} lines)`, wd.text === 'LEAVE HER' && wd.lines <= 2 && wd.far <= wd.rad && wd.px >= 10, JSON.stringify(wd));
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-leaveher.png`, clip: { x: Math.max(0, vp[0] - 260), y: Math.max(0, vp[1] - 160), width: Math.min(260, vp[0]), height: Math.min(160, vp[1]) } });
    await page.evaluate(() => { window.__ch3.C.act.remove('test-long'); });
    await L.run(page, 0.2);
    // the cards
    const cardFit = async (name) => {
      const c = await rect('#story'), x = await rect('#story-x'), nx = await rect('#ch3-nav [data-go="1"]');
      const t = await page.evaluate(() => { const e = document.getElementById('story-text'); return { sh: e.scrollHeight, ch: e.clientHeight, px: parseFloat(getComputedStyle(e).fontSize) }; });
      L.check(`${tag}: ${name}: the card is whole on the screen, its words not cut (${t.px}px), close and next 44 px+`, inView(c, vp[0], vp[1]) && t.sh <= t.ch + 1 && t.px >= 12 && x.w >= 44 && x.h >= 44 && nx.w >= 44 && nx.h >= 44 && inView(nx, vp[0], vp[1]), JSON.stringify({ c, t, x: [x.w, x.h], nx: [nx.w, nx.h] }));
      const hit = await page.evaluate(() => { const ok = (sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return at === e || e.contains(at); }; return ok('#story-x') && ok('#ch3-nav [data-go="1"]'); });
      L.check(`${tag}: ${name}: nothing lies over its buttons`, hit);
    };
    await page.keyboard.press('KeyE'); await page.keyboard.press('KeyE'); await page.keyboard.press('KeyE'); await page.waitForTimeout(450);
    await cardFit('the hello\'s third page');
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-card.png` });
    await page.evaluate(() => window.__ch3.parts.story.hide());
    await near('dusty', -2.5); await page.keyboard.press('KeyE'); await page.waitForTimeout(450);
    await cardFit('Dusty\'s first page');
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-dusty.png` });
    await page.evaluate(() => { window.__ch3.parts.story.hide(); window.__ch3.parts.story.readBoard(); }); await page.waitForTimeout(450);
    await cardFit('the rules board');
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-rules.png` });
    await page.evaluate(() => window.__ch3.parts.story.hide());
    // three marks at the porch: none over another
    await near('hollis', -2.5);
    const ms = await page.evaluate(() => [...document.querySelectorAll('#ch3-marks .ch3-mark:not(.hidden)')].map((b) => { const r = b.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    let over = 0; for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) { const ox = Math.min(ms[i][0] + ms[i][2], ms[j][0] + ms[j][2]) - Math.max(ms[i][0], ms[j][0]), oy = Math.min(ms[i][1] + ms[i][3], ms[j][1] + ms[j][3]) - Math.max(ms[i][1], ms[j][1]); if (ox > 6 && oy > 6) over++; }
    L.check(`${tag}: Hollis, Pip and Tumble: three marks, none over another, all on the screen`, ms.length === 3 && over === 0 && ms.every((m) => m[0] >= 0 && m[1] >= 0 && m[0] + m[2] <= vp[0] && m[1] + m[3] <= vp[1]), JSON.stringify(ms));
    await page.screenshot({ path: `${__dirname}/shots/fit-${tag.replace(/ /g, '-')}-porch.png` });
  }
  L.summary(h);
};
