// Chapter two, step 4: the old clam on its ledge under the crowned berg (rime.js landmarks.clam, 26 m down).
// A giant clam carved with the Shardbearer's mark, ringed by four stone sockets that light in turn from the hinge.
// Swim close and slow with treasures in the satchel and a placing tray slides up: tap a treasure and it floats in 3D
// to the next empty socket; tap a placed one and it comes back. The fourth one checks the order at once:
//  right (the order of Brinewick's story) -> the sockets light one by one, the clam groans open, a heavy key glows inside;
//    it lifts out and flies to the diver (at once if you swim in, else a moment after the lid is up) -> ch2.takeKey(),
//    and the four treasures follow it out of their sockets into the satchel (kept: saved.relics) -> the key card -> the
//    "Chapter two complete" screen. From then on the clam stays open and empty, with a soft glow (also after a reload).
//  wrong -> the clam gulps them, snaps shut in a burst of bubbles and sand -> ch2.scatter() -> pups.scatter(lost, mouth).
// Everything it knows comes from ch2 (held, placed, wrong, key, done); the only thing it keeps itself is the time spent
// on the Rime Coast before the key (load/write: saved.ch2clam), for the ending's stats.
//
// export function createClam(scene, world, fx, audio, ch2, opts) -> { update, open, trayOpen, hold, ... }
//   opts.pups   the pups API (scatter(objs, from), stats?.intercepted), required
//   opts.hud    for toasts (optional)        opts.pause(on)  pauses the game under the cards (optional)
//   opts.save() (optional: ch2's 'change' saves progress; this saves that the key card was seen)
import * as THREE from '../vendor/three.module.min.js';
import { OBJECTS, OBJECT_INFO } from './ch2state.js';
import { treasureImage, TREASURE_LINE } from './treasures.js';
import { SYMBOL_SVG, SYMBOL_NAME } from './ch2story.js';
import { clamp, lerp, smoothstep, damp } from './util.js';

const DEG = Math.PI / 180;
const SOCKET_A = [150, 64, -64, -150].map((d) => d * DEG);   // around the clam from the hinge (1) to the hinge (4), the front left open
const SC = 1.45;               // the clam's size: about 5 m across, 3.5 m deep
const SOCKET_R = 5.3;          // metres from the clam's middle
const SOCKET_H = 0.95;         // the cup's rim above the floor
const REST_H = 0.55;           // a placed treasure floats this far above the cup
const OPEN_ANGLE = 64 * DEG;   // the lid, fully open
const TRAY_IN = 6.5, TRAY_OUT = 8.4, SLOW = 2.8;   // the tray: closer than TRAY_IN and slower than SLOW opens it; past TRAY_OUT closes it
const SHOW_FAR = 75;           // drawn only within this of the diver
const LIFT = 0.45, KEY_FLY = 0.8, OBJ_START = 0.75, OBJ_GAP = 0.32, OBJ_FLY = 0.85;   // keyfix: taking the key (s): the lift, its flight, then the four after it
const SOCKET_REST = 0.3, EMPTY_GLOW = 0.28;   // keyfix: the empty sockets' rings and the open, empty shell: a soft glow
const KEY_TEXT = 'The key is cold, heavy and old, with the Shardbearer\'s mark on the bow. It doesn\'t belong to anything under the sea. Somewhere back on shore, a door has been waiting for it.';
const right = (list) => list.length === OBJECTS.length && list.every((o, i) => o === OBJECTS[i]);

