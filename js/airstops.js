// Air stops: bubble springs. A rounded mound on the sea floor (or a cave floor) with a glowing lip, and out of it a
// steady column of big, wobbling bubbles. Swim into the lower part of the column and you breathe: a snorkeller's
// way down to the deep, one spring at a time (the vents on the deep floor do the same). They are placed along the
// story's routes, a breath apart, so the whole story can be done on the snorkel; the scuba suit just doesn't need them.
// Drawn with three meshes in all (mounds, lips, bubbles), whatever the number of springs; the bubbles rise in the shader.
import * as THREE from '../vendor/three.module.min.js';

// Where they are. x, z: the spot; y: where to start looking down for the floor (default: the sea's own floor);
// h: how far up the column carries (clipped at the first rock, ice or the surface).
export const AIR_STOPS = {
  reef: [
    // in the Moonpool Caverns: on the Glow Garden's floor, so the far rooms (the Nook, the Crystal Gallery) are a breath away
    { name: 'Glow Garden spring', x: 33.5, y: -50, z: -51.5, h: 12 },
    // the canyon runs down to the ruins: the vent on its side at 42 m, then this one, at the trench floor beside the ruins
    { name: 'Ruins spring', x: -2, z: 186, h: 16 },
    // in the Knotted Halls (the last echo's maze, js/cave.js): on the floors of its tunnels, right in the way, so a
    // snorkeller swims through one at every turn without trying; one more at the end of each dead end. (The first hall
    // has its own vent, the hall of faces and the hollow on the back way an air dome each.) r: a tunnel-wide column.
    { name: 'Fork spring', x: -35.5, y: -38, z: 99, h: 6, r: 3 },
    { name: 'Bend spring', x: -26.5, y: -39.5, z: 101.5, h: 6, r: 3 },
    { name: 'Low road spring', x: -29.5, y: -45, z: 113, h: 6, r: 3 },
    { name: 'Crossway spring', x: -40, y: -43, z: 111.5, h: 6, r: 3 },
    { name: 'Whelk Nook spring', x: -52.6, y: -38.5, z: 95.6, h: 6, r: 3 },
    { name: 'Glimmer Nook spring', x: -51.2, y: -40.5, z: 104, h: 6, r: 3 },
    { name: 'Silent Nook spring', x: -42.6, y: -47.5, z: 119.5, h: 6, r: 3 },
    { name: 'Back way spring', x: -28.5, y: -60.5, z: 127, h: 6, r: 3 },
    { name: 'Deep bend spring', x: -28, y: -88.5, z: 175, h: 6, r: 3 },
  ],
  rime: [
    // on the playground's floor at the sinkhole's rim, clear of the crowned berg: a breath from the vent at the sinkhole's floor
    { name: 'Rim spring', x: 37, z: 33, h: 16 },
    // ch2: on the clam's ledge, behind the old clam (26 m): a snorkeller can take their time at the placing tray
    { name: 'Clam spring', x: 53.9, z: 0.8, h: 14 },
  ],
  // ch3: Waterville is shallow; two springs: one by the Whisper Weed out west, one on the Blue Dip's floor (24 m)
  waterville: [
    { name: 'Weed spring', x: -150, z: 64, h: 8 },
    { name: 'Dip spring', x: 118, z: 138, h: 16 },
  ],
};
export const STOP_R = 2.6;      // how close to the column's middle you have to be
export const STOP_BREATHE = 9;  // how far above the mouth the bubbles are thick enough to breathe

