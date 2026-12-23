// Exit criteria 1 and 2, in numbers: volume 0.81 of the first egg's, width 0.89, height, closed skin; every worn piece on the skin as on the base; no more
// triangles or draw calls. bash slim/run.sh ch3c/release/slim/lean/fit.js [--mobile]
const S = require('./studio.js'), PI = Math.PI;
const FLOAT = 0.02, TOL = 0.005;   // metres: worn things float no more than 2 cm (or no more than on the base), and cut in no more than on the base (5 mm of grace)
module.exports = async (page, h) => {
  await S.open(page, h); await page.evaluate(require('./fitlib.js'));
  // ---- volume, height, closed ----
  const V = await page.evaluate(() => {
    const { THREE, M, volume, folkOf } = S, out = {};
    for (const mod of ['base', 'now']) {
      const o = (out[mod] = {});
      for (const outfit of ['snorkel', 'scuba', 'none']) { const p = M[mod].PG.createPenguin(); p.setOutfit(outfit); const s = p.body.children.find((x) => x.userData.eggRatio); o['player/' + outfit] = volume(s.geometry, new THREE.Matrix4(), s.geometry.index.count / 3); o['player/' + outfit].tall = o['player/' + outfit].h[2]; }
      for (const f of folkOf(mod).list) for (const pose of Object.keys(f.poses)) { const q = f.poses[pose], m = new THREE.Matrix4().makeScale(f.mesh.scale.x, f.mesh.scale.y, f.mesh.scale.z).multiply(q.M); const r = volume(q.near, m, 60 * 48 * 2); r.tall = volume(q.near, new THREE.Matrix4().makeScale(q.M.getMaxScaleOnAxis() * f.h, q.M.getMaxScaleOnAxis() * f.h, q.M.getMaxScaleOnAxis() * f.h), 60 * 48 * 2).h[2]; o[f.id + '/' + pose] = r; }
    }
    return out;
  });
  for (const k of Object.keys(V.base)) { const b = V.base[k], n = V.now[k], r = n.v / b.v, t = n.tall / b.tall; const j = k.startsWith('jinx'), w = n.h[0] / b.h[0]; S.check(`volume ${k}`, r >= 0.795 && r <= (j ? 0.86 : 0.825) && w > 0.88 && w < (j ? 0.94 : 0.9) && b.open === 0 && n.open === 0 && n.v > 0, `${r.toFixed(4)} of the base (${b.v.toFixed(3)} -> ${n.v.toFixed(3)} m3), width ${w.toFixed(3)}, closed`); S.check(`height ${k}`, Math.abs(t - 1) <= 0.005, `${t.toFixed(4)}`); }
  // whole standing height, hat and feet included
  const H = await page.evaluate(() => ['base', 'now'].map((mod) => S.folkOf(mod).list.map((f) => { const g = f.poses[Object.keys(f.poses).at(-1)]; return (g.top - g.bottom) * f.h; })));
  S.check('folk: hat top to soles (or seat) within 0.5%', H[0].every((x, i) => Math.abs(H[1][i] / x - 1) <= 0.005), H[1].map((x, i) => (x / H[0][i]).toFixed(4)).join(' '));
  // ---- what is worn ----
  const poses = { tread: { stance: 'up', args: { tread: 1 } }, wade: { stance: 'up', args: { tread: 1, speed: 3 } }, idle: { args: { speed: 0 } }, cruise: { args: { speed: 6 } }, turn: { args: { speed: 4, turn: 2.2 } }, dash: { args: { speed: 14, dashing: true } }, charge: { args: { speed: 1, charge: 1 } }, dive: { rx: 1.2, args: { speed: 5 } }, climb: { rx: -1.2, args: { speed: 5 } }, ride: { stance: 'ride', args: { ride: 1, speed: 3 } }, leap: { rx: -0.5, args: { speed: 9, leap: 1 } }, stunned: { args: { speed: 1, stunned: true } } };
  const judge = (tag, R) => {
    const bad = []; let spurs = "", worstK = "", carried = 0, worstF = 0, worstC = 0;
    for (const k of Object.keys(R.base)) {
      const [b0, b1] = R.base[k], [n0, n1] = R.now[k] || [9, 9];
      const f = n0 - Math.max(FLOAT, b0), c = Math.max(0, -n0) - Math.max(0, -b0);
      worstF = Math.max(worstF, n0 > FLOAT ? n0 - b0 : 0); if (c > worstC) { worstC = c; worstK = k; }
      if (k.includes('dfe6f0')) {   // (Jinx's spurs ride on the feet: near the foot, and no deeper in the skin than anything else)
        const [cb, cn] = [R.carry.base[k], R.carry.now[k]]; carried++; spurs += ` spur ${(cb * 100).toFixed(1)}->${(cn * 100).toFixed(1)} cm off the foot`;
        if (cn > 0.02) bad.push(`${k} off the foot`); if (c > TOL) bad.push(`${k} ${(-n0 * 100).toFixed(1)} cm deep in the skin`); continue;
      }
      if (b0 > FLOAT && n0 > FLOAT && R.carry) {   // (it never touched the skin: it rides on something else worn, and must still)
        const [cb, cn] = [R.carry.base[k], R.carry.now[k]]; carried++;
        if (cn > Math.max(cb + 0.003, 0.004)) bad.push(`${k} off what carries it ${(cb * 100).toFixed(1)}->${(cn * 100).toFixed(1)} cm`); continue;
      }
      if (f > TOL || c > TOL) bad.push(`${k} gap ${(b0 * 100).toFixed(1)}->${(n0 * 100).toFixed(1)} cm, mean ${(b1 * 100).toFixed(1)}->${(n1 * 100).toFixed(1)}`);
    }
    S.check(`worn: ${tag}`, !bad.length && Object.keys(R.base).length === Object.keys(R.now).length, bad.length ? bad.join('; ') : `${Object.keys(R.base).length} pieces (${carried} ride on others); cuts in at most ${(worstC * 1000).toFixed(1)} mm more${worstC > 0.0005 ? ` (${worstK})` : ""}${spurs}`);
  };
  for (const outfit of ['none', 'snorkel', 'scuba']) for (const hat of [0, 1]) for (const [pn, pc] of Object.entries(poses)) {
    const R = await page.evaluate(([c]) => { const out = {}; for (const mod of ['base', 'now']) { const it = S.build({ ...c, mod, t: 1.5 }), acc = {}; for (let m = 0; m < 4; m++) { for (let i = 0; i < 9; i++) it.step(); for (const [k, [a, b]] of Object.entries(F.player(it))) { const p = acc[k]; acc[k] = p ? [Math.min(p[0], a), (p[1] * m + b) / (m + 1)] : [a, b]; } } out[mod] = acc; const pts = []; F.player(it, pts); (out.carry ??= {})[mod] = [pts]; } const far = Object.keys(out.base).filter((k) => out.base[k][0] > 0.02 || k.includes('dfe6f0')); for (const m of ['base', 'now']) out.carry[m] = F.carried(out.carry[m][0], far); return out; }, [{ ...pc, outfit, hat }]);
    judge(`${outfit}${hat ? '+hat' : ''} ${pn}`, R);
  }
  const ids = await page.evaluate(() => S.folkOf('now').list.map((f) => [f.id, Object.keys(f.poses)]));
  for (const [id, ps] of ids) for (const pose of ps) { const R = await page.evaluate(([id, pose]) => { const out = {}; for (const mod of ['base', 'now']) { const acc = {}; for (const ph of [0, 1.57, 3.14, 4.71]) for (const [k, [a, b]] of Object.entries(F.folk(mod, id, pose, ph))) { const p = acc[k]; acc[k] = p ? [Math.min(p[0], a), b] : [a, b]; } out[mod] = acc; const pts = []; F.folk(mod, id, pose, 0, pts); (out.carry ??= {})[mod] = [pts]; } const far = Object.keys(out.base).filter((k) => out.base[k][0] > 0.02 || k.includes('dfe6f0')); for (const m of ['base', 'now']) out.carry[m] = F.carried(out.carry[m][0], far); return out; }, [id, pose]); judge(`${id} ${pose}`, R); }
  // ---- the counts ----
  for (const [o, hat] of [['none', 0], ['snorkel', 0], ['snorkel', 1], ['scuba', 0], ['scuba', 1]]) { const [b, n] = await page.evaluate(([o, hat]) => [S.meshStats(o, hat, 'base'), S.meshStats(o, hat, 'now')], [o, hat]); S.check(`counts ${o}${hat ? '+hat' : ''}`, n.tris <= b.tris && n.calls <= b.calls && n.meshes <= b.meshes && n.built <= b.built, `${b.tris} -> ${n.tris} tris, ${b.calls} -> ${n.calls} calls`); }
  const fc = await page.evaluate(() => ['base', 'now'].map((mod) => S.folkOf(mod).list.reduce((a, f) => { for (const q of Object.values(f.poses)) a += q.geo.attributes.position.count / 3 + q.near.index.count / 3 + q.far.index.count / 3; return a; }, 0)));
  S.check('counts: the folk, every pose', fc[1] <= fc[0], fc.join(' -> '));
  S.summary();
};