// ---------- geometry helpers ----------
// merge parts into one vertex-coloured geometry; a part can paint its own vertices (paint(x, y, z, color) in its own frame)
function bake(parts) {
  const pos = [], nor = [], col = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    p.set(...(part.pos || [0, 0, 0])); e.set(...(part.rot || [0, 0, 0])); q.setFromEuler(e);
    if (Array.isArray(part.scale)) s.set(...part.scale); else s.setScalar(part.scale ?? 1);
    m.compose(p, q, s); nm.getNormalMatrix(m);
    const gp = g.attributes.position, gn = g.attributes.normal, gc = g.attributes.color;
    for (let i = 0; i < gp.count; i++) {
      v.fromBufferAttribute(gp, i);
      if (part.paint) part.paint(v.x, v.y, v.z, c.set(part.color ?? 0xffffff)); else if (gc) c.fromBufferAttribute(gc, i); else c.set(part.color ?? 0xffffff);
      v.applyMatrix4(m); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
      col.push(c.r, c.g, c.b);
    }
    if (g !== part.geo) g.dispose();
    part.geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

// One valve of the clam: a dome, wide and shallow, with big rounded folds fanning out from the hinge (at the back, -z)
// and a zigzag lip. The two valves share the lip exactly, so closed they bite together.
const VW = 1.75, VD = 1.2;   // half width, half depth (m)
function valveGeo(top) {
  const g = new THREE.SphereGeometry(1, 72, 18, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  const cream = new THREE.Color(0xfff1dc), lilac = new THREE.Color(0x9f84ee), band = new THREE.Color(0x9c84de), lip = new THREE.Color(0x2fd3e3), spot = new THREE.Color(0xc6fdff), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rim = 1 - y;
    const psi = Math.atan2(x, z + 1.02);              // the fan's angle round the hinge
    const rib = Math.cos(psi * 7);
    const far = clamp(Math.hypot(x, z + 1) / 2, 0, 1);  // 0 at the hinge .. 1 at the front lip
    const bulge = 1 + 0.11 * rib * smoothstep(0.05, 0.85, rim) * far;
    x *= bulge * VW; z *= bulge * VD;
    const corr = 0.1 * rib * Math.sin(rim * Math.PI) * far;   // the folds, in relief (nothing at the crown or the lip)
    let yy = (top ? y * 0.78 + corr : -y * 0.9 - corr) + 0.3 * rib * rim * rim * far;
    p.setXYZ(i, x, yy, z);
    // colour: cream and lilac folds, darker growth bands, a turquoise spotted lip (the mantle peeping out)
    c.copy(cream).lerp(lilac, smoothstep(-0.35, 0.35, rib) * 0.9 * smoothstep(0.02, 0.25, rim));
    if ((far * 6) % 1 < 0.13 && rim > 0.15) c.lerp(band, 0.35);
    if (rim > 0.9) { c.copy(lip); if (Math.sin(x * 14) * Math.sin(z * 12 + 1) > 0.55) c.copy(spot); }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  if (!top) {   // mirrored: turn the triangles back round so the outside still faces out
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// The Shardbearer's mark: a jagged shard inside a ring, with three short rays above it.
const SHARD_PTS = [[0, 0.27], [0.1, 0.07], [0.055, -0.03], [0.08, -0.25], [-0.05, -0.12], [-0.11, 0.05]];
function markShapes(scale = 1) {
  const ring = new THREE.Shape(); ring.absarc(0, 0, 0.36 * scale, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.3 * scale, 0, Math.PI * 2, true); ring.holes.push(hole);
  const shard = new THREE.Shape(SHARD_PTS.map(([x, y]) => new THREE.Vector2(x * scale, y * scale)));
  const rays = [-0.5, 0, 0.5].map((a) => {
    const s = new THREE.Shape(), r0 = 0.4 * scale, r1 = 0.52 * scale, w = 0.035 * scale, ca = Math.cos(a + Math.PI / 2), sa = Math.sin(a + Math.PI / 2), px = -sa * w, py = ca * w;
    s.moveTo(ca * r0 + px, sa * r0 + py); s.lineTo(ca * r1, sa * r1); s.lineTo(ca * r0 - px, sa * r0 - py); s.closePath();
    return s;
  });
  return [ring, shard, ...rays];
}
function drawMark2D(ctx, cx, cy, s, color) {   // the same mark, flat, for the cards (s: the ring's radius in px)
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineJoin = 'round';
  ctx.lineWidth = s * 0.17; ctx.beginPath(); ctx.arc(0, 0, s * 0.92, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); SHARD_PTS.forEach(([x, y], i) => { const X = x / 0.36 * s, Y = -y / 0.36 * s; if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill();
  for (const a of [-0.5, 0, 0.5]) { const ca = Math.cos(a - Math.PI / 2), sa = Math.sin(a - Math.PI / 2); ctx.lineWidth = s * 0.13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ca * s * 1.13, sa * s * 1.13); ctx.lineTo(ca * s * 1.4, sa * s * 1.4); ctx.stroke(); }
  ctx.restore();
}

// ---------- the four treasures (and the key), toy-sized and chunky ----------
function objectGeo(id) {
  const P = [];
  if (id === 'compass') {
    P.push({ geo: new THREE.CylinderGeometry(0.3, 0.32, 0.12, 28), color: 0xe3b04b });
    P.push({ geo: new THREE.TorusGeometry(0.3, 0.045, 8, 30), rot: [Math.PI / 2, 0, 0], pos: [0, 0.06, 0], color: 0xc98a2a });
    P.push({ geo: new THREE.CylinderGeometry(0.25, 0.25, 0.02, 28), pos: [0, 0.065, 0], color: 0xfff7e3 });
    P.push({ geo: new THREE.ConeGeometry(0.055, 0.22, 8), rot: [0, 0, -Math.PI / 2], pos: [0.11, 0.09, 0], color: 0xff4f5e });
    P.push({ geo: new THREE.ConeGeometry(0.055, 0.22, 8), rot: [0, 0, Math.PI / 2], pos: [-0.11, 0.09, 0], color: 0x4d7cff });
    P.push({ geo: new THREE.SphereGeometry(0.035, 10, 6), pos: [0, 0.1, 0], color: 0xffe27a });
    P.push({ geo: new THREE.OctahedronGeometry(1), scale: [0.075, 0.03, 0.075], rot: [0, Math.PI / 4, 0], pos: [0.355, 0.04, 0], color: 0xffe27a });   // the star (north)
    P.push({ geo: new THREE.TorusGeometry(0.07, 0.025, 6, 14), pos: [-0.36, 0.04, 0], rot: [0, Math.PI / 2, 0], color: 0xc98a2a });
  } else if (id === 'tooth') {
    const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.13 * Math.pow(1 - t, 0.7) + 0.004, -0.3 + t * 0.62)); }
    const lathe = new THREE.LatheGeometry(prof, 16), lp = lathe.attributes.position;
    for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) + 0.3; lp.setX(i, lp.getX(i) + 0.42 * y * y); }   // a gentle curve
    lathe.computeVertexNormals();
    P.push({ geo: lathe, color: 0xfff1d6, paint: (x, y, z, c) => { const a = Math.atan2(z, x); if (Math.abs(Math.sin(y * 24 + Math.sin(a * 2 + y * 6) * 1.6)) > 0.82 && y < 0.2) c.set(0x3f86e0); } });   // the waves carved round it
    P.push({ geo: new THREE.TorusGeometry(0.12, 0.025, 6, 16), rot: [Math.PI / 2, 0, 0], pos: [0, -0.3, 0], color: 0xd8b787 });
  } else if (id === 'horn') {
    for (let k = 0; k < 11; k++) {
      const t = k / 10, a = t * Math.PI * 3.4, R = 0.17 * (1 - t) + 0.015, r = 0.15 * Math.pow(1 - t, 1.1) + 0.025;
      P.push({ geo: new THREE.SphereGeometry(r, 14, 10), pos: [Math.cos(a) * R, t * 0.36 - 0.12, Math.sin(a) * R], color: k % 2 ? 0xffe5cf : 0xff9a86 });
    }
    P.push({ geo: new THREE.CylinderGeometry(0.17, 0.06, 0.24, 18, 1, true), pos: [0.17, -0.12, 0.17], rot: [Math.PI / 2, 0, -Math.PI / 4 - 0.2], color: 0xffb4a2 });
    P.push({ geo: new THREE.TorusGeometry(0.16, 0.03, 6, 18), pos: [0.26, -0.12, 0.26], rot: [0, Math.PI / 4, 0], color: 0xffe5cf });
    P.push({ geo: new THREE.CylinderGeometry(0.02, 0.03, 0.1, 8), pos: [0, 0.27, 0], color: 0xe8b04b });
  } else if (id === 'lens') {
    P.push({ geo: new THREE.SphereGeometry(0.27, 26, 12), scale: [1, 0.34, 1], color: 0xfff3a0 });
    P.push({ geo: new THREE.TorusGeometry(0.28, 0.05, 8, 30), rot: [Math.PI / 2, 0, 0], color: 0xd99a32 });
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; P.push({ geo: new THREE.ConeGeometry(0.045, 0.13, 6), pos: [Math.cos(a) * 0.39, 0, Math.sin(a) * 0.39], rot: [0, -a, -Math.PI / 2], color: 0xffc23a }); }   // the sun's rays
    P.push({ geo: new THREE.SphereGeometry(0.09, 12, 8), scale: [1, 0.5, 1], pos: [0, 0.07, 0], color: 0xffffff });
  }
  return bake(P);
}
function keyGeo() {
  const gold = 0xe7b23f, deep = 0xb8801f;
  const P = [
    { geo: new THREE.TorusGeometry(0.21, 0.06, 10, 30), pos: [0, 0.4, 0], color: gold },
    { geo: new THREE.OctahedronGeometry(1), scale: [0.07, 0.12, 0.035], pos: [0, 0.4, 0], color: 0xbfa0ff },   // a chip of shard in the bow
    { geo: new THREE.TorusGeometry(0.07, 0.03, 8, 16), rot: [Math.PI / 2, 0, 0], pos: [0, 0.15, 0], color: deep },
    { geo: new THREE.CylinderGeometry(0.048, 0.048, 0.82, 12), pos: [0, -0.22, 0], color: gold },
    { geo: new THREE.TorusGeometry(0.06, 0.025, 8, 16), rot: [Math.PI / 2, 0, 0], pos: [0, -0.05, 0], color: deep },
    { geo: new THREE.BoxGeometry(0.15, 0.11, 0.05), pos: [0.09, -0.53, 0], color: gold },
    { geo: new THREE.BoxGeometry(0.12, 0.06, 0.05), pos: [0.08, -0.39, 0], color: deep },
    { geo: new THREE.BoxGeometry(0.05, 0.05, 0.052), pos: [0.15, -0.47, 0], color: deep },
  ];
  return bake(P);
}

function drawKeyArt(cv) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.45, W * 0.62);
  glow.addColorStop(0, 'rgba(255, 226, 140, 0.65)'); glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const cx = W / 2, s = W / 320;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const gold = g.createLinearGradient(cx - 60 * s, 0, cx + 60 * s, 0); gold.addColorStop(0, '#c98a22'); gold.addColorStop(0.45, '#ffe08a'); gold.addColorStop(1, '#b8801f');
  // the shaft and its bit
  g.fillStyle = gold; g.strokeStyle = '#7a4f10'; g.lineWidth = 5 * s;
  g.beginPath(); g.roundRect(cx - 13 * s, 168 * s, 26 * s, 210 * s, 10 * s); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(cx + 10 * s, 318 * s); g.lineTo(cx + 62 * s, 318 * s); g.lineTo(cx + 62 * s, 348 * s); g.lineTo(cx + 44 * s, 348 * s); g.lineTo(cx + 44 * s, 362 * s); g.lineTo(cx + 62 * s, 362 * s); g.lineTo(cx + 62 * s, 384 * s); g.lineTo(cx + 10 * s, 384 * s); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(cx - 24 * s, 176 * s, 48 * s, 18 * s, 8 * s); g.fill(); g.stroke();
  // the bow, with the mark on it
  g.beginPath(); g.arc(cx, 104 * s, 74 * s, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#5b3c12'; g.beginPath(); g.arc(cx, 104 * s, 52 * s, 0, Math.PI * 2); g.fill();
  g.shadowColor = '#ffd36b'; g.shadowBlur = 14 * s;
  drawMark2D(g, cx, 104 * s, 30 * s, '#ffe9a8');
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(cx - 40 * s, 70 * s, 14 * s, 7 * s, -0.8, 0, Math.PI * 2); g.fill();
}

