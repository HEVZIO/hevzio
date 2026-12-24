import * as THREE from 'three';

const N = 384;
const table = Float32Array.from({length: 4096}, () => Math.random());
/** Cloudy noise that repeats every `f` cells, so textures have no seams. */
function noise(x, y, f) {
  const [xi, yi] = [Math.floor(x), Math.floor(y)];
  let [u, v] = [x - xi, y - yi];
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const at = (a, b) => table[((((a % f) + f) % f) * 57 + (((b % f) + f) % f) * 131 + f * 17) & 4095];
  const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
  const low = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
  return top + (low - top) * v;
}
function clouds(u, v, f, octaves = 5) {
  let [s, k, all] = [0, 0.5, 0];
  for (let i = 0; i < octaves; i++) {
    s += noise(u * f, v * f, f) * k;
    all += k;
    f *= 2;
    k *= 0.5;
  }
  return s / all;
}
const texture = (canvas, color) => {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/** A picture made one pixel at a time: `f(u, v)` returns [red, green, blue] or one grey, from 0 to 1. */
function paint(f, color = false) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const v = f(x / N, y / N);
      const i = (y * N + x) * 4;
      for (let k = 0; k < 3; k++) img.data[i + k] = (Array.isArray(v) ? v[k] : v) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return texture(c, color);
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v) => Math.min(1, Math.max(0, v));

/** Hairline scratches and smudges. Nothing real is perfectly clean. */
function handled(lines = 260, base = 60) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${base},${base},${base})`;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [Math.random() * 512, Math.random() * 512, 30 + Math.random() * 90];
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(150,150,150,.2)');
    s.addColorStop(1, 'rgba(150,150,150,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, 512, 512);
  }
  for (let i = 0; i < lines; i++) {
    g.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.3})`;
    g.lineWidth = 0.4 + Math.random() * 0.7;
    const [x, y, a, l] = [Math.random() * 512, Math.random() * 512, Math.random() * 6.3, 20 + Math.random() * 150];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 9, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return texture(c);
}
/** Diagonal rows of thread, a little uneven, with the wear that washed black denim gets. */
const twill = (color) =>
  paint((u, v) => {
    const row = (u * 74 + v * 74) % 1;
    const thread = Math.sin(row * Math.PI) ** 0.7;
    const cross = 0.75 + 0.25 * Math.sin(v * N * 1.57) * Math.sin(u * N * 0.8);
    const h = thread * cross * (0.75 + 0.5 * noise(u * 90, v * 90, 90));
    if (!color) return clamp(h);
    const worn = clamp((clouds(u, v, 4) - 0.42) * 2.4);
    return mix([0.03, 0.03, 0.035], [0.3, 0.3, 0.33], clamp(h * (0.3 + worn)));
  }, color);

const solid = (o) => new THREE.MeshPhysicalMaterial({roughness: 0.5, metalness: 0, ...o});

/**
 * The twelve stars, in the order they appear. `hold` is how long they take to give, `hits` how many times they have to
 * be cracked, `sound` picks the noise they make and `make()` returns [skin, inside].
 */
