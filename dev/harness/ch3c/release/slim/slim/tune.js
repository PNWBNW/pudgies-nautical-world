const S = require('./studio.js');
const mk = ({ EE, SS, ...o }) => (s) => { if (SS) s = s.replace('Math.cos(Math.PI * t)', `Math.cos(Math.PI * Math.pow(t, ${SS}))`); for (const [k, v] of Object.entries(o)) { const n = s.replace(new RegExp('\\b' + k + ' = -?[0-9.]+'), k + ' = ' + v); if (n === s) throw new Error(k); s = n; } return s.replaceAll('1.85', String(EE ?? 1.85)); };
module.exports = async (page, h) => {
  const V = { x: (s) => s.replace('0.5277, RF = 0.5407, RB = 0.4777', '0.5284, RF = 0.5414, RB = 0.4784').replace('RH = 0.456', 'RH = 0.458').replace('t, 1.25)', 't, 1.35)').replace('0.62)', '0.64)') };
  await S.open(page, h, V);
  const mods = ['base', 'now', 'x'];
  console.log(await page.evaluate((ms) => ms.map((m) => { const p = S.M[m].PG.createPenguin(); const s = p.body.children.find((o) => o.userData.eggRatio); return m + ' ' + S.volume(s.geometry, new S.THREE.Matrix4(), s.geometry.index.count / 3).v.toFixed(4); }), mods));
  for (const [n, az] of [['front', 0.12], ['side', -Math.PI / 2 + 0.2], ['back', Math.PI]]) await S.shot(page, 'tune-' + n, mods.map((mod) => ({ mod, outfit: 'none', stance: 'up', args: { tread: 1 } })), { cam: [az, 0.08, 11], cols: 3, dx: 1.75 }, [1050, 420]);
};
