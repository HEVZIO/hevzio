import {useEffect, useRef} from 'react';
import {freeGraphics, pacer, watchSpeed} from '~/lib/pace.js';

// How sharp the light is drawn. A phone that can't keep up lowers it for every section at once.
let detail = 1;

/**
 * Abstract moving light behind the white sections, drawn in the page's own ink so it reverses in dark mode.
 * Each scene returns how much ink goes on one pixel, from 0 to 1.
 * In every scene: p is the pixel in CSS px from the top left, S the section's size, T seconds, M the pointer.
 */
const SCENES = {
  // Lightning: a bolt grows down, flickers once and burns away while storm light rolls behind it.
  storm: `
    float path(float y, float s) {
      return (noise(vec2(y * 0.0042, s)) - 0.5) * 300.0 + (noise(vec2(y * 0.019, s + 7.0)) - 0.5) * 95.0 + (noise(vec2(y * 0.075, s + 3.0)) - 0.5) * 24.0;
    }
    vec2 bolt(float n, float every, float shift) {
      float t = T / every + shift;
      float id = floor(t), f = fract(t) * every;
      float s = id * 13.7 + n * 41.3;
      float grow = min(1.0, f / 0.22);
      float life = exp(-max(0.0, f - 0.22) * 0.85) * (1.0 - 0.45 * exp(-pow((f - 0.42) * 16.0, 2.0)));
      float x0 = S.x * (0.08 + 0.84 * hash(vec2(id, n)));
      float lean = (hash(vec2(n, id)) - 0.5) * 0.7;
      float y = p.y, far = S.y * (0.75 + 0.35 * hash(vec2(id, n + 5.0)));
      float x = x0 + lean * y + path(y, s) - path(0.0, s);
      float d = abs(p.x - x);
      float w = mix(4.2, 0.7, clamp(y / far, 0.0, 1.0));
      float on = 1.0 - smoothstep(far * grow - 8.0, far * grow, y);
      float core = (1.0 - smoothstep(w, w + 1.4, d)) * on;
      float tip = 1.0 - smoothstep(far * grow - 190.0, far * grow + 40.0, y);
      float mid = x0 + lean * y + (noise(vec2(y * 0.0042, s)) - 0.5) * 300.0 - path(0.0, s);
      float halo = exp(-pow((p.x - mid) / 120.0, 2.0)) * tip * 0.6;
      for (int i = 0; i < 4; i++) {
        float k = float(i), y1 = far * (0.12 + 0.19 * k + 0.08 * hash(vec2(s, k)));
        float side = hash(vec2(k, s)) < 0.5 ? -1.0 : 1.0;
        float run = y - y1, reach = far * (0.16 + 0.2 * hash(vec2(s + 2.0, k)));
        if (run < 0.0 || run > reach) continue;
        float bx = x0 + lean * y1 + path(y1, s) - path(0.0, s) + side * run * (0.7 + 0.7 * hash(vec2(k, s + 9.0))) + path(run, s + k + 20.0) * 0.45 - path(0.0, s + k + 20.0) * 0.45;
        float bd = abs(p.x - bx), bw = 2.0 * (1.0 - run / reach);
        core = max(core, (1.0 - smoothstep(bw, bw + 1.3, bd)) * on * 0.8);
      }
      return vec2(core, halo) * life;
    }
    float ink() {
      vec2 b = max(bolt(1.0, 4.3, 0.62), bolt(2.0, 6.1, 0.38));
      vec2 q = p / 430.0;
      float cloud = smoothstep(0.42, 0.85, fbm(q + vec2(T * 0.03, 0.0) + fbm(q * 1.7 - T * 0.02)));
      return max(b.x * 0.92, cloud * (0.13 + b.y * 0.4) + b.y * 0.2);
    }`,
  // Street light through blinds, bent as if something is moving outside.
  blinds: `
    float ink() {
      vec2 q = (p - S * 0.5) / 700.0;
      q += (M / S - 0.5) * vec2(-0.12, -0.08);
      q = rot(-0.32) * q;
      q.x += q.y * 0.35;
      float bend = (fbm(q * 1.6 + T * 0.05) - 0.5) * 0.22;
      float soft = 0.10 + 0.22 * smoothstep(-0.6, 0.8, q.x);
      float slat = smoothstep(0.5 - soft, 0.5 + soft, abs(fract((q.y + bend) * 6.5) - 0.5) * 2.0);
      float pane = smoothstep(0.0, 0.05, abs(fract(q.x * 1.05 + 0.32 + bend * 0.4) - 0.5) - 0.02);
      float passing = 0.62 + 0.38 * sin(q.x * 2.2 - T * 0.45);
      return (1.0 - slat * pane) * 0.27 * passing;
    }`,
  // A halftone field that swells where the light passes.
  halftone: `
    float ink() {
      vec2 g = rot(0.42) * p / 15.0;
      vec2 c = (floor(g) + 0.5) * 15.0;
      vec2 at = rot(-0.42) * c;
      float wave = 0.5 + 0.5 * sin(at.x * 0.0062 + fbm(at / 380.0 + T * 0.05) * 7.0 - T * 0.55);
      float near = exp(-dot(at - M, at - M) / 42000.0);
      float r = 0.47 * clamp(wave * wave * 0.9 + near * 0.5, 0.0, 1.0);
      return (1.0 - smoothstep(r - 0.06, r + 0.06, length(fract(g) - 0.5))) * step(0.05, r) * 0.34;
    }`,
  // Contour lines of a slow swell, like a map of the dark.
  contour: `
    float ink() {
      vec2 q = p / 560.0;
      float h = fbm(q + vec2(T * 0.022, -T * 0.014) + 0.55 * fbm(q * 1.3 + T * 0.02)) + 0.09 * exp(-dot(p - M, p - M) / 60000.0);
      float v = h * 26.0, w = fwidth(v);
      float line = 1.0 - smoothstep(w * 0.7, w * 1.7, abs(fract(v) - 0.5));
      float heavy = step(3.5, mod(floor(v), 5.0));
      return line * mix(0.24, 0.62, heavy);
    }`,
  // Star trails: one night of a camera left open.
  trails: `
    float ink() {
      vec2 c = vec2(S.x * 0.78, S.y * 0.46);
      vec2 q = p - c;
      float r = length(q), ring = floor(r / 7.0), a = atan(q.y, q.x) / 6.2832 + 0.5;
      float s = 0.0;
      for (int i = 0; i < 2; i++) {
        float k = float(i) * 31.0;
        float begin = hash(vec2(ring, 2.0 + k)), len = 0.05 + 0.26 * hash(vec2(ring, 5.0 + k));
        float f = fract(a - begin - T * 0.006);
        s = max(s, smoothstep(0.0, len, f) * step(f, len) * step(0.35, hash(vec2(ring, 9.0 + k))));
      }
      float thick = 0.8 + 1.5 * hash(vec2(ring, 3.0));
      return s * (1.0 - smoothstep(thick, thick + 1.0, abs(mod(r, 7.0) - 3.5))) * 0.6 * smoothstep(112.0, 150.0, r);
    }`,
  // Poured metal.
  chrome: `
    float ink() {
      vec2 q = p / 520.0 + (M / S - 0.5) * 0.2;
      vec2 a = vec2(fbm(q + T * 0.045), fbm(q + 5.2 - T * 0.035));
      vec2 b = vec2(fbm(q + 2.6 * a + 1.7), fbm(q + 2.6 * a + 9.2 + T * 0.03));
      float h = fbm(q + 2.8 * b);
      float bands = 0.5 + 0.5 * sin(h * 21.0 + b.x * 6.0);
      return pow(bands, 2.6) * 0.5;
    }`,
  // Headlights sweeping round a corner.
  rays: `
    float ink() {
      vec2 q = p - vec2(S.x * 1.02, -60.0);
      float a = atan(q.y, -q.x), r = length(q);
      float beam = fbm(vec2(a * 7.0 + T * 0.09, 1.0)) * 0.6 + fbm(vec2(a * 19.0 - T * 0.13, 4.0)) * 0.4;
      return smoothstep(0.44, 0.7, beam) * 0.42 * exp(-r / (S.x * 0.75));
    }`,
  // Two drops in still water.
  ripples: `
    float ink() {
      vec2 a = p - vec2(S.x * 0.9, S.y * 0.25), b = p - vec2(S.x * 0.74, S.y * 0.85), m = p - M;
      float w = sin(length(a) / 10.0 - T * 1.7) * exp(-length(a) / 620.0) + sin(length(b) / 13.0 - T * 1.3) * exp(-length(b) / 620.0);
      w += 0.7 * sin(length(m) / 8.0 - T * 3.0) * exp(-length(m) / 130.0);
      return smoothstep(0.25, 1.15, w) * 0.55;
    }`,
  // Light off the bottom of a pool at night.
  caustic: `
    float ink() {
      vec2 q = mod(p / 62.0, 6.28318) - 250.0, i = q;
      float c = 1.0;
      for (int n = 0; n < 5; n++) {
        float t = (T * 0.4 + 23.0) * (1.0 - 3.5 / float(n + 1));
        i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
        c += 1.0 / length(vec2(q.x / (sin(i.x + t) / 0.005), q.y / (cos(i.y + t) / 0.005)));
      }
      c = 1.17 - pow(c / 5.0, 1.4);
      return min(pow(abs(c), 8.0), 1.0) * 0.5;
    }`,
  // Two screens of fine lines sliding over each other.
  moire: `
    float ink() {
      vec2 q = p - S * vec2(0.8, 0.4);
      float a = sin(length(q) * 0.62), b = sin(length(q - vec2(38.0 * cos(T * 0.17), 30.0 * sin(T * 0.21))) * 0.62);
      return smoothstep(0.2, 0.9, a * b) * 0.34;
    }`,
  // Cracked glass. The pieces shift and catch the light one at a time.
  shards: `
    vec2 at(vec2 c) { vec2 h = vec2(hash(c), hash(c + 17.0)); return 0.5 + 0.42 * sin(T * 0.25 + 6.2832 * h); }
    float ink() {
      vec2 q = p / 150.0, c = floor(q), f = fract(q), near = vec2(0.0), who = vec2(0.0);
      float best = 9.0, edge = 9.0;
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
        vec2 g = vec2(x, y), d = g + at(c + g) - f;
        if (dot(d, d) < best) { best = dot(d, d); near = d; who = c + g; }
      }
      for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) {
        vec2 g = vec2(x, y), d = g + at(c + g) - f;
        if (dot(d - near, d - near) > 0.0001) edge = min(edge, dot(0.5 * (d + near), normalize(d - near)));
      }
      float glint = pow(0.5 + 0.5 * sin(T * 0.5 + hash(who) * 40.0), 4.0);
      return max((1.0 - smoothstep(0.006, 0.018, edge)) * 0.5, glint * 0.24 * smoothstep(0.0, 0.7, edge + 0.3));
    }`,
  // Smoke in a spotlight, soft enough to sit behind a photo.
  smoke: `
    float ink() {
      vec2 q = p / 640.0;
      q.y += T * 0.03;
      q += 0.7 * vec2(fbm(q * 1.4 + T * 0.02), fbm(q * 1.4 + 8.0));
      float wisp = 1.0 - abs(2.0 * fbm(q * 1.8) - 1.0);
      return pow(wisp, 5.0) * 0.34;
    }`,
  // Rain running down a window.
  drizzle: `
    float ink() {
      float s = 0.0;
      for (int i = 0; i < 3; i++) {
        float k = float(i), w = 13.0 + 9.0 * k;
        float x = p.x + p.y * 0.16, col = floor(x / w);
        float speed = 90.0 + 160.0 * hash(vec2(col, k)), gap = 420.0 + 500.0 * hash(vec2(col, k + 3.0));
        float f = mod(p.y - T * speed + 2000.0 * hash(vec2(col, k + 6.0)), gap) / gap;
        s = max(s, smoothstep(0.72, 1.0, f) * (1.0 - smoothstep(0.4, 1.2, abs(mod(x, w) - w * 0.5))) * (0.7 - 0.16 * k));
      }
      return s * 0.6;
    }`,
  // A pulse running down a bundle of wires.
  pulse: `
    float ink() {
      float s = 0.0, x = p.x / S.x;
      for (int i = 0; i < 9; i++) {
        float k = float(i) / 8.0;
        float swell = exp(-pow((x - fract(T * 0.07 + 0.55)) * 3.2, 2.0)) + 0.18;
        float y = S.y * 0.5 + (k - 0.5) * S.y * 0.5 * (1.2 - swell) + sin(x * 16.0 + T * 0.9 + k * 2.6) * S.y * 0.3 * swell * (k - 0.2);
        s = max(s, (1.0 - smoothstep(0.7, 1.9, abs(p.y - y))) * (0.35 + 0.5 * k));
      }
      return s * 0.6;
    }`,
  // A torn signal, for the strip at the bottom of every page.
  signal: `
    float ink() {
      float row = floor(p.y / 5.0), slot = floor(T * 1.6 + hash(vec2(row, 1.0)) * 9.0);
      float x = p.x / S.x + hash(vec2(row, slot)) * 3.0 + T * 0.02 * (hash(vec2(row, 4.0)) - 0.5);
      float run = step(0.66, noise(vec2(x * 9.0, row * 7.3 + slot)));
      return run * step(1.4, mod(p.y, 5.0)) * 0.2;
    }`,
};

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const frag = (scene) => `#version 300 es
precision highp float;
uniform vec2 S, M;
uniform float T, D, L;
out vec4 color;
vec2 p;
float hash(vec2 v) { vec3 q = fract(vec3(v.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 v) {
  float s = 0.0, k = 0.5;
  for (int i = 0; i < 4; i++) { s += k * noise(v); v = mat2(1.6, 1.2, -1.2, 1.6) * v; k *= 0.5; }
  return s / 0.9375;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
${scene}
void main() {
  p = vec2(gl_FragCoord.x, S.y * D - gl_FragCoord.y) / D;
  float k = clamp(ink(), 0.0, 1.0);
  color = vec4(vec3(L) * k, k);
}`;