export const STARS = [
  {
    name: 'Chrome', hold: 0.95, hits: 1, count: 30, sound: 'metal', glow: 0xffffff,
    make: () => [solid({color: 0xf4f5f7, metalness: 1, roughness: 0.32, roughnessMap: handled(), envMapIntensity: 1.25}), solid({color: 0x55585e, metalness: 0.9, roughness: 0.55, bumpMap: paint((u, v) => clouds(u, v, 12)), bumpScale: 3})],
  },
  {
    name: 'Concrete', hold: 1.15, hits: 1, count: 36, sound: 'stone', glow: 0xffb36b,
    make: () => {
      const pits = (u, v) => clamp((0.3 - noise(u * 60, v * 60, 60)) * 5) * clamp((clouds(u + 0.3, v, 6) - 0.4) * 5);
      return [
        solid({map: paint((u, v) => mix([0.4, 0.4, 0.39], [0.68, 0.67, 0.65], clouds(u, v, 5)).map((c) => c * (1 - pits(u, v) * 0.6)), true), bumpMap: paint((u, v) => clouds(u, v, 24) * 0.5 + 0.5 - pits(u, v) * 0.5), bumpScale: 5, roughness: 0.95}),
        solid({map: paint((u, v) => (noise(u * 34, v * 34, 34) > 0.66 ? [0.42, 0.36, 0.3] : [0.55, 0.54, 0.52]).map((c) => c * (0.7 + clouds(u, v, 16) * 0.5)), true), roughness: 1, bumpMap: paint((u, v) => clouds(u, v, 30)), bumpScale: 6}),
      ];
    },
  },
  {
    name: 'Obsidian', hold: 1.1, hits: 1, count: 46, sound: 'glass', glow: 0x9fb4ff,
    make: () => [solid({color: 0x050507, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.7}), solid({color: 0x0a0a0e, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.8})],
  },
  {
    name: 'Washed denim', hold: 1.3, hits: 2, count: 26, sound: 'cloth', glow: 0xe9e2d2,
    make: () => [solid({map: twill(true), bumpMap: twill(false), bumpScale: 5, roughness: 0.95, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x8d8f98)}), solid({color: 0xd9d5cb, roughness: 1, bumpMap: paint((u, v) => clouds(u, v, 40)), bumpScale: 8})],
  },
  {
    name: 'Ice', hold: 1, hits: 1, count: 52, sound: 'glass', glow: 0x9fdcff,
    make: () => {
      const frost = paint((u, v) => clamp((clouds(u, v, 6) - 0.36) * 2.1));
      return [
        solid({color: 0xcdeaff, transparent: true, opacity: 0.62, roughness: 0.4, roughnessMap: frost, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6, bumpMap: frost, bumpScale: 1.5}),
        solid({color: 0xe6f6ff, transparent: true, opacity: 0.55, roughness: 0.3, emissive: 0x16384a, envMapIntensity: 1.5, bumpMap: frost, bumpScale: 4}),
      ];
    },
  },
  {
    name: 'Rust', hold: 1.45, hits: 2, count: 34, sound: 'metal', glow: 0xff8c3a,
    make: () => {
      const eaten = (u, v) => clamp((clouds(u, v, 5) - 0.4) * 5);
      return [
        solid({map: paint((u, v) => mix([0.42, 0.41, 0.4], mix([0.2, 0.07, 0.03], [0.62, 0.27, 0.08], clouds(u, v, 22)), eaten(u, v)), true), metalnessMap: paint((u, v) => 1 - eaten(u, v)), metalness: 1, roughnessMap: paint((u, v) => 0.35 + eaten(u, v) * 0.6), roughness: 1, bumpMap: paint((u, v) => clouds(u, v, 26) * eaten(u, v)), bumpScale: 7}),
        solid({color: 0x5a2a14, roughness: 0.95, metalness: 0.3, bumpMap: paint((u, v) => clouds(u, v, 30)), bumpScale: 6}),
      ];
    },
  },
  {
    name: 'Porcelain', hold: 1.05, hits: 1, count: 48, sound: 'glass', glow: 0xffd68a,
    make: () => [solid({color: 0xf7f5f0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.85, bumpMap: paint((u, v) => clouds(u, v, 3)), bumpScale: 0.6}), solid({color: 0xe0a63a, metalness: 1, roughness: 0.28, bumpMap: paint((u, v) => clouds(u, v, 18)), bumpScale: 4, envMapIntensity: 1.3})],
  },
  {
    name: 'Magma', hold: 1.7, hits: 3, count: 40, sound: 'stone', glow: 0xff5a14, alive: true,
    make: () => {
      const vein = (u, v) => clamp(1 - Math.abs(clouds(u, v, 5, 4) - 0.5) * 22) ** 1.5;
      return [
        solid({color: 0x1b1614, roughness: 0.9, bumpMap: paint((u, v) => clouds(u, v, 14) * (1 - vein(u, v))), bumpScale: 9, emissive: 0xff4a0c, emissiveMap: paint((u, v) => vein(u, v)), emissiveIntensity: 3}),
        solid({color: 0x2a0d04, roughness: 0.8, emissive: 0xff5a12, emissiveMap: paint((u, v) => 0.25 + clouds(u, v, 9) * 0.75), emissiveIntensity: 2.4}),
      ];
    },
  },
  {
    name: 'Oil', hold: 1.25, hits: 1, count: 44, sound: 'glass', glow: 0xb48cff, rainbow: true,
    make: () => {
      const film = paint((u, v) => clouds(u, v, 3, 4));
      return [solid({color: 0x0b0b10, metalness: 0.75, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [160, 820], iridescenceThicknessMap: film, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7}), solid({color: 0x14121c, metalness: 0.8, roughness: 0.25, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 700], iridescenceThicknessMap: film, envMapIntensity: 1.5})];
    },
  },
  {
    name: 'Dead channel', hold: 1.4, hits: 2, count: 42, sound: 'static', glow: 0xdfe8ff,
    make: () => {
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      const g = c.getContext('2d');
      const img = g.createImageData(160, 160);
      const t = texture(c, true);
      t.magFilter = THREE.NearestFilter;
      t.snow = () => {
        const bar = Math.random() * 160;
        for (let i = 0; i < img.data.length; i += 4) {
          const row = Math.floor(i / 640);
          const v = Math.random() * 215 * (row % 2 ? 0.75 : 1) + (Math.abs(row - bar) < 7 ? 60 : 0);
          img.data[i] = img.data[i + 1] = v;
          img.data[i + 2] = v * 1.12;
          img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        t.needsUpdate = true;
      };
      t.snow();
      const skin = solid({color: 0x08090c, roughness: 0.16, clearcoat: 1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.85});
      skin.userData.snow = t.snow;
      return [skin, solid({color: 0x101216, roughness: 0.35, metalness: 0.6, emissive: 0x4a5a7a, emissiveMap: t, emissiveIntensity: 0.7})];
    },
  },
  {
    name: 'Gold', hold: 1.6, hits: 2, count: 40, sound: 'metal', glow: 0xffc864,
    make: () => [solid({color: 0xffc35a, metalness: 1, roughness: 0.3, roughnessMap: handled(340, 74), envMapIntensity: 1.35}), solid({color: 0xb0701c, metalness: 1, roughness: 0.45, bumpMap: paint((u, v) => clouds(u, v, 14)), bumpScale: 5})],
  },
  {
    name: 'Starfault', hold: 2.1, hits: 3, count: 58, sound: 'metal', glow: 0xffffff, rainbow: true,
    make: () => [solid({color: 0xffffff, metalness: 1, roughness: 0.05, iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessRange: [260, 620], iridescenceThicknessMap: paint((u, v) => clouds(u, v, 2, 3)), clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6}), solid({color: 0xffffff, metalness: 1, roughness: 0.16, iridescence: 1, iridescenceIOR: 2, iridescenceThicknessRange: [150, 900], iridescenceThicknessMap: paint((u, v) => clouds(u, v, 7)), envMapIntensity: 1.5})],
  },
];

