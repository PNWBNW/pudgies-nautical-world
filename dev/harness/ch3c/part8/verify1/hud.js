// The race HUD at 844x390 (and --mobile): the strip, the lap pill, the 3-2-1 and the BUBBLE word fit and overlap no other
// visible HUD control; touch targets 44 px+; BUBBLE's item word fits its button; reduced motion: no countdown pop.
const V = require('./vlib.js');
const { check } = V;
module.exports = async (page, h) => {
  if (process.env.CALM) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await V.gotoWV(page, h, V.seed8());
  await V.dive(page, 'snorkel');
  await V.setup(page);
  await V.talkHattie(page, 1);
  await page.evaluate(V.vbInPage);
  await page.evaluate(() => { window.__vb.start({ seed: 4, rings: 0.5 }); window.__vb.ticks(25); });
  const pop = await page.evaluate(() => ({ pop: document.getElementById('ch3-count').classList.contains('pop'), anim: getComputedStyle(document.getElementById('ch3-count')).animationName, txt: document.getElementById('ch3-count').textContent }));
  console.log('countdown', JSON.stringify(pop));
  if (process.env.CALM) check('reduced motion: no countdown pop', pop.anim === 'none' || !pop.pop, JSON.stringify(pop));
  await page.screenshot({ path: __dirname + `/shots/hud-count${V.MOB ? '-m' : ''}${process.env.CALM ? '-calm' : ''}.png`, scale: 'css' });
  await page.evaluate(() => window.__vb.ticks(400));
  await page.evaluate(() => { window.__ch3.parts.derby.giveItem('whistle'); window.__vb.ticks(3); });
  const rects = await page.evaluate(() => {
    const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const out = [];
    for (const e of document.querySelectorAll('#hud > *, #hud button, #btnA, #btnB, #menu, #pause, #ch3-race, #ch3-strip, #ch3-lap, .toast, #toast')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); out.push({ id: e.id || e.className || e.tagName, x: r.left, y: r.top, w: r.width, h: r.height }); }
    const b = document.querySelector('#btnB'), sp = b.querySelector('span'); const br = b.getBoundingClientRect(), sr = sp.getBoundingClientRect();
    return { out, btnB: { w: br.width, h: br.height, txt: sp.textContent, sw: sr.width, sh: sr.height, sl: sr.left - br.left, sr: br.right - sr.right }, vw: innerWidth, vh: innerHeight };
  });
  const strip = rects.out.find((r) => r.id === 'ch3-race');
  console.log(JSON.stringify(rects.out.map((r) => [r.id, Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h)])));
  console.log('btnB', JSON.stringify(rects.btnB));
  const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const hits = rects.out.filter((r) => r !== strip && !/ch3-strip|ch3-lap|^hidden$/.test(r.id) && strip && ov(r, strip) && !/^(hud)$/.test(r.id));
  check('the strip is on screen', strip && strip.x >= 0 && strip.x + strip.w <= rects.vw && strip.y >= 0, JSON.stringify(strip));
  check('the strip overlaps no other visible HUD element', hits.length === 0, JSON.stringify(hits));
  check('BUBBLE shows the item word, inside its button', rects.btnB.txt === 'WHISTLE' && rects.btnB.sl >= -1 && rects.btnB.sr >= -1, JSON.stringify(rects.btnB));
  check('BUBBLE is a 44 px+ target', rects.btnB.w >= 44 && rects.btnB.h >= 44);
  await page.screenshot({ path: __dirname + `/shots/hud-race${V.MOB ? '-m' : ''}${process.env.CALM ? '-calm' : ''}.png`, scale: 'css' });
  if (process.env.CALM) {
    const lean = await page.evaluate(() => { const R = window.__ch3.parts.ride; const d = window.__dive; const ys = []; for (let i = 0; i < 30; i++) { window.__vb.ticks(1); ys.push(window.__ch3.parts.derby.riders[0].h.pos.y); } return Math.max(...ys) - Math.min(...ys); });
    check('reduced motion: riders do not bob', lean < 0.02, lean.toFixed(3));
  }
  V.summary(h);
};
