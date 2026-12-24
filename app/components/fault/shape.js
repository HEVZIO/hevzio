import * as THREE from 'three';

// The star from the wordmark, blown up into a solid: five uneven arms, soft corners, puffed like a balloon.
const ARMS = [1.06, 1, 1.04, 1.02, 0.98];
const TURN = 1.204;
const AROUND = 220;
const RINGS = 20;
export const DEEP = 0.44;

const corners = [];
for (let i = 0; i < 5; i++) {
  const a = TURN - (i * Math.PI * 2) / 5;
  corners.push([Math.cos(a) * ARMS[i], Math.sin(a) * ARMS[i]]);
  corners.push([Math.cos(a - Math.PI / 5) * 0.5, Math.sin(a - Math.PI / 5) * 0.5]);
}
const rim = [];
corners.forEach((c, i) => {
  const before = corners[(i + 9) % 10];
  const after = corners[(i + 1) % 10];
  const cut = i % 2 ? 0.2 : 0.15;
  const near = (p) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1]);
    return [c[0] + ((p[0] - c[0]) * cut) / d, c[1] + ((p[1] - c[1]) * cut) / d];
  };
  const [a, b] = [near(before), near(after)];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    rim.push([0, 1].map((n) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * c[n] + t * t * b[n]));
  }
});

/** How far the star reaches in every direction, looked up instead of worked out each time. */
const REACH = new Float32Array(2880);
for (let i = 0; i < REACH.length; i++) {
  const a = (i / REACH.length) * Math.PI * 2;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  let best = 0.4;
  for (let k = 0; k < rim.length; k++) {
    const p = rim[k];
    const q = rim[(k + 1) % rim.length];
    const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
    const det = ex * dy - ey * dx;
    if (Math.abs(det) < 1e-9) continue;
    const r = (ex * p[1] - ey * p[0]) / det;
    const s = (dx * p[1] - dy * p[0]) / det;
    if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = r;
  }
  REACH[i] = best;
}
// Smoothed a little, so highlights glide over the skin instead of catching on it.
for (let pass = 0; pass < 3; pass++) {
  const old = REACH.slice();
  for (let i = 0; i < old.length; i++) {
    let sum = 0;
    for (let k = -14; k <= 14; k++) sum += old[(i + k + old.length) % old.length];
    REACH[i] = sum / 29;
  }
}
const reach = (x, y) => {
  const f = ((Math.atan2(y, x) / (Math.PI * 2) + 1) % 1) * REACH.length;
  const i = Math.floor(f);
  return REACH[i % REACH.length] + (REACH[(i + 1) % REACH.length] - REACH[i % REACH.length]) * (f - i);
};
/** Half the thickness of the star at a point. */
export const thick = (x, y) => {
  const t = Math.min(1, Math.hypot(x, y) / reach(x, y));
  return DEEP * (1 - t ** 2.3) ** 0.55;
};
export const inside = (x, y, edge = 1) => Math.hypot(x, y) < reach(x, y) * edge;

const wave = (x, y, s) => Math.sin(x * 7.1 + s) * Math.cos(y * 6.3 - s * 1.7) * 0.5 + Math.sin(x * 15.3 - y * 13.1 + s * 2.3) * 0.3 + Math.sin(x * 31 + y * 27 + s) * 0.2;

// One flat net of points, shared by every star and every break.
const NET = {x: [], y: [], tris: [], edge: []};
NET.x.push(0);
NET.y.push(0);
NET.edge.push(false);
for (let k = 1; k <= RINGS; k++) {
  const t = Math.sin(((k / RINGS) * Math.PI) / 2) ** 0.95;
  for (let i = 0; i < AROUND; i++) {
    const a = (i / AROUND) * Math.PI * 2;
    const r = reach(Math.cos(a), Math.sin(a)) * t;
    NET.x.push(Math.cos(a) * r);
    NET.y.push(Math.sin(a) * r);
    NET.edge.push(k === RINGS);
  }
}
const id = (k, i) => 1 + (k - 1) * AROUND + (i % AROUND);
for (let i = 0; i < AROUND; i++) {
  NET.tris.push([0, id(1, i), id(1, i + 1)]);
  for (let k = 1; k < RINGS; k++) {
    NET.tris.push([id(k, i), id(k + 1, i), id(k + 1, i + 1)]);
    NET.tris.push([id(k, i), id(k + 1, i + 1), id(k, i + 1)]);
  }
}

/**
 * Breaks the star the way glass breaks: small pieces where it was hit, long ones further out.
 * Every piece is a closed solid with the skin outside and rough material inside, centered on itself.
 */
