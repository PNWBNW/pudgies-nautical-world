// Frame profiler (tests only): loaded by index.html when the URL has ?prof=1, never otherwise. It changes nothing in
// the game: it wraps functions from the outside and records, per frame, how long the frame took and what happened in
// it (first-time shader programs, texture/geometry uploads, GC, long tasks, saves, DOM churn, audio nodes, story
// events), so a frame over 2x the median can be explained. window.__prof.report() returns the hitches.
import * as THREE from '../vendor/three.module.min.js';

const now = () => performance.now();
const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
const P = window.__prof = { frames: [], cur: null, on: true, events: [], longtasks: [] };
let cur = null;
const newFrame = () => ({
  t0: 0, iv: 0, work: 0, parts: {}, n: {}, ev: [], progs: [], heap0: 0, heap1: 0, gt: 0,
});
const part = (k, ms) => { if (cur) cur.parts[k] = (cur.parts[k] || 0) + ms; };
const cnt = (k, v = 1) => { if (cur) cur.n[k] = (cur.n[k] || 0) + v; };
const ev = (s) => { if (cur) cur.ev.push(s); else P.events.push([now(), s]); };
P.ev = ev; P.cnt = cnt;

// time a method on an object (part name k); wraps once
function timeIt(obj, name, k) {
  if (!obj || typeof obj[name] !== 'function' || obj[name].__prof) return;
  const f = obj[name];
  const w = function (...a) { const t = now(), h0 = P.heapParts ? heap() : 0; try { return f.apply(this, a); } finally { part(k, now() - t); if (P.heapParts) { const dh = heap() - h0; if (dh > 0) cnt(k + '.KB', Math.round(dh / 1024)); } } };
  w.__prof = true; obj[name] = w;
}

// ---- WebGL: compiles, links, the sync status reads (where a compile stall lands), uploads ----
{
  const G = WebGL2RenderingContext.prototype;
  const wrapGL = (name, k, size) => {
    const f = G[name]; if (!f) return;
    G[name] = function (...a) {
      const t = now();
      try { return f.apply(this, a); } finally { const ms = now() - t; cnt(k); part('gl.' + k, ms); if (size) cnt(k + 'B', size(a)); }
    };
  };
  wrapGL('compileShader', 'compile'); wrapGL('linkProgram', 'link');
  wrapGL('getProgramParameter', 'progParam'); wrapGL('getShaderParameter', 'shaderParam');
  wrapGL('getProgramInfoLog', 'progLog'); wrapGL('getShaderInfoLog', 'shaderLog');
  const bytes = (a) => { const v = a.find((x) => x && x.byteLength !== undefined); return v ? v.byteLength : (a.find((x) => x && x.width) ? a.find((x) => x && x.width).width * a.find((x) => x && x.width).height * 4 : 0); };
  wrapGL('texImage2D', 'texImg', bytes); wrapGL('texSubImage2D', 'texSub', bytes); wrapGL('texStorage2D', 'texStore');
  wrapGL('texImage3D', 'texImg3'); wrapGL('generateMipmap', 'mipmap');
  wrapGL('bufferData', 'buf', (a) => (typeof a[1] === 'number' ? a[1] : a[1] ? a[1].byteLength : 0));
  wrapGL('bufferSubData', 'bufSub', (a) => (a[2] ? a[2].byteLength : 0));
  wrapGL('readPixels', 'readPx'); wrapGL('renderbufferStorageMultisample', 'rbMS'); wrapGL('framebufferTexture2D', 'fbTex');
  wrapGL('createFramebuffer', 'newFB'); wrapGL('createTexture', 'newTex'); wrapGL('createBuffer', 'newBuf');
}

// ---- three: runtime geometry, object clones, materials compiled ----
{
  const wrapCount = (proto, name, k) => { const f = proto[name]; proto[name] = function (...a) { cnt(k); return f.apply(this, a); }; };
  wrapCount(THREE.BufferGeometry.prototype, 'setAttribute', 'geoAttr');
  wrapCount(THREE.BufferGeometry.prototype, 'setIndex', 'geoIndex');
  wrapCount(THREE.Vector3.prototype, 'clone', 'v3clone');
  wrapCount(THREE.Quaternion.prototype, 'clone', 'qclone');
  wrapCount(THREE.Color.prototype, 'clone', 'colclone');
  wrapCount(THREE.Matrix4.prototype, 'clone', 'm4clone');
  wrapCount(THREE.Material.prototype, 'clone', 'matclone');
  wrapCount(THREE.Object3D.prototype, 'add', 'objAdd');
  wrapCount(THREE.Object3D.prototype, 'remove', 'objRemove');
}

