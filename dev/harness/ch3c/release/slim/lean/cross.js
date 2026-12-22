// gear against gear in the poses of the nits: how deep the lamp, the brim, the valve, the bag and the flippers go into one another (cm), base and now
const S = require('./studio.js');
const src = require('fs').readFileSync(__dirname + '/verify1/m.js', 'utf8'), tools = src.slice(src.indexOf('const T = S.THREE, W ='), src.indexOf('\n  });\n  const cm'));
module.exports = async (page, h) => { await S.open(page, h); await page.evaluate(tools + ';0');
  const P = { idle: { args: {} }, cruise: { args: { speed: 7 } }, turnL: { args: { speed: 5, turn: 3 } }, turnR: { args: { speed: 5, turn: -3 } }, dash: { args: { speed: 14, dashing: true } }, charge: { args: { charge: 1 } }, tread: { stance: 'up', args: { tread: 1 } }, up: { rx: -1.35, args: { speed: 5 } } };
  for (const [n, c] of Object.entries(P)) { const r = await page.evaluate((c) => { const [a, b] = ['base', 'now'].map((m) => W.cross(W.player(m, { outfit: 'scuba', hat: 1, t: 1.6, ...c }))), o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (/hat#|(caf|bb)#19.* in satchel|satchel.* in \w+#1[89]/.test(k) || /\#14\.[1-9]|\#13/.test(k)) if (Math.abs((a[k] || [0, 0])[1] - (b[k] || [0, 0])[1]) > 0.3) o[k] = [(a[k] || [0, 0])[1], (b[k] || [0, 0])[1]]; return o; }, c); console.log(n, JSON.stringify(r)); }
};
