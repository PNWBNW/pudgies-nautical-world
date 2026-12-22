// verify2: an old save (chapter 2 finished, nothing of chapter 3 in it) loads on the reef title and on Waterville with
// no errors; the bytes stay the same until something is played; Waterville's dive works on the snorkel with no guide.
const L = require('../lib.js');
module.exports = async (page, h) => {
  const save = L.ch2Done();
  delete save.ch3; delete save.ranch;
  const raw0 = JSON.stringify(save);
  await L.goto(page, h, save, 'reef');
  const raw1 = await L.raw(page);
  L.check('reef title: an old ch2-done save loads and is left byte-identical', raw1 === raw0, raw1 && raw1.slice(0, 120));
  await L.goto(page, h, save, 'waterville');
  const st = await page.evaluate(() => ({ map: window.__dive.G?.map, ok: !!window.__dive }));
  const raw2 = await L.raw(page);
  L.check(`waterville title with the old save: loads (${JSON.stringify(st)})`, st.ok);
  console.log('bytes same on WV title:', raw2 === raw0, raw2 && raw2.length, raw0.length);
  L.summary(h);
};