const CSS = `
#clam-tray { position: absolute; left: 50%; bottom: calc(8px + var(--sab, 0px)); width: min(352px, calc(100% - 16px)); box-sizing: border-box;
  transform: translate(-50%, 130%); opacity: 0; transition: transform 0.38s cubic-bezier(0.2, 1.25, 0.4, 1), opacity 0.25s; pointer-events: none;
  background: rgba(6, 30, 72, 0.84); border: 2px solid rgba(255, 215, 102, 0.8); border-radius: 22px; padding: 6px 10px 10px; color: #fff;
  box-shadow: 0 6px 0 rgba(6, 34, 74, 0.35), 0 10px 30px rgba(0, 10, 40, 0.4); }
#clam-tray.open { transform: translate(-50%, 0); opacity: 1; pointer-events: auto; }
#clam-tray .ct-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 8px; min-height: 30px; padding: 4px 44px 0 4px; box-sizing: border-box; }
#clam-tray .ct-head b { color: var(--sun, #ffd23f); font-size: 15px; letter-spacing: 0.02em; }
#clam-tray .ct-head small { font-size: 12.5px; color: #cfe8ff; font-weight: 600; }
#clam-x { position: absolute; top: 0; right: 2px; width: 44px; height: 44px; border: 0; background: none; color: #fff; font: 700 26px/1 inherit; cursor: pointer; touch-action: manipulation; }
#clam-tray .ct-row { display: grid; grid-template-columns: repeat(4, minmax(56px, 1fr)); gap: 8px; margin-top: 6px; }
#clam-tray button.ct-slot, #clam-tray button.ct-tile { position: relative; aspect-ratio: 1; min-height: 56px; border-radius: 16px; padding: 0; display: grid; place-items: center; cursor: pointer;
  touch-action: manipulation; font-family: inherit; color: #fff; -webkit-tap-highlight-color: transparent; }
#clam-tray .ct-slot { background: rgba(255, 255, 255, 0.07); border: 2px dashed rgba(255, 255, 255, 0.45); }
#clam-tray .ct-slot .n { position: absolute; top: 3px; left: 7px; font-size: 13px; font-weight: 800; opacity: 0.85; }
#clam-tray .ct-slot img, #clam-tray .ct-tile img { width: 78%; height: 78%; object-fit: contain; pointer-events: none; filter: drop-shadow(0 2px 0 rgba(0, 20, 60, 0.4)); }
#clam-tray .ct-slot.filled { border: 2px solid #ffd766; background: rgba(255, 215, 102, 0.16); }
#clam-tray .ct-slot.next { animation: ctnext 1.3s ease-in-out infinite; }
#clam-tray .ct-slot.lit { background: radial-gradient(circle, #fff7c8, #ffc94a 80%); border-color: #fff; box-shadow: 0 0 18px rgba(255, 215, 102, 0.95); }
#clam-tray .ct-slot.bad { border-color: #ff8a8a; background: rgba(255, 110, 110, 0.25); animation: ctbad 0.32s 2; }
#clam-tray .ct-tile { background: linear-gradient(180deg, #3f86d8, #1f5aa0); border: 3px solid #fff; box-shadow: 0 4px 0 rgba(6, 34, 74, 0.45); }
#clam-tray .ct-tile:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(6, 34, 74, 0.45); }
#clam-tray .ct-tile.used { opacity: 0.25; box-shadow: none; }
#clam-tray .ct-tile.away { background: none; border: 2px dashed rgba(255, 255, 255, 0.3); box-shadow: none; cursor: default; font-size: 11px; line-height: 1.1; opacity: 0.75; padding: 4px; text-align: center; }
#clam-tray.busy button { pointer-events: none; }
#clam-tray button.ct-slot, #clam-tray button.ct-tile { -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
/* the name tag: a little navy card with the gold edge, over the tray (never over the sockets), or beside it when there's no room */
#ct-tag { position: fixed; left: 0; top: 0; z-index: 30; width: max-content; max-width: min(250px, calc(100vw - 16px)); box-sizing: border-box; pointer-events: none;
  padding: 8px 12px 9px; border-radius: 14px; background: rgba(6, 30, 72, 0.95); border: 2px solid rgba(255, 215, 102, 0.85); color: #fff; font-family: inherit;
  box-shadow: 0 4px 0 rgba(6, 34, 74, 0.35), 0 8px 22px rgba(0, 10, 40, 0.45); opacity: 0; transform: translateY(4px) scale(0.97); transition: opacity 0.14s, transform 0.14s; }
#ct-tag.on { opacity: 1; transform: none; }
#ct-tag b { display: block; color: var(--sun, #ffd23f); font-size: 15px; line-height: 1.15; letter-spacing: 0.02em; }
#ct-tag .mk { display: flex; align-items: center; gap: 5px; margin-top: 3px; font-size: 12.5px; font-weight: 600; color: #cfe8ff; }
#ct-tag .mk i { flex: none; width: 18px; height: 18px; display: grid; place-items: center; border-radius: 50%; background: rgba(255, 255, 255, 0.1); }
#ct-tag .mk i svg { width: 15px; height: 15px; }
#ct-tag p { margin: 4px 0 0; font-size: 12.5px; line-height: 1.3; color: #f2f8ff; text-wrap: pretty; }
#ct-tag .st { display: block; margin-top: 3px; font-size: 11.5px; font-weight: 700; color: #ffe08a; }
#ct-tag::after { content: ''; position: absolute; left: var(--ax, 50%); width: 10px; height: 10px; margin-left: -7px; background: inherit; border: 2px solid rgba(255, 215, 102, 0.85); }
#ct-tag.up::after { bottom: -7px; border-top: 0; border-left: 0; transform: rotate(45deg); }
#ct-tag.side::after { display: none; }
@media (max-height: 420px) and (orientation: landscape) { #ct-tag { padding: 6px 10px 7px; } #ct-tag b { font-size: 14px; } #ct-tag p { font-size: 12px; margin-top: 2px; } }
@media (prefers-reduced-motion: reduce) { #ct-tag { transition: none; } }
@keyframes ctnext { 50% { border-color: #ffd766; background: rgba(255, 215, 102, 0.14); } }
@keyframes ctbad { 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
/* a story card opened at the clam (the '?' to reread the order) sits above the tray, so its page buttons are never under it */
#clam-tray { z-index: 1; }
#hud #story.ch2-paged { z-index: 2; }
@media (orientation: portrait) { #clam-tray { bottom: calc(150px + var(--sab, 0px)); } }
@media (max-height: 420px) and (orientation: landscape) {
  #clam-tray { width: 300px; padding: 4px 8px 8px; }
  #clam-tray .ct-head { min-height: 26px; padding-top: 2px; } #clam-tray .ct-head b { font-size: 14px; } #clam-tray .ct-head small { font-size: 12px; }
  #clam-x { width: 40px; height: 40px; font-size: 24px; }
  #clam-tray .ct-row { gap: 6px; margin-top: 4px; }
  #clam-tray button.ct-slot { aspect-ratio: auto; height: 50px; min-height: 50px; }
  #clam-tray button.ct-tile { aspect-ratio: auto; height: 58px; }
}
.clam-card .panel { display: grid; max-height: calc(100dvh - 16px - var(--sat, 0px) - var(--sab, 0px)); overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; border-color: rgba(255, 215, 102, 0.55); }
.clam-card .ck-art { display: grid; place-items: center; }
.clam-card .ck-art canvas { display: block; height: min(220px, 30dvh); width: auto; aspect-ratio: 320 / 440; animation: ckglow 3.4s ease-in-out infinite; }
@keyframes ckglow { 0%, 100% { filter: drop-shadow(0 0 6px rgba(255, 210, 110, 0.4)); transform: rotate(-3deg); } 50% { filter: drop-shadow(0 0 18px rgba(255, 210, 110, 0.9)); transform: rotate(2deg) translateY(-3px); } }
.clam-card .kicker { color: #ffe3a3; }
.clam-card .quote { margin: 6px 0 0; font-size: 14px; font-style: italic; color: var(--sun, #ffd23f); text-wrap: pretty; }
.clam-card .lede { margin: 8px auto 8px; text-wrap: pretty; }
.clam-card .ck-stats { display: flex; flex-wrap: wrap; gap: 4px 16px; justify-content: center; margin: 0 0 4px; font-size: 14px; opacity: 0.95; }
.clam-card .ck-stats b { color: var(--sun, #ffd23f); }
@media (prefers-reduced-motion: reduce) { .clam-card .ck-art canvas { animation: none; } #clam-tray { transition: none; } }
@media (max-height: 520px) and (orientation: landscape) {
  .clam-card .panel { width: min(720px, 100%); grid-template-columns: auto 1fr; column-gap: 18px; align-items: center; text-align: left; padding: 10px 18px 10px 14px; margin: auto; }
  .clam-card .ck-art canvas { height: min(250px, calc(100dvh - 56px)); }
  .clam-card h2 { font-size: 22px; margin: 2px 0; } .clam-card .lede { font-size: 13.5px; margin: 5px 0 6px; max-width: none; } .clam-card .quote { font-size: 13px; margin: 3px 0 0; }
  .clam-card .ck-stats { justify-content: flex-start; margin: 0 0 6px; }
  .clam-card .go { margin-top: 2px; min-height: 44px; font-size: 20px; }
}
@media (max-height: 340px) and (orientation: landscape) { .clam-card .kicker { display: none; } .clam-card .lede { line-height: 1.25; } .clam-card .go { min-height: 40px; } .clam-card .ck-art canvas { height: calc(100dvh - 40px); } }
`;

