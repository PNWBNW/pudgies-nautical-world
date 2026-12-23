// review: page through Brinewick's opening card on a build with all three parts; log every page and who hides it
const { gotoMap } = require('/tmp/claude-0/s/926375762468/scratchpad/ch3c/release/derbyfix/work/t/unlock-helper.js');
module.exports = async (page, h) => {
  await gotoMap(page, h, 'rime'); await page.waitForFunction(() => window.__dive && window.__dive.story && window.__ch2); await page.waitForTimeout(600);
  await page.evaluate(() => {
    window.__log = [];
    const card = document.getElementById('story');
    new MutationObserver(() => __log.push(['cls', card.className, (document.getElementById('story-title').textContent), (__dive.G.time || 0).toFixed(2), new Error().stack.split('\n').slice(2, 5).join(' ')])).observe(card, { attributes: true, attributeFilter: ['class'] });
    const s2 = __ch2.story; if (s2) { const o = s2.say; s2.say = (...a) => { __log.push(['say', a[0], new Error().stack.split('\n').slice(2, 6).join(' ')]); return o.apply(s2, a); }; }
  });
  await page.evaluate(() => __dive.startDive());
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(1500);
    const c = await page.evaluate(() => ({ hidden: document.getElementById('story').classList.contains('hidden'), title: document.getElementById('story-title').textContent, text: document.getElementById('story-text').textContent.slice(0, 160), next: document.querySelector('#ch2-nav [data-go="1"]')?.textContent, dots: document.querySelectorAll('#ch2-nav .ch2-dots i').length, t: __dive.G.time.toFixed(2) }));
    console.log('PAGE', i, JSON.stringify(c));
    if (c.hidden) break;
    await page.tap('#ch2-nav [data-go="1"]');
  }
  const log = await page.evaluate(() => __log);
  for (const l of log) console.log('LOG', JSON.stringify(l).slice(0, 400));
};
