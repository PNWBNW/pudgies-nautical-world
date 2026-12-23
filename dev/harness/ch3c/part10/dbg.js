const L = require('./lib.js');
module.exports = async (page, h) => {
  await L.gotoWV(page, h, L.seedDone());
  await L.dive(page, 'snorkel');
  await L.setup(page);
  await L.run(page, 1);
  await page.evaluate(L.rbInPage);
  console.log(await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P; const r = D.choose('reef'); return [r, D.stateName, P.pos.x, P.pos.z]; }));
  console.log(JSON.stringify(await L.toLine(page)));
  console.log(await page.evaluate(() => { const D = window.__ch3.parts.derby, P = window.__dive.P; return [D.stateName, P.pos.x, P.pos.z, JSON.stringify(D.log.slice(-6))]; }));
};
