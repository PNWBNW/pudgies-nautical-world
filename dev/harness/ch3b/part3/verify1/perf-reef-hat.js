// vfy/perf-reef.js with the hat held and worn (relics.hat, traded), to price the hat at the reef's busiest view.
const V = require('./vlib.js');
const perf = require('../../../vfy/perf-reef.js');
module.exports = async (page, h) => {
  await V.seed(page, h, V.ch2Done({ relics: { ...V.RELICS2, hat: true, saddle: true, bridle: true }, ch3: { step: 'arrive', seenOpening: true, traded: true, talked: [], grapes: 0, trust: 0, snailsCarried: [], mended: 0, helpedAbe: null, derbyWon: false, tries: 0, done: false } }), 'reef');
  page.once('load', () => {});
  await perf(page, h);
  console.log('HAT visible at end', await page.evaluate(() => window.__dive.penguin.hat.visible));
};