export function fracture(hx, hy, count) {
  const seeds = [];
  for (let tries = 0; seeds.length < count && tries < 4000; tries++) {
    const close = seeds.length < count * 0.55;
    const a = Math.random() * 6.283;
    const r = Math.random() ** 1.5 * 0.85;
    const x = close ? hx + Math.cos(a) * r : Math.random() * 2.2 - 1.1;
    const y = close ? hy + Math.sin(a) * r : Math.random() * 2.2 - 1.1;
    if (inside(x, y, 0.94) && seeds.every((s) => Math.hypot(s[0] - x, s[1] - y) > (close ? 0.07 : 0.17))) seeds.push([x, y]);
  }
  const X = Float32Array.from(NET.x);
  const Y = Float32Array.from(NET.y);
  const nearest = (x, y) => {
    let a = 0;
    let best = 1e9;
    for (let i = 0; i < seeds.length; i++) {
      const d = (seeds[i][0] - x) ** 2 + (seeds[i][1] - y) ** 2;
      if (d < best) {
        best = d;
        a = i;
      }
    }
    return a;
  };
  const cell = NET.tris.map(([a, b, c]) => nearest((X[a] + X[b] + X[c]) / 3, (Y[a] + Y[b] + Y[c]) / 3));
  // Points beside a crack move onto it, so cracks run straight instead of following the net.
  const touch = Array.from({length: X.length}, () => new Set());
  NET.tris.forEach((t, i) => t.forEach((v) => touch[v].add(cell[i])));
  for (let v = 0; v < X.length; v++) {
    const near = [...touch[v]];
    if (near.length < 2 || NET.edge[v]) continue;
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 1; k < near.length; k++) {
        const p = seeds[near[0]];
        const q = seeds[near[k]];
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const n = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
        const off = (X[v] - (p[0] + q[0]) / 2) * n[0] + (Y[v] - (p[1] + q[1]) / 2) * n[1];
        X[v] -= n[0] * off;
        Y[v] -= n[1] * off;
      }
    }
  }
  const Z = X.map((x, v) => (NET.edge[v] ? 0 : thick(x, Y[v])));
  const s = Math.random() * 10;
  const mid = X.map((x, v) => Z[v] * 0.5 * wave(x, Y[v], s));
  const skin = new Array(X.length);
  const e = 0.018;
  for (let v = 0; v < X.length; v++) {
    const l = Math.hypot(X[v], Y[v]) || 1;
    if (NET.edge[v]) {
      // Around the rim the skin faces straight out.
      const i = (v - 1) % AROUND;
      const a = id(RINGS, i + 1);
      const b = id(RINGS, i + AROUND - 1);
      const n = [Y[a] - Y[b], X[b] - X[a]];
      const d = Math.hypot(...n);
      skin[v] = [n[0] / d, n[1] / d, 0];
      continue;
    }
    const k = Math.min(1, Math.max(0, 1 - (e * 1.1) / l));
    const [x, y] = [X[v] * k, Y[v] * k];
    const gx = (thick(x + e, y) - thick(x - e, y)) / (2 * e);
    const gy = (thick(x, y + e) - thick(x, y - e)) / (2 * e);
    const d = Math.hypot(gx, gy, 1);
    skin[v] = [-gx / d, -gy / d, 1 / d];
  }

  const groups = seeds.map(() => []);
  cell.forEach((c, i) => groups[c].push(NET.tris[i]));
  const pieces = [];
  for (const tris of groups) {
    if (tris.length < 2) continue;
    const edges = new Map();
    for (const t of tris) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [t[k], t[(k + 1) % 3]];
        const back = `${b},${a}`;
        if (edges.has(back)) edges.delete(back);
        else edges.set(`${a},${b}`, [a, b]);
      }
    }
    for (const side of [1, -1]) {
      const out = {p: [], n: [], u: []};
      const core = {p: [], n: [], u: []};
      const put = (g, p, n) => {
        g.p.push(...p);
        g.n.push(...n);
        g.u.push(p[0] * 0.45 + 0.5, (p[1] + p[2] * 0.6) * 0.45 + 0.5);
      };
      const flat = (a, b, c) => {
        const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const d = Math.hypot(...n);
        if (d < 1e-9) return;
        [a, b, c].forEach((p) => put(core, p, n.map((q) => q / d)));
      };
      const top = (v) => [X[v], Y[v], Z[v] * side];
      const low = (v) => [X[v], Y[v], mid[v]];
      for (const [a, b, c] of tris) {
        const [f, g] = side > 0 ? [b, c] : [c, b];
        for (const v of [a, f, g]) put(out, top(v), [skin[v][0], skin[v][1], skin[v][2] * side]);
        flat(low(a), low(g), low(f));
      }
      for (const [a, b] of edges.values()) {
        if (NET.edge[a] && NET.edge[b]) continue;
        const [f, g] = side > 0 ? [a, b] : [b, a];
        // Halfway down, the broken wall is pushed in and out so it catches light like real rubble.
        const rough = (v) => {
          const w = wave(X[v] * 2.3, Y[v] * 2.3, s + 4) * 0.022;
          return [X[v] + w, Y[v] - w, (Z[v] * side + mid[v]) / 2];
        };
        const rows = [[top(f), top(g)], [rough(f), rough(g)], [low(f), low(g)]];
        for (let r = 0; r < 2; r++) {
          flat(rows[r][0], rows[r + 1][0], rows[r + 1][1]);
          flat(rows[r][0], rows[r + 1][1], rows[r][1]);
        }
      }
      const all = [...out.p, ...core.p];
      const mean = [0, 0, 0];
      for (let i = 0; i < all.length; i++) mean[i % 3] += all[i] / (all.length / 3);
      for (let i = 0; i < all.length; i++) all[i] -= mean[i % 3];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([...out.n, ...core.n], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([...out.u, ...core.u], 2));
      g.addGroup(0, out.p.length / 3, 0);
      g.addGroup(out.p.length / 3, core.p.length / 3, 1);
      g.computeBoundingSphere();
      pieces.push({geometry: g, home: new THREE.Vector3(...mean), size: g.boundingSphere.radius});
    }
  }
  return pieces;
}