export function createAirStops(scene, world, floorY, mapId) {
  const solid = (x, y, z) => world.solids.dist(x, y, z);
  const overIce = (x, y, z) => (world.colliders || []).some((c) => (c.kind === 'floe' || c.kind === 'flat' || c.kind === 'berg') && Math.hypot(x - c.x, z - c.z) < c.r + 0.5 && y > (c.bottom ?? -Infinity) - 0.6);
  const stops = [];
  for (const s of AIR_STOPS[mapId] || []) {
    let y = s.y ?? floorY(s.x, s.z) + 2;
    if (s.y != null) { while (y > s.y - 30 && solid(s.x, y - 0.3, s.z) > 0.05) y -= 0.1; }   // down to the cave floor
    else y = floorY(s.x, s.z);
    let top = y + 0.6;
    while (top < -0.6 && top < y + s.h && solid(s.x, top + 0.8, s.z) > 0.6 && !overIce(s.x, top + 0.8, s.z)) top += 0.2;
    stops.push({ name: s.name, x: s.x, y: y + 0.55, z: s.z, top, r: s.r || STOP_R, breathe: Math.min(top, y + 0.55 + STOP_BREATHE), pos: new THREE.Vector3(s.x, y + 0.55, s.z) });
  }

  // ---------- the mounds and their glowing lips ----------
  const V2 = (x, y) => new THREE.Vector2(x, y);
  const moundGeo = new THREE.LatheGeometry([V2(0, -0.6), V2(1.9, -0.6), V2(1.75, -0.15), V2(1.3, 0.25), V2(0.95, 0.5), V2(0.72, 0.58), V2(0.6, 0.45), V2(0.42, 0.2), V2(0, 0.1)], 18);
  const lipGeo = new THREE.TorusGeometry(0.68, 0.14, 8, 22).rotateX(Math.PI / 2).translate(0, 0.56, 0);
  const thinFog = (mat, key) => {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * 0.2 * vFogDepth * vFogDepth));
      #endif`);
    };
    mat.customProgramCacheKey = () => 'airstop-' + key;
    return mat;
  };
  const rockCol = mapId === 'rime' ? 0x6f7f9a : mapId === 'waterville' ? 0xb8a07a : 0x8a7fa8;   // ch3: (+ waterville: sandstone)
  const mounds = new THREE.InstancedMesh(moundGeo, new THREE.MeshLambertMaterial({ color: rockCol, emissive: 0x1c2440 }), Math.max(1, stops.length));
  const lips = new THREE.InstancedMesh(lipGeo, thinFog(new THREE.MeshBasicMaterial({ color: 0x8ff6ff }), 'lip'), Math.max(1, stops.length));
  const o = new THREE.Object3D();
  stops.forEach((s, i) => { o.position.set(s.x, s.y - 0.55, s.z); o.rotation.set(0, i * 1.3, 0); o.scale.setScalar(1.25); o.updateMatrix(); mounds.setMatrixAt(i, o.matrix); lips.setMatrixAt(i, o.matrix); });
  lips.material.userData.inkKind = 0;   // ink: a glow, never outlined
  mounds.count = lips.count = stops.length;
  mounds.name = 'air stops'; lips.name = 'air stop lips';
  for (const m of [mounds, lips]) { m.computeBoundingSphere(); scene.add(m); }

  // ---------- the bubble columns ----------
  const PER = 22;   // bubbles per column
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = ball.index; geo.setAttribute('position', ball.attributes.position); geo.setAttribute('normal', ball.attributes.normal);
  const n = stops.length * PER, base = new Float32Array(n * 3), prm = new Float32Array(n * 4);
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  stops.forEach((s, i) => {
    for (let k = 0; k < PER; k++) {
      const j = i * PER + k, a = rnd() * 6.283, r = rnd() * 0.45;
      base.set([s.x + Math.cos(a) * r, s.y + 0.1, s.z + Math.sin(a) * r], j * 3);
      prm.set([Math.max(1, s.top - s.y), k / PER + rnd() * 0.03, 0.16 + rnd() * 0.22, 1.6 + rnd() * 1.1], j * 4);
    }
  });
  geo.setAttribute('aBase', new THREE.InstancedBufferAttribute(base, 3));
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(prm, 4));
  geo.instanceCount = n;
  const uTime = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    vertexShader: `
      attribute vec3 aBase; attribute vec4 aP;
      uniform float uTime;
      varying vec3 vN; varying vec3 vV; varying float vK;
      #include <fog_pars_vertex>
      void main() {
        float H = aP.x, t = fract(uTime * aP.w / H + aP.y), y = t * H;
        float s = aP.z * (0.6 + 1.1 * t) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.86, 1.0, t));
        vec3 wob = vec3(sin(uTime * 2.3 + aP.y * 40.0 + y * 0.7), 0.0, cos(uTime * 1.9 + aP.y * 31.0 + y * 0.6)) * (0.12 + 0.45 * t);
        vec3 p = aBase + vec3(0.0, y, 0.0) + wob + position * s * vec3(1.0, 0.8 + 0.12 * sin(uTime * 7.0 + aP.y * 9.0), 1.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vK = t;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying float vK;
      #include <fog_pars_fragment>
      void main() {
        float rim = 1.0 - abs(dot(normalize(vN), vV));
        float spec = pow(max(0.0, dot(normalize(vN), normalize(vec3(-0.4, 0.8, 0.45)))), 18.0);
        vec3 col = mix(vec3(0.66, 0.97, 1.0), vec3(1.0), rim * 0.6 + spec);
        float a = 0.2 + 0.8 * pow(rim, 1.6) + spec * 0.8;
        gl_FragColor = vec4(col, a * (1.0 - 0.35 * vK));
        #ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * 0.16 * vFogDepth * vFogDepth));
        #endif
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  mat.uniforms.uTime = uTime;
  const bubbles = new THREE.Mesh(geo, mat);
  bubbles.frustumCulled = false; bubbles.renderOrder = 4; bubbles.name = 'air stop bubbles';
  bubbles.visible = stops.length > 0;
  scene.add(bubbles);

  return {
    list: stops,
    // the spring whose column `p` is breathing from, if any
    over(p) {
      for (const s of stops) if ((p.x - s.x) ** 2 + (p.z - s.z) ** 2 < s.r * s.r && p.y > s.y - 1.5 && p.y < s.breathe) return s;
      return null;
    },
    update(dt) { uTime.value = (uTime.value + dt) % 3600; },
  };
}
