const a = require('./logs/dump-base.json'), b = require('./logs/dump-new.json');
let n = 0, i = 0; const ch = []; for (let x = -180; x <= 180; x += 2) for (let z = -180; z <= 180; z += 2, i++) if (Math.abs(a.floor[i] - b.floor[i]) > 0.005) { n++; ch.push([x, z, a.floor[i], b.floor[i]]); }
console.log('floor pts changed', n, 'x', Math.min(...ch.map(c => c[0])), Math.max(...ch.map(c => c[0])), 'z', Math.min(...ch.map(c => c[1])), Math.max(...ch.map(c => c[1])), 'max', Math.max(...ch.map(c => c[2] - c[3])), 'raised', ch.filter(c => c[3] > c[2]).length);
console.log('counts', a.inst.length, b.inst.length); const near = (x, z) => ch.some(c => Math.hypot(c[0] - x, c[1] - z) < 2.5);
let moved = 0; const mv = [], gap = []; const key = (t) => t[0] + '/' + t[2]; const B = new Map(b.inst.map((t) => [key(t), t])); for (const t of a.inst) { const u = B.get(key(t)); if (!u) { console.log('gone', t); continue; } if (Math.hypot(t[3] - u[3], t[4] - u[4], t[5] - u[5]) > 0.02) mv.push([t, u]); if (near(t[3], t[5]) && Math.abs((t[4] - t[6]) - (u[4] - u[6])) > 0.05) gap.push([t, u]); }
console.log('instances moved', mv.length); for (const [t, u] of mv.slice(0, 60)) console.log(' mv', t.join(' '), '=>', u.slice(3).join(' '));
console.log('near change with a new gap', gap.length); for (const g of gap.slice(0, 30)) console.log(' gap', g[0].join(' '), '=>', g[1].slice(3).join(' '));
console.log('col', a.col.length, b.col.length, a.col.map((t, i) => [t, b.col[i]]).filter(([t, u]) => JSON.stringify(t) !== JSON.stringify(u)).map(x => JSON.stringify(x)).join('\n'));
console.log('shells', a.shells.map((t, i) => [t, b.shells[i]]).filter(([t, u]) => JSON.stringify(t) !== JSON.stringify(u)).map(x => JSON.stringify(x)).join('\n'));
const LB = new Map(b.lm.map((t) => [t[0], t])); console.log('lm', a.lm.length, b.lm.length); for (const t of a.lm) { const u = LB.get(t[0]); if (!u || JSON.stringify(t) !== JSON.stringify(u)) console.log(' lm', JSON.stringify(t), JSON.stringify(u)); }
