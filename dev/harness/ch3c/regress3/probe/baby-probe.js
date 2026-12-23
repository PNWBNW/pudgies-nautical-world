// regress3 probe: v2baby's opening on the build, dumping what BUBBLE by Hollis does at 'done' (chapter done, s7 carried)
const L = require('../../part9/verify2/v2lib.js');
module.exports = async (page, h) => {
  await page.setViewportSize({ width: 960, height: 540 });
  const six = ['s1', 's2', 's3', 's4', 's5', 's6'];
  await L.gotoWV(page, h, L.seedV('done', { done: true, derbyWon: true, snailsCarried: ['s7'], talked: ['hollis', 'mama'] }, { snailsGiven: six, wandererFound: true }, { snails: six, wanderer: true }));
  await L.dive(page, 'snorkel'); await L.v2(page);
  const vis = () => page.evaluate(() => ({ open: window.__ch3.parts.story.open, title: document.getElementById('story-title')?.textContent, ending: (() => { const e = document.getElementById('ch3-ending'); return e ? !e.classList.contains('hidden') : null; })(), mode: window.__dive.G.mode, paused: window.__dive.G.paused }));
  console.log('after dive', JSON.stringify(await vis()));
  const tf = await L.toFolk(page, 'hollis');
  console.log('toFolk', JSON.stringify(tf));
  console.log('rows', JSON.stringify(await page.evaluate(() => { const a = window.__ch3.C.act, P = window.__dive.P; return { best: a.best && a.best.id, rows: a.rows.map((r) => [r.id, r.word, r.near(P)]).filter((r) => r[2] !== null) }; })));
  console.log('before press', JSON.stringify(await vis()));
  await page.evaluate(() => window.__b.press('b'));
  console.log('after press', JSON.stringify(await vis()));
  await page.evaluate(() => { for (let i = 0; i < 8; i++) window.__b.tick(); });
  console.log('after ticks', JSON.stringify(await vis()), JSON.stringify(await page.evaluate(() => window.__ch3.parts.snails.state())).slice(0, 300));
};
