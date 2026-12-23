// the opening's two panels with a long bubble, given their whole time: do the bubbles stay whole on the picture?
const A = require('./lib.js');
module.exports = async (p0, h) => {
  for (const size of ['up', 'desk', 'land']) {
    const page = await A.at(h, size);
    await A.goto(page, h, A.ch2Done(), 'waterville');
    await page.evaluate(() => document.getElementById('start').click()); await A.waitStills(page);
    for (const n of [10, 13]) {
      await A.tapTo(page, n); await page.waitForTimeout(9000);
      const r = await page.evaluate(() => { const c = document.querySelector('#stills .st-clip')?.getBoundingClientRect(); return { i: window.__dive.stills().index, clip: c && [c.left, c.top, c.right, c.bottom].map(Math.round), stage: [...document.querySelectorAll('#stills .st-stage, #stills .st-panel')].slice(0,3).map(e=>{const b=e.getBoundingClientRect();return [e.className,Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]}), bub: [...document.querySelectorAll('#stills .st-bub, #stills [class*=bub]')].map((e) => { const b = e.getBoundingClientRect(); return [e.textContent.slice(0, 40), Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom), getComputedStyle(e).fontSize]; }), sw: innerWidth, sh: innerHeight }; });
      console.log(size, n, JSON.stringify(r)); await A.shot(page, `bub-${n}-${size}`);
    }
    await page.context().close();
  }
};
