// clouds put everywhere round the diver, one to five of them: how dark does the frame get (cloud only; read back from the canvas)
const C = require('./common.js'), E = process.env;
module.exports = async (page, h) => {
  C.SIZES.small = [480, 300]; await C.open(page, h, E.MAP, 'small');
  const r = await page.evaluate(([at, rad, glow]) => {
    const d = __dive, { P, fx } = d, out = [], cv = d.renderer.domElement, c2 = document.createElement('canvas'); c2.width = 120; c2.height = 75; const g = c2.getContext('2d', { willReadFrequently: true });
    const hold = () => { P.pos.set(...at.slice(0, 3)); P.vel.set(0, 0, 0); P.yaw = at[3]; P.pitch = 0; P.stunT = 0; };
    const grab = () => { V.draw(); g.drawImage(cv, 0, 0, 120, 75); const a = g.getImageData(0, 0, 120, 75).data; const l = []; for (let i = 0; i < a.length; i += 4) l.push(a[i] * .2126 + a[i + 1] * .7152 + a[i + 2] * .0722); return l; };
    V.step(4, hold);
    const cases = [];
    for (const z of [-6, -4, -2, 0, 2, 3, 4, 5, 6, 8]) cases.push(['1 z' + z, [[0, 0.3, z]]]);
    for (const z of [2, 4, 5, 6]) cases.push(['5 wall z' + z, [[-4, 0, z], [4, 0, z], [0, 0, z], [-2, 2, z + 1], [2, 2, z + 1]]]);
    cases.push(['5 stacked z5', [[0, 0, 5], [0, 0.3, 5.5], [0.3, 0, 6], [-.3, 0, 6.5], [0, 0, 7]]]);
    cases.push(['5 on diver', [[0, 0, 0], [0, 0.3, .5], [0.3, 0, 1], [-.3, 0, -1], [0, 0, -2]]]);
    cases.push(['5 round', [[3, 0, 0], [-3, 0, 0], [0, 0, 3], [0, 0, -3], [0, 2, 0]]]);
    for (const [n, cl] of cases) { fx.inkClear(); const zero = P.pos.clone().multiplyScalar(0);
      const fy = Math.sin(at[3]), fz = Math.cos(at[3]);
      for (const [x, y, z] of cl) fx.ink(P.pos.clone().add({ x: fy * z + fz * x, y, z: fz * z - fy * x }), zero, rad, glow);
      const row = [n]; for (const t of [0.3, 0.7, 1.5]) { V.step(t, hold); P.inkT = 0;
        V.im.visible = false; const a = grab(); V.im.visible = true; const b = grab(); const m = (l) => l.reduce((s, v) => s + v, 0) / l.length;
        row.push(Math.round(m(b) / m(a) * 100) + '% dark' + Math.round(b.filter((v, i) => v < a[i] * 0.35).length / b.length * 100)); }
      out.push(row.join('  ')); }
    fx.inkClear(); return out;
  }, [E.AT.split(',').map(Number), +E.RAD, +(E.GLOW || 0)]);
  console.log(r.join('\n'));
};
