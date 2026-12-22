// Pictures at twelve story spots, before (GAME_ROOT=.../detail/before) and after. SHOW=name,name for a few; TAGX=suffix
const L = require('./lib.js');
module.exports = async (page, h) => {
  const mob = process.argv.includes('--mobile'); await page.setViewportSize(mob ? { width: 664, height: 390 } : { width: 1100, height: 560 });
  await L.gotoWV(page, h, L.seed7(process.env.STEP ? {} : {}, process.env.STEP || 'grapes')); await L.dive(page); await L.setup(page);
  const only = (process.env.SHOW || '').split(',').filter(Boolean);
  for (const [name, ...pics] of L.SPOTS) {
    if (only.length && !only.includes(name)) continue;
    for (let i = 0; i < pics.length; i++) { await L.stand(page, pics[i]); await page.waitForTimeout(120); await page.screenshot({ path: `${L.SHOTS}/${name}${i ? i + 1 : ''}-${L.TAG}${process.env.TAGX || ''}${mob ? '-m' : ''}.png` }); }
  }
  L.summary(h);
};
