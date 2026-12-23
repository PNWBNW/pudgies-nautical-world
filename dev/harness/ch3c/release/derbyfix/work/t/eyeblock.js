  // --- eyes: big dark ovals lying IN the skin of the face, on the slope from the cheeks in to the muzzle, so both
  //     show head-on and nothing stands out past the head's outline. One white highlight each, on the upper, nose-ward
  //     part (it shows from the front and from the side). The lids are sheets over the eye, built shut and morphed
  //     open: the upper one comes down level (sleepy, a blink) with a dark lash along its edge, the lower one rises
  //     into a smiling arc. A blush under each eye ---
  const EYE = { sig: 7.66, a: 0.34, rf: 0.25, ru: 0.31, tilt: 0.14, wide: 1.2 };
  const eyeFrame = (() => {
    const e = 0.01, c = surf(EYE.sig, EYE.a).p;
    const dS = V3.mul(V3.sub(surf(EYE.sig + e, EYE.a).p, c), 1 / e), dA = V3.mul(V3.sub(surf(EYE.sig, EYE.a + e).p, c), 1 / e);
    const Ls = Math.hypot(...dS), La = Math.hypot(...dA);
    const rho = Math.atan2(-dS[1] / Ls, dA[1] / La) + EYE.tilt;   // the oval stands upright in the calm pose, then its nose-ward end is tipped up a little (a soft look)
    return { Ls, La, c: Math.cos(rho), s: Math.sin(rho) };
  })();
  // a point of the eye: x toward the nose, y up, in the eye's own plane, laid on the skin
  const eyePt = (s, x, y, off, sc = 1) => {
    const F = eyeFrame, a = EYE.a + ((x * F.s + y * F.c) * sc) / F.La;
    return surf(EYE.sig + ((x * F.c - y * F.s) * sc) / F.Ls, s > 0 ? a : Math.PI - a, off);
  };
  for (const s of [1, -1]) {
    const EN = 10;
    const ev = (x, y, off) => { const v = eyePt(s, x, y, off); return { ...v, puff: V3.sub(eyePt(s, x, y, off, EYE.wide).p, v.p), ch: CH.eye }; };
    const ring = (k, off) => Array.from({ length: EN }, (_, i) => { const th = (i / EN) * TAU; return ev(Math.cos(th) * EYE.rf * k, Math.sin(th) * EYE.ru * k, off); });
    const c0 = ev(0, 0, 0.02), r1 = ring(0.6, 0.018), r2 = ring(1, 0.008);
    for (let i = 0; i < EN; i++) { const j = (i + 1) % EN; tri(body, c0, r1[i], r1[j], SLOT.eye); quad(body, r1[i], r2[i], r2[j], r1[j], SLOT.eye); }
    // the highlight
    const H = { x: 0.085, y: 0.125, rx: 0.08, ry: 0.09 };
    const hv = (x, y, off) => { const v = eyePt(s, H.x + x, H.y + y, off); return { ...v, puff: V3.sub(eyePt(s, H.x + x * 1.25, H.y + y * 1.25, off, EYE.wide).p, v.p), ch: CH.eye }; };
    const hc = hv(0, 0, 0.034);
    const hr = Array.from({ length: 6 }, (_, i) => { const th = (i / 6) * TAU; return hv(Math.cos(th) * H.rx, Math.sin(th) * H.ry, 0.027); });
    for (let i = 0; i < 6; i++) tri(body, hc, hr[i], hr[(i + 1) % 6], SLOT.shine, 0, 1);
    // the lids. `home`: 1 the upper lid (it lives along the eye's top edge), -1 the lower. rows: how far down (up) the eye
    // each row of the sheet lies when the lid is shut.
    const LID = 1.1, cols = [-1, -0.55, 0, 0.55, 1];
    const lid = (home, rows, off, ch, slotOf) => {
      const g = cols.map((f) => rows.map((r) => {
        const half = Math.sqrt(Math.max(0, 1 - f * f)) * EYE.ru * LID, x = f * EYE.rf * LID, y0 = home * half, y1 = y0 - home * r * 2 * half;
        const v = eyePt(s, x, y1, off), o = eyePt(s, x, y0, off), m = eyePt(s, x, (y0 + y1) / 2, off), puff = V3.sub(o.p, v.p);
        return { ...v, puff, bow: V3.sub(m.p, V3.add(v.p, V3.mul(puff, 0.5))), ch };
      }));
      for (let i = 0; i + 1 < cols.length; i++) for (let r = 0; r + 1 < rows.length; r++) quad(body, g[i][r], g[i + 1][r], g[i + 1][r + 1], g[i][r + 1], SLOTID(slotOf(r)));
    };
    lid(1, [0, 0.42, 0.84, 1], 0.046, CH.lidU, (r) => (r === 2 ? 'eye' : 'body'));
    lid(-1, [0, 0.5, 1], 0.042, CH.lidD, () => 'body');
    disc(body, 8.05, s > 0 ? -0.5 : Math.PI + 0.5, 0.125, 'blush', { off: 0.012, n: 7, sq: 1.25, ch: CH.blush, grow: 0.3 });
    // a nostril
    disc(body, 9.72, s > 0 ? 0.95 : Math.PI - 0.95, 0.04, 'eye', { off: 0.012, n: 4, sq: 1.4 });
  }
  // --- a smile along each side of the muzzle: its corner curls up into the cheek (and can be let down) ---
  for (const s of [1, -1]) {
    const A = (a) => (s > 0 ? a : Math.PI - a), ms = [8.5, 8.9, 9.35, 9.78], ma = [0.02, -0.4, -0.6, -0.62], flat = [-0.5, -0.56, -0.6, -0.62], th = [0.1, 0.24, 0.24, 0.2];
    const pt = (i, lo) => { const v = surf(ms[i], A(ma[i] - (lo ? th[i] : 0)), 0.014), f = surf(ms[i], A(flat[i] - (lo ? th[i] : 0)), 0.014); return { ...v, puff: V3.sub(f.p, v.p), ch: CH.mouth }; };
    for (let i = 0; i + 1 < ms.length; i++) quad(body, pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1), SLOT.eye);
  }
  // ... and round the front of the muzzle, under the nose, so it smiles head-on too
  {
    const as = [-0.62, -1.05, -Math.PI / 2, -Math.PI + 1.05, -Math.PI + 0.62], at = (a, k) => cap(Math.cos(a) * k, Math.sin(a) * k);
    for (let i = 0; i + 1 < as.length; i++) quad(body, at(as[i], 0.88), at(as[i + 1], 0.88), at(as[i + 1], 0.7), at(as[i], 0.7), SLOT.eye);
  }
  // ... and a small round "o" for when it is startled (shut, and so not there, the rest of the time)
  {
    const O = { y: -0.3, rx: 0.2, ry: 0.24 }, c = cap(0, O.y, 0.02), n = 6;
    const rim = Array.from({ length: n }, (_, i) => { const th = (i / n) * TAU, v = cap(Math.cos(th) * O.rx, O.y + Math.sin(th) * O.ry, 0.02); return { ...v, puff: V3.sub(c.p, v.p), ch: CH.gasp }; });
    for (let i = 0; i < n; i++) tri(body, { ...c, ch: CH.gasp }, rim[i], rim[(i + 1) % n], SLOT.eye);
  }