// ---- storage, DOM, audio ----
{
  const si = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { const t = now(); try { return si.call(this, k, v); } finally { cnt('save'); cnt('saveB', String(v).length); part('localStorage', now() - t); ev('save ' + k + ' ' + String(v).length + 'B'); } };
  const gb = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () { cnt('layoutRead'); return gb.call(this); };
  for (const p of ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft']) {
    const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, p);
    if (d && d.get) Object.defineProperty(HTMLElement.prototype, p, { ...d, get() { cnt('layoutRead'); return d.get.call(this); } });
  }
  const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  Object.defineProperty(Element.prototype, 'innerHTML', { ...ih, set(v) { cnt('innerHTML'); return ih.set.call(this, v); } });
  P.mo = new MutationObserver((recs) => cnt('domMut', recs.length));
  P.mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) for (const k of Object.getOwnPropertyNames(BaseAudioContext.prototype)) {
    if (!k.startsWith('create')) continue;
    const f = BaseAudioContext.prototype[k];
    BaseAudioContext.prototype[k] = function (...a) { cnt('audioNode'); return f.apply(this, a); };
  }
}

// ---- long tasks ----
try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.longtasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) { /* not here */ }

// ---- the frame: main.js asks for requestAnimationFrame(frame) every frame; wrap that one ----
const raf = window.requestAnimationFrame.bind(window);
let lastStart = 0;
let lightsWas = -1, d = null, progN = 0, texN = 0, geoN = 0, inkRt = null, slowWas = 0, hitWas = 0, cardWas = null, lastHeap = 0;
function begin() {
  const f = cur = newFrame();
  f.t0 = now(); f.iv = lastStart ? f.t0 - lastStart : 0; lastStart = f.t0;
  f.heap0 = heap();
  if (lastHeap && f.heap0 < lastHeap - 512 * 1024) f.ev.push('GC(between) -' + ((lastHeap - f.heap0) / 1048576).toFixed(1) + 'MB');
  return f;
}
function end(f) {
  f.work = now() - f.t0;
  cnt('domMut', P.mo.takeRecords().length);
  f.heap1 = heap(); lastHeap = f.heap1;
  if (f.heap1 > f.heap0) f.n.allocKB = Math.round((f.heap1 - f.heap0) / 1024);
  if (f.heap1 < f.heap0 - 512 * 1024) f.ev.push('GC(in frame) -' + ((f.heap0 - f.heap1) / 1048576).toFixed(1) + 'MB');
  if (d) after(f);
  P.frames.push(f); cur = null;
}
window.requestAnimationFrame = function (cb) {
  if (cb && cb.name === 'frame' && P.on) {
    return raf((ts) => { const f = begin(); try { cb(ts); } finally { end(f); } });
  }
  return raf(cb);
};
// a frame driven by a test (the game's own loop held: G.journal): fn() steps and draws; iv is then the frame's own time
P.frame = (fn) => { const f = begin(); try { return fn(); } finally { end(f); f.iv = f.work; } };

function after(f) {
  const r = d.renderer, info = r.info;
  f.gt = +d.G.time.toFixed(2);
  f.calls = info.render.calls; f.tris = info.render.triangles;
  const progs = info.programs || [];
  if (progs.length !== progN) {
    if (progs.length > progN) {
      // which materials use the new programs (and on what objects): the scene's, then the ink pass's own
      const fresh = new Set(progs.slice(progN)), who = new Map();
      const look = (o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { const pr = r.properties.get(m).currentProgram; if (pr && fresh.has(pr)) { const k = pr.id; const nm = (o.name || (o.parent && o.parent.name) || o.type) + ':' + m.type + (m.name ? '(' + m.name + ')' : '') + (m.userData && m.userData.ink ? '+ink' : ''); if (!who.has(k)) who.set(k, new Set()); if (who.get(k).size < 3) who.get(k).add(nm); } } };
      d.scene.traverse(look);
      for (const p of fresh) f.progs.push('#' + p.id + '[' + (who.has(p.id) ? [...who.get(p.id)].join('|') : '?') + ']');
    }
    else f.ev.push('programs ' + progN + '->' + progs.length);
    progN = progs.length;
  }
  // (three keeps programs in an array, newest last; a released one shrinks it: record the names now present but new)
  if (info.memory.textures !== texN) { f.ev.push('textures ' + texN + '->' + info.memory.textures); texN = info.memory.textures; }
  if (info.memory.geometries !== geoN) { f.ev.push('geometries ' + geoN + '->' + info.memory.geometries); geoN = info.memory.geometries; }
  const ink = window.__ink;
  if (ink && ink.target !== inkRt) { f.ev.push('ink target ' + (ink.target ? ink.target.width + 'x' + ink.target.height : 'none')); inkRt = ink.target; }
  if (d.G.slowT > 0 && !(slowWas > 0)) f.ev.push('slowMo ' + d.G.slowT.toFixed(2));
  slowWas = d.G.slowT;
  if (d.G.hitStop > 0 && !(hitWas > 0)) f.ev.push('hitStop');
  hitWas = d.G.hitStop;
  const card = document.getElementById('story');
  const title = card && !card.classList.contains('hidden') ? (document.getElementById('story-title') || {}).textContent : null;
  if (title !== cardWas) { f.ev.push('card ' + (title || 'closed')); cardWas = title; }
  // the lights three will count this frame (a light under a hidden parent drops out, and every lit program changes)
  let nl = 0; d.scene.traverseVisible((o) => { if (o.isLight) nl++; });
  if (nl !== lightsWas) { f.ev.push('visible lights ' + lightsWas + '->' + nl); lightsWas = nl; }
  f.pos = [d.P.pos.x, d.P.pos.y, d.P.pos.z].map((v) => +v.toFixed(1));
}

