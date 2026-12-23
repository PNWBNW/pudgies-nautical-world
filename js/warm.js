// hfix: every shader built before it is needed.
// A phone takes a while over each shader program it builds, and three builds one the first time it draws something new
// (a kind of thing coming into view for the first time) or the first time a lit thing is drawn with a different number of
// lights: the diver's root, lamp and all, is hidden while the view is squeezed right up against the diver (main.js
// placeCamera), and every lit material in view then needed a program for two lights, all in one frame (a stall of up
// to a second, by the crowned berg). Here they are all built ahead: behind the title, and again as a dive starts.
// Nothing in the game changes: the same programs, built earlier.
import * as THREE from '../vendor/three.module.min.js';
import { isAfter } from './inkstyle.js';

const DRAWN = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
function drawables(scene) {
  const objs = [], mats = [];
  scene.traverse((o) => { if (DRAWN(o) && o.material) { objs.push(o); mats.push(o.material); } });
  return { objs, mats };
}

let settling = null, drawing = null;
// atTitle: also draw everything once, a few things at a time and into a single pixel, while atTitle() says the title is
// up (a phone's GPU driver can leave part of the work on a shader until the first time it really draws with it).
// ch3: atTitle() may answer 'wait': a still-picture cutscene is playing over the title, so nothing is drawn (or
// finished off) until it answers something else; false ends the drawing for good, as before.
export function warmShaders(renderer, scene, camera, ink, diver, atTitle = null) {
  if (ink && !ink.target) { setTimeout(() => warmShaders(renderer, scene, camera, ink, diver, atTitle), 100); return; }   // (the ink's target comes with its first frame)
  if (ink) ink.patchScene();   // (the toon patch first: a program built before it would be built again after)
  const { objs, mats } = drawables(scene);
  const target = renderer.getRenderTarget(), shown = diver ? diver.visible : true;
  // compile() builds a program for every object in the scene, hidden or not: the ones `keep` turns down are left out
  // for the moment (no material), so each is built only for the way it is really drawn
  const only = (keep, rt) => {
    for (let i = 0; i < objs.length; i++) objs[i].material = keep(mats[i]) ? mats[i] : null;
    renderer.setRenderTarget(rt);
    renderer.compile(scene, camera);
  };
  const passes = () => {
    if (ink) {
      only((m) => !isAfter(m), ink.target);   // the ink pass: into its target
      only((m) => isAfter(m), null);          // what goes over the ink, straight onto the screen
    } else only(() => true, null);
  };
  try {
    // without the diver's lamp first (the light count is in every program's key, though only the lit ones change
    // program when it changes: an unlit one first seen while the diver is hidden needs one too), then with it, as usual
    if (diver) { diver.visible = false; passes(); }
    if (diver) diver.visible = true;
    passes();
  } finally {
    for (let i = 0; i < objs.length; i++) objs[i].material = mats[i];
    if (diver) diver.visible = shown;
    renderer.setRenderTarget(target);
  }
  // the textures, uploaded now rather than on first sight
  const seen = new Set();
  const tex = (t) => { if (t && t.isTexture && !t.isRenderTargetTexture && !seen.has(t)) { seen.add(t); renderer.initTexture(t); } };
  for (const mm of new Set(mats)) {
    for (const m of Array.isArray(mm) ? mm : [mm]) {
      for (const k in m) tex(m[k]);
      if (m.uniforms) for (const k in m.uniforms) tex(m.uniforms[k] && m.uniforms[k].value);
    }
  }
  // Finish each program off (link, look up its uniforms) as the phone gets it done, a few at a time, so even that never
  // lands on one frame all at once (with KHR_parallel_shader_compile the phone builds them alongside the game); then the
  // drawing, if asked for.
  const par = renderer.extensions.has('KHR_parallel_shader_compile');
  const todo = renderer.info.programs.slice();
  clearTimeout(settling);
  const settle = () => {
    if (atTitle && atTitle() === 'wait') { settling = setTimeout(settle, 250); return; }   // ch3: a picture story is up: later
    let n = 0;
    for (let i = todo.length - 1; i >= 0; i--) {
      const p = todo[i];
      if (!p.program) { todo.splice(i, 1); continue; }   // (released meanwhile)
      if (par && !p.isReady()) continue;
      p.getUniforms();
      todo.splice(i, 1);
      if (!par && ++n >= 3) break;
    }
    if (todo.length) settling = setTimeout(settle, par ? 30 : 20);
    else { settling = null; if (atTitle) drawSoon(renderer, scene, camera, ink, diver, atTitle); }
  };
  settling = setTimeout(settle, 0);
}

// A few things at a time, between frames, until each has been drawn (each only ever once).
const warmed = new WeakSet();
function drawSoon(renderer, scene, camera, ink, diver, atTitle) {
  clearTimeout(drawing);
  const tick = () => {
    drawing = null;
    const at = atTitle();
    if (at === 'wait') { drawing = setTimeout(tick, 250); return; }   // ch3: held, not dropped (a picture story covers the title)
    if (at && drawSome(renderer, scene, camera, ink, diver, 40)) drawing = setTimeout(tick, 40);
  };
  drawing = setTimeout(tick, 40);
}

// Up to k drawables not yet drawn here, drawn once, hidden or not, near or far, with the diver's lamp and without: the
// ink pass's part into one pixel of the ink's own target, the rest onto one pixel of the screen (both drawn over by the
// next frame). Visibility and culling are put back exactly as they were; nothing moves (the world's matrices are worked
// out from where things already are, as every frame does). Returns how many it drew.
function drawSome(renderer, scene, camera, ink, diver, k) {
  const { objs, mats } = drawables(scene);
  const pick = new Set();
  for (let i = 0; i < objs.length && pick.size < k; i++) if (!warmed.has(objs[i])) pick.add(objs[i]);
  if (!pick.size) return 0;
  const nodes = [], vis = [], cull = [];
  scene.traverse((o) => { nodes.push(o); vis.push(o.visible); cull.push(o.frustumCulled); });
  const rt = ink ? ink.target : null, rtBox = rt ? rt.scissor.clone() : null, rtTest = rt ? rt.scissorTest : false;
  const target = renderer.getRenderTarget(), bg = scene.background, scissor = renderer.getScissorTest();
  const box = renderer.getScissor(new THREE.Vector4());
  const show = (keep) => { for (let i = 0; i < objs.length; i++) objs[i].visible = pick.has(objs[i]) && keep(mats[i]); };
  try {
    for (const o of nodes) { o.visible = true; o.frustumCulled = false; }
    if (rt) { rt.scissor.set(0, 0, 1, 1); rt.scissorTest = true; }
    renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
    for (const lamp of diver ? [true, false] : [true]) {
      if (diver) diver.visible = lamp;
      if (rt) {
        show((m) => !isAfter(m));
        renderer.setRenderTarget(rt); renderer.render(scene, camera);
        show((m) => isAfter(m));
      } else show(() => true);
      renderer.setRenderTarget(null); scene.background = null;
      renderer.render(scene, camera);
      scene.background = bg;
    }
  } finally {
    for (let i = 0; i < nodes.length; i++) { nodes[i].visible = vis[i]; nodes[i].frustumCulled = cull[i]; }
    if (rt) { rt.scissor.copy(rtBox); rt.scissorTest = rtTest; }
    scene.background = bg; renderer.setScissor(box); renderer.setScissorTest(scissor);
    renderer.setRenderTarget(target);
  }
  for (const o of pick) warmed.add(o);
  return pick.size;
}