/** A photo studio in the dark: a few softboxes for the metal to reflect. `rainbow` swaps some for colored gels. */
export function studio(renderer, rainbow) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(rainbow ? 0x1b1238 : 0x24262c);
  const box = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide}));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  box(7, 2.2, 0, 7, 2.5, 0xffffff, 9);
  box(1.1, 8, -7, 1, 2, rainbow ? 0x32d6ff : 0xffffff, rainbow ? 9 : 7);
  box(0.5, 7, -5.4, 0, 5, 0xffffff, 5);
  box(1.6, 6, 7, -0.5, 1, rainbow ? 0xff3ac0 : 0xe9eeff, rainbow ? 8 : 5);
  box(5, 0.5, 2, -6, 4, rainbow ? 0xffb020 : 0xffffff, rainbow ? 8 : 3);
  box(4.5, 3.4, 3.4, 3.2, 7, rainbow ? 0x2fe0c8 : 0xffffff, rainbow ? 3.4 : 2.6);
  box(6, 2, -3, -3.4, 7, rainbow ? 0xff7a1e : 0xdfe6ff, rainbow ? 3.6 : 0.55);
  box(2.4, 5, -5.5, 2.5, 6, rainbow ? 0x5a3cff : 0xffffff, rainbow ? 4 : 1.3);
  if (rainbow) box(3, 1.4, 4.5, -2.6, 6, 0xffe23a, 3);
  box(9, 1, 0, 1.5, -8, rainbow ? 0x7a4dff : 0xffffff, rainbow ? 8 : 4);
  const maker = new THREE.PMREMGenerator(renderer);
  const made = maker.fromScene(room, 0.012);
  maker.dispose();
  room.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return made;
}
