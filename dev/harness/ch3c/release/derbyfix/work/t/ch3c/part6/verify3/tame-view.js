// verify3: "you watch the animal, not a meter". From the player's own fixed taming camera, can the tell be seen? For
// every tell frame: is the stallion's snout (mouth anchor) and its tail tip on screen, and is the line of sight to it
// blocked by the rider (a ray from the camera hits the penguin first)? Also: the calm arc never sits over the head; the
// HUD shows nothing else; the camera does not move while it bucks. Several headings (the camera follows your heading).
const L = require('./vlib.js');
const M = process.argv.includes('--mobile') ? '-m' : '';
module.exports = async (page, h) => {
  if (!M) await page.setViewportSize({ width: 844, height: 390 });
  await L.boot(page, h, L.seed5('catch', { grapes: 0, talked: ['hello', 'hattie', 'dusty', 'tip-tame'] }));
  const all = [];
  for (const heading of [0, 1.2, 2.6, 4.2]) {
    const r = await L.ev(page, (heading) => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, C = c3.C, st = d.input.state, cam = d.camera, V = B.V;
      const tame = p.tame, S = p.stallion;
      const W = C.L.weeds[1], hs = S.wild[3];
      S.claim(hs, 'tame'); hs.pos.set(W.x + 2, -1.6, W.z); hs.yaw = heading + 0.7;
      for (let i = 0; i < 6; i++) { P.pos.set(hs.pos.x - Math.sin(heading) * 1.5, -0.35, hs.pos.z - Math.cos(heading) * 1.5); P.vel.set(0, 0, 0); P.yaw = heading; P.pitch = 0; B.tick(); }
      c3.ch3.setStep('tame'); c3.ch3.patch({ trust: 0 }); tame.start(hs, {});
      const mesh = hs.group.getObjectByName('stallion'); const bones = mesh.skeleton.bones.filter((b) => /^tail\d+$/.test(b.name));
      const tailTip = bones.sort((a, b) => +b.name.slice(4) - +a.name.slice(4))[0];
      return { ok: true, tail: tailTip && tailTip.name };
    }, heading).catch((e) => ({ err: String(e) }));
    // (the raycaster: from three, through the scene's module) — built in the page below
    const res = await L.ev(page, () => {
      const d = window.__dive, P = d.P, B = window.__b, c3 = window.__ch3, p = c3.parts, st = d.input.state, cam = d.camera, V = B.V, tame = p.tame;
      const hs = tame.h; const mesh = hs.group.getObjectByName('stallion');
      const tailTip = mesh.skeleton.bones.filter((b) => /^tail\d+$/.test(b.name)).sort((a, b) => +b.name.slice(4) - +a.name.slice(4))[0];
      const pg = d.penguin.root;
      const pgMeshes = []; pg.traverse((o) => { if (o.isMesh && o.visible) pgMeshes.push(o); });
      // a cheap "occluded by the rider" test: the penguin meshes' world bounding spheres vs the camera->target segment
      const occl = (tgt) => {
        const o = cam.position, dir = tgt.clone().sub(o), len = dir.length(); dir.normalize();
        for (const m of pgMeshes) {
          if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
          const s = m.geometry.boundingSphere.clone().applyMatrix4(m.matrixWorld);
          const t = s.center.clone().sub(o).dot(dir); if (t < 0 || t > len) continue;
          const dd = o.clone().addScaledVector(dir, t).distanceTo(s.center); if (dd < s.radius * 0.85) return m.name || 'pg';
        }
        return null;
      };
      const onScreen = (v) => { const q = v.clone().project(cam); return Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.95 && q.z < 1; };
      const LEAN = { left: [1, 0], right: [-1, 0], breach: [0, 1], dive: [0, -1] };
      const per = {}; let lastT = null, camMove = 0, camTurn = 0, prevPos = null, prevDir = null, arcOverHead = 0, frames = 0;
      for (let i = 0; i < 30 * 60 && tame.busy && tame.state !== 'tamed' && tame.state !== 'naming'; i++) {
        // a good rider (so it goes on): lean right after the tell's middle
        const ph = tame.state, bk = tame.buck;
        if (ph === 'tell' && tame.phaseT > 0.35 || ph === 'strike' && tame.phaseT < 0.2) { st.lookX = LEAN[bk][0]; st.lookY = LEAN[bk][1]; } else { st.lookX = 0; st.lookY = 0; }
        const poll0 = d.input.poll; d.input.poll = (dt) => { const lx = st.lookX, ly = st.lookY; poll0(dt); st.lookX = lx; st.lookY = ly; };
        B.tick(); d.input.poll = poll0;
        if (ph === 'tell' && tame.state === 'tell') {
          frames++;
          const mouth = hs.s.mouthAnchor.getWorldPosition(new V()), tail = tailTip.getWorldPosition(new V());
          const k = per[bk] || (per[bk] = { n: 0, headHidden: 0, tailHidden: 0, headOff: 0, tailOff: 0, bothHidden: 0 });
          k.n++;
          const hh = occl(mouth) || !onScreen(mouth), th = occl(tail) || !onScreen(tail);
          if (occl(mouth)) k.headHidden++; if (!onScreen(mouth)) k.headOff++; if (occl(tail)) k.tailHidden++; if (!onScreen(tail)) k.tailOff++; if (hh && th) k.bothHidden++;
          // the arc over the head?
          const arc = document.getElementById('ch3-tame').getBoundingClientRect(), q = mouth.clone().project(cam), hx = (q.x * 0.5 + 0.5) * innerWidth, hy = (-q.y * 0.5 + 0.5) * innerHeight;
          if (hx > arc.left && hx < arc.right && hy > arc.top && hy < arc.bottom) arcOverHead++;
        }
        if (tame.state !== 'rise') {
          const dir = cam.getWorldDirection(new V());
          if (prevPos) { camMove = Math.max(camMove, cam.position.distanceTo(prevPos)); camTurn = Math.max(camTurn, Math.acos(Math.min(1, dir.dot(prevDir))) * 57.3); }
          prevPos = cam.position.clone(); prevDir = dir;
        }
      }
      st.lookX = 0; st.lookY = 0;
      const out = { per, frames, arcOverHead, camMove: +camMove.toFixed(3), camTurn: +camTurn.toFixed(2), state: tame.state };
      if (tame.busy) { tame.tameNow(); for (let i = 0; i < 70; i++) B.tick(); }
      if (tame.state === 'naming') tame.name(tame.info.names[0]);
      for (let i = 0; i < 5; i++) B.tick();
      if (p.story.open) p.story.hide();
      // hop off, free it again for the next heading (back into the herd as a wild one is not needed: use another)
      if (p.ride.mounted) p.ride.dismount('t');
      c3.ch3.setStep('catch');
      for (let i = 0; i < 10; i++) B.tick();
      return out;
    });
    console.log('heading', heading, JSON.stringify(res));
    all.push({ heading, ...res });
  }
  // a shot of each tell from heading 0 again, mid-tell (with the real view)
  const agg = {};
  for (const r of all) for (const [b, k] of Object.entries(r.per)) { const a = agg[b] || (agg[b] = { n: 0, headHidden: 0, tailHidden: 0, bothHidden: 0, headOff: 0 }); a.n += k.n; a.headHidden += k.headHidden; a.tailHidden += k.tailHidden; a.bothHidden += k.bothHidden; a.headOff += k.headOff; }
  console.log('aggregate', JSON.stringify(agg));
  const share = (b, f) => (agg[b] ? +(agg[b][f] / agg[b].n).toFixed(2) : null);
  for (const b of ['left', 'right', 'breach', 'dive']) L.check(`tell "${b}": the snout or tail is in sight for most of the tell (both hidden < 25% of tell frames)`, agg[b] && agg[b].bothHidden / agg[b].n < 0.25, `head hidden ${share(b, 'headHidden')}, tail hidden ${share(b, 'tailHidden')}, both ${share(b, 'bothHidden')}, head off-screen ${share(b, 'headOff')}`);
  for (const b of ['left', 'right']) L.check(`tell "${b}": the head (where the doc draws it) is not hidden behind the rider (< 35% of frames)`, agg[b] && agg[b].headHidden / agg[b].n < 0.35, `head hidden ${share(b, 'headHidden')}`);
  L.check('the calm arc never sits over the head during a tell', all.every((r) => r.arcOverHead === 0), all.map((r) => r.arcOverHead).join(' '));
  L.check('the camera is fixed while it bucks (< 0.05 m and < 1 deg a frame)', all.every((r) => r.camMove < 0.05 && r.camTurn < 1), all.map((r) => r.camMove + '/' + r.camTurn).join(' '));
  L.summary(h);
};