export function createClam(scene, world, fx, audio, ch2, opts = {}) {
  const pups = opts.pups;
  const L = world.landmarks.clam;
  const C = new THREE.Vector3(L.x, L.y, L.z);
  const floorAt = (x, z) => (world.groundTop ? world.groundTop(x, z, 0) : L.y);

  // the clam faces the open trench: the way the ledge falls away (its back, the hinge, to the wall)
  const face = new THREE.Vector3();
  for (let a = 0; a < 24; a++) {
    const dx = Math.cos(a * Math.PI / 12), dz = Math.sin(a * Math.PI / 12), drop = Math.max(0, C.y - floorAt(C.x + dx * 14, C.z + dz * 14));
    face.x += dx * drop; face.z += dz * drop;
  }
  if (face.lengthSq() < 1e-6) face.set(0, 0, 1);
  face.normalize();
  const yaw = Math.atan2(face.x, face.z);

  // ---------- the clam ----------
  const root = new THREE.Group(); root.name = 'clam';
  root.position.copy(C); root.rotation.y = yaw;
  scene.add(root);
  const glowU = { value: 0 };
  const shellMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1c1232 });
  shellMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glowU;
    sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader
      // keyfix: the inside was near-white pink plus a strong emissive: open under the headlamp it washed out flat white.
      // Now a pearly mid tone that keeps a little of the folds' colour, and a warm glow that tops out well below white.
      .replace('#include <color_fragment>', '#include <color_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb = mix(mix(vec3(0.7, 0.56, 0.68), vec3(0.78, 0.66, 0.58), uGlow * 0.6), diffuseColor.rgb * 0.75, 0.3);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (!gl_FrontFacing) totalEmissiveRadiance += vec3(0.035, 0.015, 0.03) + vec3(0.15, 0.09, 0.035) * uGlow;');
  };
  shellMat.customProgramCacheKey = () => 'clam-shell';
  shellMat.userData.inkKind = 1;   // ink: plain, creased like a shell (two-sided, but not a leaf)
  const RIM_Y = 0.62;   // the lip above the floor (the lower valve sits a little in the sand)
  const bottom = new THREE.Mesh(valveGeo(false), shellMat); bottom.position.y = RIM_Y; bottom.name = 'clam lower';
  const hinge = new THREE.Group(); hinge.position.set(0, RIM_Y, -VD);
  const topV = new THREE.Mesh(valveGeo(true), shellMat); topV.position.z = VD; topV.name = 'clam lid';
  hinge.add(topV);
  const markMat = new THREE.MeshBasicMaterial({ color: 0x9a7330 });
  markMat.userData.inkKind = 1;   // ink: the carved mark: plain, a line round it on the lid
  // carved into the lid's crown, a little toward the front: laid flat, then bent onto the dome
  const markGeo = new THREE.ExtrudeGeometry(markShapes(1.5), { depth: 0.05, bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2);
  { // (each vertex dropped straight down onto the lid, so the mark never sinks into the shell)
    const mp = markGeo.attributes.position, probe = new THREE.Mesh(topV.geometry), ray = new THREE.Raycaster(), hits = [], down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
    const top = new Map();
    for (let i = 0; i < mp.count; i++) {
      const x = mp.getX(i), z = mp.getZ(i) + 0.22, k = x.toFixed(3) + ',' + z.toFixed(3);
      if (!top.has(k)) { hits.length = 0; ray.set(from.set(x, 3, z), down); probe.raycast(ray, hits); top.set(k, hits.length ? Math.max(...hits.map((h) => h.point.y)) : 0.78); }
      mp.setXYZ(i, x, top.get(k) + mp.getY(i) + 0.015, z);
    }
    markGeo.computeVertexNormals(); }
  const mark = new THREE.Mesh(markGeo, markMat); mark.name = 'clam mark';
  topV.add(mark);
  const shell = new THREE.Group(); shell.scale.setScalar(SC); shell.add(bottom, hinge);
  root.add(shell);

  // ---------- the sockets: four stone cups round the clam, numbered with gold studs ----------
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const cupProfile = [V2(0, 0), V2(0.74, 0), V2(0.8, 0.12), V2(0.62, 0.3), V2(0.44, 0.48), V2(0.4, 0.66), V2(0.56, 0.84), V2(0.62, 0.94), V2(0.52, 1.0), V2(0.32, 0.9), V2(0, 0.87)];
  const sockets = [], sockParts = [], rings = [];
  for (let i = 0; i < 4; i++) {
    const a = SOCKET_A[i], lx = Math.sin(a) * SOCKET_R, lz = Math.cos(a) * SOCKET_R;
    const w = root.localToWorld(new THREE.Vector3(lx, 0, lz));
    const fy = floorAt(w.x, w.z) - C.y;   // (the ledge is flat; just in case)
    sockParts.push({ geo: new THREE.LatheGeometry(cupProfile, 18), pos: [lx, fy - 0.08, lz], rot: [0, a, 0], paint: (x, y, z, c) => c.set(y < 0.14 ? 0x6f7e9e : y > 0.8 ? 0xb7c4de : 0x95a6c6) });
    // the studs: 1 to 4, on the side facing away from the clam
    const out = new THREE.Vector3(lx, 0, lz).normalize(), side = new THREE.Vector3(out.z, 0, -out.x);
    for (let k = 0; k <= i; k++) {
      const o = (k - i / 2) * 0.17, px = lx + out.x * 0.47 + side.x * o, pz = lz + out.z * 0.47 + side.z * o;
      sockParts.push({ geo: new THREE.SphereGeometry(0.065, 10, 6), pos: [px, fy + 0.55, pz], color: 0xffd23f });
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 30), new THREE.MeshBasicMaterial({ color: 0x3d6f86 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(lx, fy + SOCKET_H, lz); ring.name = 'clam socket ring ' + (i + 1);
    ring.material.userData.inkKind = 0;   // ink: a glow, never outlined
    root.add(ring); rings.push(ring);
    sockets.push({ i, local: new THREE.Vector3(lx, fy + SOCKET_H, lz), rest: new THREE.Vector3(), lit: 0, litTarget: 0, flash: 0 });
  }
  const sockMesh = new THREE.Mesh(bake(sockParts), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x141c30 }));
  sockMesh.name = 'clam sockets';
  root.add(sockMesh);
  root.updateMatrixWorld(true);
  for (const s of sockets) s.rest.copy(s.local).setY(s.local.y + REST_H).applyMatrix4(root.matrixWorld);
  const mouth = new THREE.Vector3(0, RIM_Y + 0.25, VD * 0.9).applyMatrix4(shell.matrixWorld);   // the front lip, where things come out
  const keyHome = new THREE.Vector3(0, RIM_Y + 0.45, 0.1).applyMatrix4(shell.matrixWorld);
  const centre = new THREE.Vector3(0, RIM_Y, 0).applyMatrix4(shell.matrixWorld);

  // ---------- the treasures, in 3D (only while they are out of the satchel: flying, or in a socket) ----------
  const objMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2418 });
  const objs = {};
  for (const id of OBJECTS) {
    const m = new THREE.Mesh(objectGeo(id).scale(1.5, 1.5, 1.5), objMat); m.visible = false; m.name = 'clam ' + id; scene.add(m);
    m.userData.inkHero = true;   // ink: bold outline, as when a pup carries it
    objs[id] = { id, mesh: m, mode: 'away', t: 0, dur: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), ctrl: new THREE.Vector3(), socket: -1, spin: Math.random() * 6 };
  }
  // the key, and its glow
  const keyMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x7a5412 });
  const key = new THREE.Mesh(keyGeo(), keyMat); key.scale.setScalar(1.6); key.visible = false; key.name = 'clam key';
  key.userData.inkHero = true;   // ink: bold outline (its glow is see-through: no lines)
  const haloTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,205,110,0.55)'); gr.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  halo.scale.setScalar(2.8); halo.visible = false; halo.name = 'clam key glow';
  scene.add(key, halo);

  // ---------- state ----------
  let T = 0, openK = 0, openTarget = 0, shake = 0, seq = null, tray = false, armed = true, keyK = 0, nearT = 0, toldEmpty = false, taking = null, opened = false;
  let stats = { t: 0 }, seen = false, lateT = 0, offerT = 0;   // seen: the key card has been shown (a reload between the key and its card shows it then)
  let steer = false, lastYaw = 0, lastPitch = 0, lastSpeed = 0;   // the tray's turn toward the clam, until the player steers
  const isRightOpen = () => right(ch2.s.placed) && OBJECTS.every((o) => ch2.s.held.includes(o));
  const isOpen = () => !seq && (ch2.s.done || opened);   // (opened: set by the right order's sequence, or by sync after a load)
  const keyThere = () => isOpen() && !ch2.s.key;

  // ---------- DOM: the tray and the two cards ----------
  const style = document.createElement('style'); style.id = 'clam-css'; style.textContent = CSS; document.head.appendChild(style);
  const icons = {}; for (const id of OBJECTS) icons[id] = treasureImage(id, 64);
  const trayEl = document.createElement('div'); trayEl.id = 'clam-tray'; trayEl.setAttribute('role', 'dialog'); trayEl.setAttribute('aria-label', 'The old clam: the placing tray');
  trayEl.innerHTML = '<button id="clam-x" type="button" aria-label="Close the tray">&times;</button><div class="ct-head"><b>The old clam</b><small id="ct-sub"></small></div><div class="ct-row ct-slots"></div><div class="ct-row ct-tiles"></div>';
  (document.getElementById('hud') || document.body).appendChild(trayEl);
  const slotsEl = trayEl.querySelector('.ct-slots'), tilesEl = trayEl.querySelector('.ct-tiles'), subEl = trayEl.querySelector('#ct-sub');
  const slotBtns = [0, 1, 2, 3].map((i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ct-slot'; b.dataset.i = i;
    b.innerHTML = `<span class="n">${i + 1}</span><img alt="">`; slotsEl.appendChild(b); return b;
  });
  const tileBtns = [0, 1, 2, 3].map((i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ct-tile'; b.dataset.i = i; b.innerHTML = '<img alt="">'; tilesEl.appendChild(b); return b; });
  const tap = (el, f) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(); });
  tap(trayEl.querySelector('#clam-x'), () => closeTray(true));
  slotBtns.forEach((b, i) => press(b, () => takeBack(i)));
  tileBtns.forEach((b) => press(b, () => { if (b.dataset.obj) place(b.dataset.obj); }));
  trayEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  trayEl.addEventListener('contextmenu', (e) => e.preventDefault());   // (a long press shows the name tag, never the browser's menu)

  // ---------- the name tag: what a treasure is, its mark and a line about it ----------
  // A mouse shows it on hover (a click still places at once); a finger shows it with a long press (about 350 ms) and
  // places nothing; a quick tap places as always. Keyboard focus shows it too. It sits above the tray, so it never
  // covers the sockets, or beside the tray when there is no room above; it never leaves the screen.
  const tagEl = document.createElement('div'); tagEl.id = 'ct-tag'; tagEl.setAttribute('role', 'tooltip'); tagEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tagEl);
  let tagFor = null, tagHideT = 0;
  const objOf = (b) => (b.classList.contains('ct-slot') ? ch2.s.placed[+b.dataset.i] : b.dataset.obj) || null;
  function showTag(b) {
    const id = objOf(b); if (!id || !tray) { hideTag(); return; }
    clearTimeout(tagHideT);
    const info = OBJECT_INFO[id], k = ch2.s.placed.indexOf(id);
    const st = b.classList.contains('ct-slot') ? `In socket ${k + 1}` : k >= 0 ? `In socket ${k + 1}` : '';
    tagEl.innerHTML = `<b>${info.name}</b><span class="mk"><i>${SYMBOL_SVG[info.symbol]}</i>Marked with ${SYMBOL_NAME[info.symbol]}</span><p>${TREASURE_LINE[id]}</p>${st ? `<span class="st">${st}</span>` : ''}`;
    tagFor = b; placeTag(); tagEl.classList.add('on');
  }
  function placeTag() {
    if (!tagFor) return;
    const m = 8, W = innerWidth, H = innerHeight, r = tagFor.getBoundingClientRect(), tr = trayEl.getBoundingClientRect();
    tagEl.style.left = '0px'; tagEl.style.top = '0px';
    const w = tagEl.offsetWidth, h = tagEl.offsetHeight, cx = r.left + r.width / 2;
    let x, y, up = tr.top - h - 10 >= m;
    if (up) { x = Math.min(W - m - w, Math.max(m, cx - w / 2)); y = tr.top - h - 10; }
    else {   // no room above (a short landscape screen): beside the tray, level with the item, on the side with more room
      const right = W - tr.right >= tr.left;
      x = right ? Math.min(W - m - w, tr.right + 10) : Math.max(m, tr.left - 10 - w);
      y = Math.min(H - m - h, Math.max(m, r.top + r.height / 2 - h / 2));
      if (right ? x < tr.right : x + w > tr.left) { up = true; x = Math.min(W - m - w, Math.max(m, cx - w / 2)); y = m; }   // (too narrow for that: the top edge)
    }
    tagEl.classList.toggle('up', up); tagEl.classList.toggle('side', !up);
    tagEl.style.setProperty('--ax', Math.min(w - 14, Math.max(14, cx - x)) + 'px');
    tagEl.style.left = Math.round(x) + 'px'; tagEl.style.top = Math.round(y) + 'px';
  }
  function hideTag() { clearTimeout(tagHideT); tagFor = null; tagEl.classList.remove('on'); }
  function press(b, act) {
    let timer = 0, long = false, sx = 0, sy = 0, touchId = null;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') { act(); if (e.pointerType === 'mouse') showTag(b); return; }   // (a mouse, or a synthetic press: at once)
      touchId = e.pointerId; long = false; sx = e.clientX; sy = e.clientY; hideTag();
      clearTimeout(timer); timer = setTimeout(() => { if (touchId === null) return; long = true; showTag(b); audio.bubble?.(); }, 350);
    });
    b.addEventListener('pointermove', (e) => {
      if (touchId === e.pointerId && !long && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) { clearTimeout(timer); touchId = null; }   // (a slide off it: nothing)
    });
    b.addEventListener('pointerup', (e) => {
      if (touchId !== e.pointerId) return;
      e.stopPropagation(); clearTimeout(timer); touchId = null;
      if (long) { tagHideT = setTimeout(hideTag, 1600); return; }   // a long press only reads the tag; it lingers a moment
      act();
    });
    b.addEventListener('pointercancel', () => { clearTimeout(timer); touchId = null; if (long) tagHideT = setTimeout(hideTag, 1200); });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showTag(b); });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && tagFor === b) hideTag(); });
    b.addEventListener('click', (e) => { if (e.detail === 0 && b.matches(':focus-visible')) act(); });   // (Enter on a focused item: a keyboard press, never a pointer's)
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) showTag(b); });
    b.addEventListener('blur', () => { if (tagFor === b) hideTag(); });
  }
  addEventListener('scroll', hideTag, true); addEventListener('wheel', hideTag, { passive: true }); addEventListener('resize', hideTag);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTag(); });
  addEventListener('keydown', (e) => {
    if (!tray || e.repeat) return;
    if (document.querySelector('.overlay:not(.hidden)')) return;   // the journal (or any card) is open over the game: its keys, not the tray's
    if (e.key === 'Escape') { closeTray(true); e.preventDefault(); }
    else if (/^[1-4]$/.test(e.key)) { const b = tileBtns[+e.key - 1]; if (b.dataset.obj) place(b.dataset.obj); }
    else if (e.key === 'Backspace') { if (ch2.s.placed.length) takeBack(ch2.s.placed.length - 1); }
  }, true);   // (capture: runs before the journal's own Escape closes it)

  function card(id, html) {
    const el = document.createElement('div'); el.id = id; el.className = 'overlay clam-card hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = html; document.body.appendChild(el); return el;
  }
  const keyCard = card('clam-keycard', `<div class="panel"><div class="ck-art"><canvas width="320" height="440" role="img" aria-label="A heavy old key with the Shardbearer's mark on its bow"></canvas></div><div class="ck-text">
    <div class="kicker">Inside the old clam</div><h2>The Shardbearer's key</h2><p class="lede">${KEY_TEXT}</p>
    <button class="go" type="button">Keep it safe</button></div></div>`);
  const endCard = card('ch2-ending', `<div class="panel"><div class="ck-art"><canvas width="320" height="440" role="img" aria-label="The Shardbearer's key, glowing"></canvas></div><div class="ck-text">
    <div class="kicker">The story, told right</div><h2>Chapter two complete</h2>
    <p class="quote">&ldquo;Tell my story under it, and the old shell will give you my key.&rdquo;</p>
    <p class="lede">Four treasures told in the right order, seven pups who want a rematch, and a key that fits nothing under the sea. Its door is somewhere back on shore. That's chapter three, and it is unlocked: pick Waterville on the title screen any time.</p>
    <p class="ck-stats"></p><div class="end-btns"><button class="go" type="button">Keep exploring</button><button class="ck-home" type="button">Main menu</button></div></div></div>`);
  drawKeyArt(keyCard.querySelector('canvas')); drawKeyArt(endCard.querySelector('canvas'));
  keyCard.querySelector('.go').addEventListener('click', () => { keyCard.classList.add('hidden'); showEnding(); });
  endCard.querySelector('.go').addEventListener('click', () => { endCard.classList.add('hidden'); opts.pause?.(false); });
  endCard.querySelector('.ck-home').addEventListener('click', () => opts.home?.());

  const toast = (h, k) => opts.hud?.toast?.(h, k);
  function showKeyCard() { seen = true; keyCard.classList.remove('hidden'); opts.pause?.(true); audio.newCard?.(); opts.save?.(); }
  function fmtTime(s) { s = Math.round(s); if (s < 60) return s + ' s'; const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
  function showEnding() {
    const caught = Number(pups?.stats?.intercepted);
    const st = [`<span>Time on the Rime Coast: <b>${fmtTime(stats.t)}</b></span>`, `<span>Wrong tries at the clam: <b>${ch2.s.wrong}</b></span>`];
    if (Number.isFinite(caught)) st.push(`<span>Caught mid-throw: <b>${caught}</b></span>`);
    endCard.querySelector('.ck-stats').innerHTML = st.join('');
    endCard.classList.remove('hidden'); opts.pause?.(true);
  }

  // ---------- the tray ----------
  function renderTray() {
    const s = ch2.s, placed = s.placed, away = ch2.withPups().length, busy = !!seq;
    trayEl.classList.toggle('busy', busy || placed.length >= 4);
    slotBtns.forEach((b, i) => {
      const id = placed[i];
      b.classList.toggle('filled', !!id); b.classList.toggle('next', !busy && i === placed.length && s.held.length > placed.length);
      const img = b.querySelector('img'); if (id) { img.src = icons[id]; img.style.visibility = ''; } else img.style.visibility = 'hidden';
      b.setAttribute('aria-label', id ? `Socket ${i + 1}: ${OBJECT_INFO[id].name}. Tap to take it back` : `Socket ${i + 1}: empty`);
    });
    // the satchel, in the order they were won (never the answer's order)
    tileBtns.forEach((b, i) => {
      const id = s.held[i], img = b.querySelector('img');
      b.className = 'ct-tile'; delete b.dataset.obj;
      if (id) { b.dataset.obj = id; img.src = icons[id]; img.style.display = ''; b.classList.toggle('used', placed.includes(id)); b.setAttribute('aria-label', OBJECT_INFO[id].name + (placed.includes(id) ? ' (in a socket)' : '')); b.lastChild.nodeType === 3 && b.lastChild.remove(); }
      else { b.classList.add('away'); img.style.display = 'none'; b.setAttribute('aria-label', 'With the pups'); if (b.lastChild.nodeType !== 3) b.appendChild(document.createTextNode('with the pups')); }
    });
    if (tagFor) { if (busy) hideTag(); else showTag(tagFor); }   // (the tag says where it is now, or goes)
    subEl.textContent = busy ? '' : away ? `${away} still with the pups` : placed.length ? 'Tap a placed one to take it back' : 'Tap a treasure: it goes in the next socket';
  }
  function openTray() { if (tray || isOpen()) return; tray = true; steer = 'start'; renderTray(); trayEl.classList.add('open'); audio.newCard?.(); }
  function closeTray(byHand = false) { hideTag(); if (!tray) return; tray = false; trayEl.classList.remove('open'); if (byHand) armed = false; }

  function place(id) {
    if (seq || !tray) return;
    const s = ch2.s; if (!s.held.includes(id) || s.placed.includes(id) || s.placed.length >= 4) return;
    const i = s.placed.length;
    ch2.setPlaced(s.placed.concat(id));
    const o = objs[id], from = opts.player ? opts.player.pos : C;
    v3a.copy(from); v3a.y += 0.2;
    fly(o, v3a, sockets[i].rest, 0.85, 'socket', i);
    o.mesh.scale.setScalar(0.3);
    audio.bubble?.();
    renderTray();
  }
  function takeBack(i) {
    if (seq || !tray) return;
    const s = ch2.s, id = s.placed[i]; if (!id || s.placed.length >= 4) return;
    const list = s.placed.filter((x) => x !== id);
    ch2.setPlaced(list);
    const o = objs[id];
    fly(o, o.mesh.position, opts.player ? opts.player.pos : C, 0.6, 'home', -1);
    list.forEach((x, k) => { const q = objs[x]; if (q.socket !== k) fly(q, q.mesh.position, sockets[k].rest, 0.55, 'socket', k); });   // the rest move up
    audio.swap?.();
    renderTray();
  }
  const v3a = new THREE.Vector3(), v3b = new THREE.Vector3();
  function fly(o, from, to, dur, then, socket) {
    o.from.copy(from); o.to.copy(to); o.t = 0; o.dur = dur; o.mode = 'fly'; o.then = then; o.socket = socket;
    o.ctrl.copy(from).lerp(to, 0.5); o.ctrl.y = Math.max(from.y, to.y) + 1.1 + from.distanceTo(to) * 0.12;
    o.mesh.visible = true; o.mesh.position.copy(from);
  }

  // ---------- the check ----------
  function startCheck() {
    seq = { kind: right(ch2.s.placed) ? 'right' : 'wrong', t: 0, step: 0 };
    renderTray();
  }

  // set everything to how ch2 says it is (after load; no animation)
  function sync() {
    seq = null; taking = null; shake = 0;
    const s = ch2.s, open = s.done || isRightOpen();
    opened = open;
    for (const id of OBJECTS) { const o = objs[id], k = s.done ? -1 : s.placed.indexOf(id); if (k >= 0) { o.mode = 'socket'; o.socket = k; o.mesh.visible = true; o.mesh.scale.setScalar(1); o.mesh.position.copy(sockets[k].rest); } else { o.mode = 'away'; o.socket = -1; o.mesh.visible = false; } }
    openK = openTarget = open ? 1 : 0; keyK = open && !s.key ? 1 : 0;
    for (const sk of sockets) sk.lit = sk.litTarget = open ? (s.done ? SOCKET_REST : 1) : 0;
    closeTray();
    if (!open && s.placed.length >= 4) startCheck();   // (saved between the fourth and the check: check it now)
  }

  // ---------- each frame ----------
  let heldWas = -1;
  function update(dt, P, time) {
    T += dt;
    const s = ch2.s;
    if (s.held.length !== heldWas && heldWas >= 0) { if (s.held.length > heldWas) armed = true; if (tray) renderTray(); }   // won another: the tray may come up again right here
    heldWas = s.held.length;
    if (!s.done) stats.t += dt;
    const dh = Math.hypot(P.pos.x - C.x, P.pos.z - C.z), dy = P.pos.y - C.y, speed = P.vel ? P.vel.length() : 0;

    // the fourth one is in: check it (once it has landed)
    if (!seq && !isOpen() && s.placed.length >= 4 && OBJECTS.every((id) => !s.placed.includes(id) || objs[id].mode === 'socket')) startCheck();

    if (seq) runSeq(dt, P);

    // the tray: close and slow, with something to place
    if (dh > TRAY_OUT || dy > 6) { closeTray(); armed = true; }
    const canPlace = !seq && !isOpen() && !taking && s.held.length > 0 && s.placed.length < 4;
    if (!tray && armed && canPlace && dh < TRAY_IN && dy < 4.5 && dy > -2 && speed < SLOW && !P.dashing && !P.floatUp) openTray();
    if (tray && !seq && (isOpen() || taking || !s.held.length)) closeTray();   // (stays up while the fourth flies in and is checked)
    if (tray && P.floatUp) closeTray();   // out of air: floating up comes first
    if (tray && !seq) renderTrayLight();
    // while the tray is up the penguin turns to the clam, and the view tips down so the clam shows above the tray; the
    // moment the player turns, looks or swims, the controls are theirs again (never trapped at the clam, air!)
    if (tray && steer && P.yaw !== undefined) {
      if (steer !== 'start') {
        const dYaw = Math.abs(Math.atan2(Math.sin(P.yaw - lastYaw), Math.cos(P.yaw - lastYaw))), dPitch = Math.abs(P.pitch - lastPitch);
        if (dYaw > 0.002 || dPitch > 0.75 * dt + 0.003 || (speed > 0.8 && speed > lastSpeed + 0.005)) steer = false;   // (0.75 dt: main.js levelling the view by itself)
      }
      if (steer) {
        steer = true;
        const tx = C.x - P.pos.x, tz = C.z - P.pos.z, ty = C.y + 0.8 - P.pos.y, k = damp(7, dt);
        const wantYaw = Math.atan2(tx, tz), wantPitch = Math.atan2(ty, Math.hypot(tx, tz)) - (innerHeight < 340 ? 0.55 : innerHeight < 480 ? 0.38 : innerHeight > innerWidth ? 0.4 : 0);   // (portrait: the tray sits mid-screen)
        P.yaw += Math.atan2(Math.sin(wantYaw - P.yaw), Math.cos(wantYaw - P.yaw)) * k;
        P.pitch += (wantPitch - P.pitch) * k;
        lastYaw = P.yaw; lastPitch = P.pitch;
      }
    }
    lastSpeed = speed;

    // nothing in the satchel yet: a word the first time close by
    if (!toldEmpty && !s.held.length && !s.done && dh < 7 && Math.abs(dy) < 5) { toldEmpty = true; toast('The old clam <small>Four empty sockets round it, waiting</small>'); }

    // keyfix: the key, and then the four treasures, come home with the diver. Swim in and it comes at once; stay
    // back and it comes anyway a moment after the lid is up (nobody is stranded at an open clam). ch2.takeKey() saves
    // it all at the start: a reload mid-flight finds the clam open and empty and everything in the satchel.
    if (keyThere() && !taking && keyK > 0.9) offerT += dt; else offerT = 0;
    if (keyThere() && !taking && keyK > 0.9 && (P.pos.distanceTo(key.position) < 2.2 || (offerT > 1.1 && P.pos.distanceTo(C) < 16))) {
      taking = { t: 0, from: key.position.clone(), rot: key.rotation.y, home: false, objs: s.placed.slice(), sent: 0, back: 0 };
      ch2.takeKey();
      audio.socketChime?.(4); fx.spark(key.position, 10, 0xfff3c4, 2);   // a glint as it lifts off
    }
    if (taking) {
      const tk = taking; tk.t += dt;
      if (!tk.home) {
        if (tk.t < LIFT) {   // up off the shell, spinning faster
          const u = smoothstep(0, LIFT, tk.t);
          key.position.copy(tk.from); key.position.y += 0.75 * u;
          key.scale.setScalar(1.6 + 0.3 * Math.sin(u * Math.PI));
          if (tk.t > LIFT * 0.6 && !tk.glint) { tk.glint = true; fx.spark(key.position, 14, 0xffe9a8, 3); }
        } else {   // and over in an arc into the diver, shrinking as it goes into the satchel
          if (!tk.lifted) { tk.lifted = true; tk.top = key.position.clone(); }
          const k = Math.min(1, (tk.t - LIFT) / KEY_FLY), e = k * k * (3 - 2 * k);
          v3a.copy(tk.top).lerp(P.pos, 0.5); v3a.y = Math.max(tk.top.y, P.pos.y) + 0.9;
          v3b.lerpVectors(tk.top, v3a, e); key.position.lerpVectors(v3b, v3a.lerp(P.pos, e), e);
          key.scale.setScalar(1.6 * (1 - 0.8 * e) + 0.0001);
          if (k >= 1) {
            tk.home = true; key.visible = false; halo.visible = false;
            fx.spark(P.pos, 26, 0xffe27a, 3.5); fx.spark(P.pos, 12, 0xbfa0ff, 2.5);
            audio.bigCatch?.();
            toast('The key! <small>Heavy, cold and very old. Into the satchel it goes</small>', 'big');
          }
        }
        tk.rot += dt * (4 + 10 * Math.min(1, tk.t / LIFT));
        key.rotation.set(0.15, tk.rot, Math.sin(tk.t * 6) * 0.25);
      }
      // the four lift out of their sockets one by one and follow it (same glint, same sparkle)
      while (tk.sent < tk.objs.length && tk.t > OBJ_START + tk.sent * OBJ_GAP) {
        const id = tk.objs[tk.sent], o = objs[id];
        if (o.mode === 'socket') {
          const sk = sockets[o.socket]; sk.flash = 0.6; sk.litTarget = SOCKET_REST;
          fx.spark(o.mesh.position, 10, 0xfff3c4, 2);
          fly(o, o.mesh.position, P.pos, OBJ_FLY, 'kept', -1); o.seat = tk.sent;
          audio.bubble?.();
        }
        tk.sent++;
      }
      tk.back = tk.objs.filter((id) => objs[id].mode === 'away').length;
      if (!tk.told && tk.home && tk.sent >= tk.objs.length && tk.back >= tk.objs.length) {
        tk.told = true; tk.doneT = tk.t;
        if (tk.objs.length) toast('The four treasures too! <small>All five kept in your satchel, for later</small>', 'new');
      }
      if (tk.told && tk.t > tk.doneT + 0.7 && !tk.shown) { tk.shown = true; showKeyCard(); }
      if (tk.shown) { taking = null; for (const id of OBJECTS) if (objs[id].mode !== 'fly') { objs[id].mode = 'away'; objs[id].socket = -1; objs[id].mesh.visible = false; } }
    }
    // the key was taken but its card never showed (the page closed in between): show it now
    if (s.done && !seen && !taking && (lateT += dt) > 1.2) showKeyCard();

    animate(dt, P, time);
  }

  function renderTrayLight() {
    sockets.forEach((sk, i) => slotBtns[i].classList.toggle('lit', sk.litTarget > 0.5));
  }

  function runSeq(dt, P) {
    seq.t += dt;
    const q = seq, t = q.t;
    if (q.kind === 'right') {
      // the sockets light one by one from the hinge, with a rising chime each
      while (q.step < 4 && t > 0.55 + q.step * 0.62) {
        const sk = sockets[q.step]; sk.litTarget = 1; sk.flash = 1;
        audio.socketChime?.(q.step); fx.spark(sk.rest, 14, 0xffe27a, 3);
        slotBtns[q.step].classList.add('lit');
        q.step++;
      }
      if (q.step === 4 && t > 3.2) {
        q.step = 5; closeTray(); armed = false;
        audio.clamGroan?.(); toast('The clam groans open! <small>Something glows inside</small>', 'big');
        fx.bubbles(mouth, 14, 0.25, 1.4);
      }
      if (q.step >= 5) {   // open in two heaves, with a judder
        const u = t - 3.2;
        openTarget = u < 0.6 ? 0.18 * smoothstep(0, 0.6, u) : u < 1.0 ? 0.18 : 0.18 + 0.82 * smoothstep(1.0, 2.8, u);
        if (u > 0.6 && u < 1.0) shake = Math.max(shake, 0.12);
        keyK = smoothstep(1.3, 2.6, u);
        if (u > 3.0) { seq = null; opened = true; openTarget = 1; armed = false; }
      }
    } else {
      if (q.step === 0) { q.step = 1; slotBtns.forEach((b) => b.classList.add('bad')); for (const sk of sockets) sk.flash = -1; audio.miss?.(); }
      if (q.step === 1 && t > 0.7) {   // it yawns, and gulps them in
        q.step = 2; closeTray(); armed = false;
        for (const id of ch2.s.placed) { const o = objs[id]; fly(o, o.mesh.position, mouth, 0.5, 'gulp', -1); }
      }
      if (q.step >= 2 && q.step < 3) openTarget = 0.42 * smoothstep(0.7, 1.15, t);
      if (q.step === 2 && t > 1.25) {   // SNAP
        q.step = 3; openTarget = 0; openK = 0; shake = 1;
        audio.clamSnap?.();
        fx.bubbles(mouth, 40, 0.34, 2.6); fx.spark(mouth, 50, 0xe9dcb8, 7); fx.puff?.(mouth, 12, 2.2); fx.spark(centre, 30, 0xd9caa2, 5); for (const sk of sockets) fx.spark(sk.rest, 8, 0xe9dcb8, 3);
        for (const id of OBJECTS) { objs[id].mode = 'away'; objs[id].mesh.visible = false; }
        const lost = ch2.scatter();
        pups?.scatter?.(lost, mouth.clone());
        toast('Snap! <small>The clam spat them out, and the pups pounced</small>', 'warn');
      }
      if (q.step === 3 && t > 2.0) { seq = null; slotBtns.forEach((b) => b.classList.remove('bad', 'lit')); for (const sk of sockets) { sk.flash = 0; sk.litTarget = 0; } }
    }
  }

  const ringDim = new THREE.Color(0x3d6f86), ringNext = new THREE.Color(0x7fe9ff), ringLit = new THREE.Color(0xffe27a), ringBad = new THREE.Color(0xff6b6b), tmpC = new THREE.Color();
  function animate(dt, P, time) {
    const s = ch2.s, open = isOpen();
    if (!seq && open) openTarget = 1;
    if (!seq && !open) openTarget = 0;
    // the lid: breathing a crack when shut; snaps fast, opens slow
    const want = openTarget, rate = want < openK ? 18 : 2.6;
    openK += (want - openK) * damp(rate, dt);
    const breathe = (1 - openK) * (0.035 + 0.025 * Math.sin(T * 0.7)) * (seq ? 0 : 1);
    shake = Math.max(0, shake - dt * 1.8);
    hinge.rotation.x = -(openK * OPEN_ANGLE + breathe) + Math.sin(T * 47) * shake * 0.03;
    root.position.set(C.x + Math.sin(T * 61) * shake * 0.08, C.y, C.z + Math.cos(T * 53) * shake * 0.08);
    if (!open && !seq && Math.random() < dt * 0.25) fx.bubbles(mouth, 2, 0.12, 0.5);   // it breathes

    // the mark: carved bronze, glowing when you come close with treasures, bright when it opens
    const near = clamp(1 - (P.pos.distanceTo(C) - 4) / 10, 0, 1);
    nearT += (near - nearT) * damp(2, dt);
    const g = Math.max(openK, nearT * (s.held.length ? 0.55 : 0.2) * (0.75 + 0.25 * Math.sin(T * 2.2)));
    markMat.color.setHex(0x8a6526).lerp(tmpC.setHex(0xffe58a), g);
    if (s.key && !taking) keyK = Math.max(0, keyK - dt * 0.8);   // keyfix: taken: its glow fades ...
    glowU.value = Math.max(keyK, open && s.done ? EMPTY_GLOW : 0) * (0.75 + 0.25 * Math.sin(T * 2.6));   // ... to a soft one in the empty shell

    // the socket rings: dim, the next one pale blue, lit gold, a red flicker on a wrong try
    const nextI = tray ? s.placed.length : -1;
    sockets.forEach((sk, i) => {
      sk.lit += (sk.litTarget - sk.lit) * damp(5, dt);
      const ring = rings[i];
      tmpC.copy(ringDim);
      if (i === nextI) tmpC.lerp(ringNext, 0.5 + 0.5 * Math.sin(T * 4));
      else if (s.placed[i] && !seq) tmpC.lerp(ringLit, 0.35);
      tmpC.lerp(ringLit, sk.lit);
      if (sk.flash < 0) tmpC.lerp(ringBad, 0.5 + 0.5 * Math.sin(T * 30));
      ring.material.color.copy(tmpC);
      if (sk.flash > 0) { sk.flash = Math.max(0, sk.flash - dt * 2); ring.scale.setScalar(1 + sk.flash * 0.35); } else ring.scale.setScalar(1);
    });

    // the treasures
    for (const id of OBJECTS) {
      const o = objs[id], m = o.mesh;
      if (o.mode === 'fly') {
        o.t += dt; const k = Math.min(1, o.t / o.dur), e = k * k * (3 - 2 * k);
        v3a.lerpVectors(o.from, o.ctrl, e); v3b.lerpVectors(o.ctrl, o.to, e); m.position.lerpVectors(v3a, v3b, e);
        if (o.then === 'home' || o.then === 'kept') { o.to.copy(P.pos); m.scale.setScalar(1 - 0.85 * k); }
        else if (o.then === 'gulp') m.scale.setScalar(1 - 0.5 * k);
        else m.scale.setScalar(Math.min(1, m.scale.x + dt * 2.5));
        m.rotation.set(Math.sin(o.spin + T) * 0.5, o.spin + T * 5 * (1 - k), 0);
        if (k >= 1) {
          if (o.then === 'socket') { o.mode = 'socket'; m.scale.setScalar(1); audio.socketChime?.(o.socket, 0.5); fx.spark(m.position, 8, 0x9ff3ff, 2); }
          else if (o.then === 'home') { o.mode = 'away'; m.visible = false; }
          else if (o.then === 'kept') { o.mode = 'away'; m.visible = false; fx.spark(P.pos, 14, 0xffe27a, 2.5); audio.socketChime?.(o.seat || 0, 0.55); }
          else if (o.then === 'gulp') { o.mode = 'gulped'; }
        }
      } else if (o.mode === 'socket') {
        const sk = sockets[o.socket];
        m.position.copy(sk.rest); m.position.y += Math.sin(T * 1.7 + o.socket) * 0.06 + sk.lit * 0.12;
        m.rotation.set(0.35, o.spin + T * (0.5 + sk.lit * 1.5), 0);
      }
    }

    // the key: floating in the open clam, turning slowly, glowing
    const showKey = keyK > 0.01 && !s.key;
    if (!taking) {
      key.visible = showKey; halo.visible = showKey;
      if (showKey) {
        key.position.copy(keyHome); key.position.y += 0.25 * keyK + Math.sin(T * 1.4) * 0.08;
        key.rotation.set(0.15, T * 0.8, Math.sin(T * 0.9) * 0.12); key.scale.setScalar(1.6 * smoothstep(0, 0.6, keyK) + 0.0001);
        keyMat.emissive.setRGB(0.36, 0.25, 0.06).multiplyScalar(0.75 + 0.3 * Math.sin(T * 2.6));
      }
    }
    if (halo.visible) { halo.position.copy(key.position); halo.material.opacity = 0.32 * keyK * (0.8 + 0.2 * Math.sin(T * 2.6)) * (taking ? Math.max(0, 1 - taking.t / 0.6) : 1); }

    // drawn only near
    const far = P.pos.distanceTo(C) > SHOW_FAR;
    root.visible = !far;
    for (const id of OBJECTS) if (far) objs[id].mesh.visible = false; else if (objs[id].mode !== 'away' && objs[id].mode !== 'gulped') objs[id].mesh.visible = true;
    if (far) { key.visible = false; halo.visible = false; }
  }

  sync();
  ch2.on('scatter', () => { if (!seq) sync(); });

  return {
    update,
    get open() { return isOpen(); },
    get trayOpen() { return tray; },
    hold() { return tray; },
    // the clam's own save (the time spent before the key): saved.ch2clam
    load(saved) { const c = saved && saved.ch2clam; stats = { t: c && Number.isFinite(+c.t) ? Math.max(0, +c.t) : 0 }; seen = !!(c && c.seen) || (!!ch2.s.done && !c); sync(); },
    write(saved) { saved.ch2clam = { t: Math.round(stats.t), seen }; },
    sync,
    // for tests and the integrator
    get stats() { return { ...stats }; },
    get busy() { return !!seq || !!taking; },
    get phase() { return seq ? seq.kind : taking ? 'key' : isOpen() ? (ch2.s.key ? 'done' : 'open') : 'shut'; },
    pos: C.clone(), mouth: mouth.clone(), face: face.clone(), keyPos: keyHome.clone(),
    sockets: sockets.map((s) => s.rest.clone()),
    get openK() { return openK; },
    place, takeBack, openTray, closeTray, showEnding,
    get objects() { return OBJECTS.map((id) => ({ id, mode: objs[id].mode, socket: objs[id].socket, pos: objs[id].mesh.position.clone() })); },
  };
}
