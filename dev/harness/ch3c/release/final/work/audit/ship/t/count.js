// counters put in before the page: triangles, calls, main-thread time per frame, GPU objects made and freed
module.exports = () => {
  window.__tri = 0; window.__calls = 0; window.__ft = []; window.__gpu = {};
  const P = WebGL2RenderingContext.prototype;
  const t = (mode, n, inst) => { window.__calls++; if (mode === 4) window.__tri += (n / 3) * inst; };
  const de = P.drawElements; P.drawElements = function (m, n, ...a) { t(m, n, 1); return de.call(this, m, n, ...a); };
  const da = P.drawArrays; P.drawArrays = function (m, f, n) { t(m, n, 1); return da.call(this, m, f, n); };
  const dei = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, i) { t(m, n, i); return dei.call(this, m, n, ty, o, i); };
  const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, i) { t(m, n, i); return dai.call(this, m, f, n, i); };
  for (const k of ['Buffer', 'Texture', 'Program', 'Shader', 'Framebuffer', 'Renderbuffer', 'VertexArray']) {
    window.__gpu[k] = 0; const c = P['create' + k], d = P['delete' + k];
    P['create' + k] = function (...a) { window.__gpu[k]++; return c.apply(this, a); };
    P['delete' + k] = function (o) { if (o) window.__gpu[k]--; return d.call(this, o); };
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((x) => { const a = performance.now(); try { cb(x); } finally { window.__ft.push(performance.now() - a); } });
  window.__perFrame = () => new Promise((res) => raf(() => { window.__tri = 0; window.__calls = 0; raf(() => res({ tri: Math.round(window.__tri), calls: window.__calls })); }));
};