export function Backdrop({kind}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = {x: -4000, y: -4000};
    const to = {x: -4000, y: -4000};
    const from = performance.now();
    let gl = null;
    let u = null;
    let dead = false;
    let raf = 0;
    let visible = false;
    const due = pacer(30);
    const speed = watchSpeed(() => (detail = Math.max(0.45, detail * 0.8)));
    // Phones have no pointer resting on the page, so the light wanders by itself and follows the scroll.
    const roams = matchMedia('(hover: none)').matches && !still;
    let touched = -9999;

    // Nothing is set up until the section comes near the screen.
    const begin = () => {
      if (gl || dead) return Boolean(gl);
      gl = canvas.getContext('webgl2', {alpha: true, antialias: false, depth: false, powerPreference: 'low-power'});
      if (!gl) return !(dead = true);
      const program = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag(SCENES[kind])]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const taken = gl.isContextLost();
        // The page is fine without its backdrop, so a phone that can't draw it just stays plain.
        if (!taken) console.warn(`Backdrop "${kind}" could not start.`);
        gl = null;
        dead = true;
        return false;
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(program, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      u = Object.fromEntries(['S', 'M', 'T', 'D', 'L'].map((n) => [n, gl.getUniformLocation(program, n)]));
      return true;
    };
    const draw = (now) => {
      if (!begin()) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const d = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.5 : 1.25) * detail;
      const [cw, ch] = [Math.round(w * d), Math.round(h * d)];
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      if (roams && now - touched > 1500) {
        const first = to.x < -3000;
        to.x = w * (0.5 + 0.4 * Math.cos(now / 2900));
        to.y = innerHeight * (0.5 + 0.22 * Math.sin(now / 2100)) - canvas.getBoundingClientRect().top;
        if (first) Object.assign(at, to);
      }
      at.x += (to.x - at.x) * 0.12;
      at.y += (to.y - at.y) * 0.12;
      gl.uniform2f(u.S, w, h);
      gl.uniform2f(u.M, at.x, at.y);
      gl.uniform1f(u.T, still ? 0.7 : (now - from) / 1000);
      gl.uniform1f(u.D, d);
      gl.uniform1f(u.L, document.documentElement.dataset.theme === 'dark' ? 1 : 0.067);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.classList.add('ready');
    };
    // Thirty frames a second is plenty for slow light, and easy on batteries.
    const tick = (now) => {
      raf = 0;
      speed(now);
      if (due(now)) draw(now);
      if (visible && !document.hidden && !still && !dead) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf && visible && !document.hidden && !dead) raf = requestAnimationFrame(tick);
    };
    const move = (e) => {
      if (!visible) return;
      const box = canvas.getBoundingClientRect();
      touched = performance.now();
      const first = to.x < -3000;
      to.x = e.clientX - box.left;
      to.y = e.clientY - box.top;
      if (first) Object.assign(at, to);
    };
    const lost = (e) => {
      e.preventDefault();
      gl = null;
      dead = true;
      canvas.classList.remove('ready');
    };
    // Phones take graphics memory back when another app is opened. Start over once it is returned.
    const found = () => {
      gl = null;
      dead = false;
      start();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }, {rootMargin: '120px'});
    io.observe(canvas);
    const ro = new ResizeObserver(start);
    ro.observe(canvas);
    addEventListener('pointermove', move, {passive: true});
    addEventListener('hevzio:theme', start);
    document.addEventListener('visibilitychange', start);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', found);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener('pointermove', move);
      removeEventListener('hevzio:theme', start);
      document.removeEventListener('visibilitychange', start);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', found);
      freeGraphics(canvas, gl);
    };
  }, [kind]);

  return <canvas ref={ref} className={`backdrop bd-${kind}`} aria-hidden="true" />;
}
