const L = require('./lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await L.gotoWV(page, h, L.seed8());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.toLine(page);
  await page.evaluate(L.rbInPage);
  await page.evaluate(() => { const D = window.__ch3.parts.derby; D.startNow(); window.__rb.start({ still: true }); window.__rb.ticks(60); });
  const o = await page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('#hud *')) { if (e.offsetParent && /\bm\b/.test(e.textContent) && e.children.length === 0) out.push([e.id, e.className, e.textContent, e.parentElement.id, getComputedStyle(e).display]); } return { body: document.body.className, out }; });
  console.log(JSON.stringify(o));
  L.summary(h);
};