function hook() {
  d = window.__dive;
  const s = d.story || {};
  timeIt(d.fish, 'update', 'fish'); timeIt(d.fx, 'update', 'fx'); timeIt(d.story, 'update', 'story(all)');
  timeIt(s.pups, 'update', 'pups'); timeIt(s.clam, 'update', 'clam'); timeIt(s.story2, 'update', 'ch2story');
  timeIt(d.world, 'update', 'world'); timeIt(d.world.shellSystem, 'update', 'shells'); timeIt(d.topside, 'update', 'topside');
  timeIt(d.airStops, 'update', 'airStops'); timeIt(d.input, 'poll', 'poll(+bot)');
  timeIt(d.renderer, 'render', 'render'); timeIt(d.renderer, 'compile', 'compile');
  for (const k of Object.keys(d.hud)) if (typeof d.hud[k] === 'function') timeIt(d.hud, k, 'hud');
  if (window.__ink) timeIt(window.__ink, 'render', 'ink');
  const sol = d.world.solids;
  if (sol) {
    const dist = sol.dist; sol.dist = function (x, y, z, h) { cnt('dist'); return dist.call(this, x, y, z, h); };
    timeIt(sol, 'clearTo', 'clearTo'); timeIt(sol, 'push', 'push'); timeIt(sol, 'roofOver', 'roofOver');
    const ct = sol.clearTo; sol.clearTo = function (...a) { cnt('clearTo'); return ct.apply(this, a); };
  }
  const ch2 = s.ch2 || (window.__ch2 && window.__ch2.ch2);
  if (ch2 && ch2.on) for (const e of ['clue', 'met', 'win', 'scatter', 'key', 'reset', 'change']) ch2.on(e, (a) => ev('ch2:' + e + (a !== undefined ? ' ' + a : '')));
  const toast = d.hud.toast; d.hud.toast = function (html, k) { ev('toast ' + String(html).replace(/<[^>]+>/g, ' ').slice(0, 40)); return toast.call(this, html, k); };
  const say = s.story2 && s.story2.say; if (say) s.story2.say = function (title, ...a) { ev('say ' + title); return say.call(this, title, ...a); };
  progN = (d.renderer.info.programs || []).length; texN = d.renderer.info.memory.textures; geoN = d.renderer.info.memory.geometries;
  P.hooked = true;
}
(function wait() { if (window.__dive && window.__dive.renderer) hook(); else setTimeout(wait, 50); })();

// ---- the report: frames over k x the median interval, with what happened in them ----
P.reset = () => { P.frames.length = 0; P.longtasks.length = 0; };
P.report = (k = 2, from = 0) => {
  const fr = P.frames.filter((f) => f.t0 >= from && f.iv > 0);
  if (!fr.length) return null;
  const ivs = fr.map((f) => f.iv).sort((a, b) => a - b), works = fr.map((f) => f.work).sort((a, b) => a - b);
  const q = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
  const med = q(ivs, 0.5), medW = q(works, 0.5);
  const partMed = {};
  for (const f of fr) for (const [kk, v] of Object.entries(f.parts)) (partMed[kk] ||= []).push(v);
  for (const kk in partMed) { const a = partMed[kk].sort((x, y) => x - y); partMed[kk] = +q(a, 0.5).toFixed(2); }
  const hitches = [];
  for (let i = 0; i < fr.length; i++) {
    const f = fr[i];
    if (f.iv <= k * med && f.work <= k * medW) continue;
    const lt = P.longtasks.filter(([s, du]) => s < f.t0 + f.work && s + du > f.t0 - f.iv).map(([s, du]) => +du.toFixed(0));
    const over = Object.entries(f.parts).map(([kk, v]) => [kk, +v.toFixed(1), +(v - (partMed[kk] || 0)).toFixed(1)]).filter((x) => x[2] > 2).sort((a, b) => b[2] - a[2]);
    hitches.push({ i, t: +(f.t0 / 1000).toFixed(2), gt: f.gt, iv: +f.iv.toFixed(1), work: +f.work.toFixed(1), over, progs: f.progs, ev: f.ev, n: f.n, longtasks: lt, pos: f.pos, heapMB: +(f.heap1 / 1048576).toFixed(1) });
  }
  return { frames: fr.length, medIv: +med.toFixed(1), p90Iv: +q(ivs, 0.9).toFixed(1), p99Iv: +q(ivs, 0.99).toFixed(1), maxIv: +ivs[ivs.length - 1].toFixed(1), medWork: +medW.toFixed(1), p99Work: +q(works, 0.99).toFixed(1), partMed, hitches };
};
