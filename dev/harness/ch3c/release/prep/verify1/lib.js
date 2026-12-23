const S = '/tmp/claude-0/s/926375762468/scratchpad/', L = require(S + 'ch3c/part8/lib.js');
const OUT = __dirname + '/shots/', T = process.env.TAG || 'v1'; require('fs').mkdirSync(OUT, { recursive: true });
module.exports = { S, L, OUT, T, snap: (page, n) => page.screenshot({ path: `${OUT}${n}-${T}.png`, scale: 'css' }) };
