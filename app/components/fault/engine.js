import * as THREE from 'three';
import {STARS, studio} from './stars.js';
import {freeGraphics, watchSpeed} from '~/lib/pace.js';
import {fracture, inside, thick} from './shape.js';

const V = THREE.Vector3;
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (t) => 1 - (1 - t) ** 3;

/** A soft round light, used for glows, dust and the weak spot. */
function glowMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.18, 'rgba(255,255,255,.62)');
  r.addColorStop(0.5, 'rgba(255,255,255,.13)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * The star that breaks. Goes round and round: form, idle, (held until it gives) burst, float, form the next one.
 * `tell` hears about everything the page has to show.
 */
export function createFault(canvas, {sound, tell, still, start = 0}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0c);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  const plain = studio(renderer, false);
  const gels = studio(renderer, true);
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 5, 4);
  const back = new THREE.DirectionalLight(0xcfdcff, 1.6);
  back.position.set(4, -1, -4);
  scene.add(key, back);
  const rig = new THREE.Group();
  scene.add(rig);
  const heart = new THREE.PointLight(0xffffff, 0, 6, 1.6);
  rig.add(heart);

  const soft = glowMap();
  const light = (size, opacity = 0) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: soft, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity}));
    s.scale.setScalar(size);
    return s;
  };
  const flash = light(1);
  const halo = light(4.5);
  halo.position.z = -1.4;
  const weak = light(0.3);
  weak.material.depthTest = false;
  rig.add(weak);
  scene.add(flash, halo);
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 128), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}));
  scene.add(wave);

  // Far dust that drifts, and near dust that comes off the break.
  const far = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({map: soft, size: 0.05, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending}));
  far.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({length: 700}, () => [rand(-9, 9), rand(-6, 6), rand(-9, 1)]).flat(), 3));
  scene.add(far);
  const GRIT = 700;
  const grit = {p: new Float32Array(GRIT * 3), v: new Float32Array(GRIT * 3), life: 0, next: 0};
  grit.p.fill(99);
  const chips = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({map: soft, size: 0.045, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  chips.geometry.setAttribute('position', new THREE.BufferAttribute(grit.p, 3));
  chips.frustumCulled = false;
  scene.add(chips);

  let at = start;
  let star = STARS[at];
  let mats = [];
  let pieces = [];
  let phase = 'form';
  let clock = 0;
  let stress = 0;
  let hits = 0;
  let fresh = true;
  let held = false;
  let clean = false;
  let shake = 0;
  let slow = 1;
  let combo = 0;
  let comboLeft = 0;
  let nextTick = 0;
  let told = -1;
  let life = 0;
  let snow = 0;
  let holding = 0;
  let dead = false;
  const hit = new V();
  const spot = new V();
  let spotLeft = 0;
  const pointer = {x: 0, y: 0, on: false};
  const aim = new V();
  const local = new V();
  const spin = {y: 0, x: 0, vy: 0};
  const caster = new THREE.Raycaster();
  const flat = new THREE.Plane(new V(0, 0, 1), 0);
  const tmp = new V();
  const q = new THREE.Quaternion();

  const clear = () => {
    for (const p of pieces) {
      rig.remove(p.mesh);
      p.mesh.geometry.dispose();
    }
    pieces = [];
  };
  const build = (x, y, count) => {
    clear();
    pieces = fracture(x, y, count).map((f) => {
      const mesh = new THREE.Mesh(f.geometry, mats);
      mesh.position.copy(f.home);
      rig.add(mesh);
      return {...f, mesh, v: new V(), w: new V(), loose: false, gone: 0, wait: Math.random(), far: 0};
    });
  };
  const dress = () => {
    mats.forEach((m) => {
      for (const v of Object.values(m)) if (v?.isTexture && v !== soft) v.dispose();
      m.dispose();
    });
    scene.environment = (star.rainbow ? gels : plain).texture;
    mats = star.make();
    heart.color.set(star.glow);
    halo.material.color.set(star.glow);
    weak.material.color.set(star.glow);
    chips.material.color.set(star.glow);
  };
  const moveSpot = () => {
    for (let i = 0; i < 60; i++) {
      const [x, y] = [rand(-0.85, 0.85), rand(-0.85, 0.85)];
      if (!inside(x, y, 0.8) || Math.hypot(x - spot.x, y - spot.y) < 0.4) continue;
      spot.set(x, y, thick(x, y) + 0.03);
      break;
    }
    spotLeft = 3.4;
  };
  const form = (index) => {
    at = index;
    star = STARS[at];
    dress();
    build(0, 0, 26);
    for (const p of pieces) {
      p.from = new V(rand(-1, 1), rand(-1, 1), rand(-0.6, 0.4)).normalize().multiplyScalar(rand(3.6, 6.5));
      p.turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-3, 3), rand(-3, 3), rand(-3, 3)));
    }
    phase = 'form';
    clock = 0;
    stress = 0;
    hits = 0;
    fresh = true;
    clean = false;
    combo = 0;
    slow = 1;
    moveSpot();
    sound.form();
    tell({type: 'star', index: at, name: star.name, hits: star.hits});
  };

  const spray = (from, n, power) => {
    for (let i = 0; i < n; i++) {
      const k = grit.next * 3;
      grit.next = (grit.next + 1) % GRIT;
      tmp.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(0.2, 1) * power);
      grit.p.set([from.x, from.y, from.z], k);
      grit.v.set([tmp.x, tmp.y, tmp.z], k);
    }
    grit.life = 1;
  };
  const throwOut = (p, power) => {
    p.loose = true;
    tmp.copy(p.home).sub(hit);
    const d = tmp.length();
    tmp.normalize().multiplyScalar(power / (0.55 + d));
    p.v.copy(p.home).normalize().multiplyScalar(power * 0.7).add(tmp).add(new V(rand(-0.4, 0.4), rand(-0.4, 0.4), rand(-0.3, 1.1)));
    p.w.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(5 / (0.4 + p.size * 3));
  };
  const give = () => {
    hits += 1;
    stress = 0;
    sound.strain(0);
    const world = rig.localToWorld(hit.clone());
    if (hits < star.hits) {
      // Not done yet: what was hit comes off, the rest holds.
      pieces.filter((p) => !p.loose).sort((a, b) => a.home.distanceTo(hit) - b.home.distanceTo(hit)).slice(0, Math.ceil(pieces.length / (star.hits + 2))).forEach((p) => throwOut(p, 1.5));
      spray(world, 160, 2.2);
      shake = 0.5;
      sound.crack(star.sound);
      navigator.vibrate?.(30);
      tell({type: 'crack', left: star.hits - hits});
      held = false;
      return;
    }
    phase = 'float';
    clock = 0;
    life = 14;
    slow = still ? 1 : 0.1;
    pieces.forEach((p) => !p.loose && throwOut(p, clean ? 3.1 : 2.5));
    spray(world, 480, 4.6);
    wave.material.opacity = still ? 0.25 : 0.9;
    wave.scale.setScalar(0.4);
    wave.material.color.set(star.glow);
    flash.material.color.set(star.glow);
    flash.material.opacity = still ? 0.35 : 0.95;
    flash.scale.setScalar(2.4);
    flash.position.copy(world);
    shake = 1;
    held = false;
    sound.burst(star.sound);
    navigator.vibrate?.([50, 40, 90]);
    tell({type: 'burst', index: at, clean, pieces: pieces.length});
  };

  const ray = () => {
    caster.setFromCamera(tmp.set(pointer.x, pointer.y, 0), camera);
    return caster;
  };
  const press = (center) => {
    if (dead) return;
    held = true;
    if (phase !== 'idle') return;
    let point = null;
    if (center) point = new V(0, 0, thick(0, 0));
    else {
      const found = ray().intersectObjects(pieces.filter((p) => !p.loose).map((p) => p.mesh), false)[0];
      if (!found) return void (held = 'drag');
      point = rig.worldToLocal(found.point.clone());
    }
    clean = clean || (weak.visible && point.distanceTo(spot) < 0.24);
    if (clean) tell({type: 'weak'});
    hit.copy(point);
    if (fresh) build(point.x, point.y, star.count);
    fresh = false;
    for (const p of pieces) p.far = p.home.distanceTo(hit);
    phase = 'charge';
    nextTick = 0.05;
  };
  const release = () => {
    held = false;
  };

  const step = (raw) => {
    slow += (1 - slow) * Math.min(1, raw * (slow < 0.5 ? 1.1 : 2.6));
    const dt = raw * slow;
    clock += dt;
    shake = Math.max(0, shake - raw * 1.7);
    caster.setFromCamera(tmp.set(pointer.x, pointer.y, 0), camera);
    caster.ray.intersectPlane(flat, aim);

    // The star leans toward the pointer and never sits quite still.
    const t = performance.now() / 1000;
    if (held !== 'drag') spin.vy *= Math.exp(-raw * 1.8);
    spin.y += spin.vy * raw;
    const lean = phase === 'charge' ? 0.35 : 1;
    const wantY = spin.y + (pointer.on ? pointer.x * 0.55 * lean : 0) + (still ? 0 : Math.sin(t * 0.45) * 0.28 * lean);
    const wantX = (pointer.on ? -pointer.y * 0.4 * lean : 0) + (still ? 0 : Math.cos(t * 0.6) * 0.1 * lean);
    if (phase !== 'float') {
      rig.rotation.y += (wantY - rig.rotation.y) * Math.min(1, raw * 4);
      rig.rotation.x += (wantX - rig.rotation.x) * Math.min(1, raw * 4);
    }

    if (phase === 'form') {
      let set = true;
      for (const p of pieces) {
        const k = ease(Math.min(1, Math.max(0, (clock - p.wait * 0.55) / 1.05)));
        if (k < 1) set = false;
        p.mesh.position.lerpVectors(p.from, p.home, k);
        p.mesh.quaternion.copy(p.turn).slerp(q.identity(), k);
      }
      if (set) {
        phase = 'idle';
        spin.y %= Math.PI * 2;
        shake = Math.max(shake, 0.16);
        tell({type: 'ready'});
      }
    }

    if (phase === 'charge') {
      stress = held === true ? stress + (raw / star.hold) * (clean ? 2.1 : 1) : stress - raw * 1.5;
      nextTick -= raw;
      if (held && nextTick <= 0) {
        sound.tick(star.sound, stress);
        nextTick = 0.2 - stress * 0.15 + Math.random() * 0.05;
        if (Math.random() < 0.7) spray(rig.localToWorld(hit.clone()), 5, 0.9 + stress);
      }
      sound.strain(Math.max(0, stress));
      if (stress >= 1) give();
      else if (stress <= 0) {
        stress = 0;
        phase = 'idle';
        sound.strain(0);
      }
    }
    if (phase === 'charge' || phase === 'idle') {
      // Cracks open from where it is being held and run outward. Letting go lets them close.
      const open = hits * 0.35;
      for (const p of pieces) {
        if (p.loose) continue;
        const k = Math.min(1, Math.max(0, stress * 2.1 - p.far * 0.85)) + open * 0.35;
        const j = stress * k * 0.006;
        p.mesh.position.copy(p.home).multiplyScalar(1 + k * 0.085).add(tmp.set(rand(-j, j), rand(-j, j), rand(-j, j) + Math.sign(p.home.z) * k * 0.03));
        p.mesh.rotation.set(p.home.y * k * 0.09, -p.home.x * k * 0.09, 0);
      }
    }

    rig.updateMatrixWorld();
    local.copy(aim);
    rig.worldToLocal(local);
    let left = 0;
    let took = 0;
    // The longer it is held, the further the pull reaches.
    const pull = phase === 'float' && clock > 0.28;
    holding = held && pull ? holding + raw : 0;
    comboLeft -= raw;
    if (comboLeft < 0) combo = 0;
    for (const p of pieces) {
      if (!p.loose || p.gone === 2) continue;
      const m = p.mesh;
      if (p.gone === 1) {
        m.scale.multiplyScalar(Math.exp(-raw * 14));
        m.position.lerp(local, Math.min(1, raw * 16));
        if (m.scale.x < 0.03) {
          m.visible = false;
          p.gone = 2;
        }
        continue;
      }
      left += 1;
      if (pull && (pointer.on || held)) {
        tmp.copy(local).sub(m.position);
        const d = tmp.length();
        const range = held ? 0.9 + holding ** 1.6 * 0.85 : 1.05;
        if (d < 0.2 + p.size * 0.35) {
          p.gone = 1;
          took += 1;
        } else if (d < range) p.v.add(tmp.multiplyScalar((dt * (held ? 8 + holding * 2 : 7)) / (0.35 + d * 0.6)));
      }
      const drag = pull ? (held ? 1.9 : 1.05) : phase === 'float' ? 0.25 : 1.5;
      p.v.multiplyScalar(Math.exp(-dt * drag));
      p.w.multiplyScalar(Math.exp(-dt * 0.5));
      m.position.addScaledVector(p.v, dt);
      q.setFromAxisAngle(tmp.copy(p.w).normalize(), p.w.length() * dt);
      m.quaternion.premultiply(q);
    }
    if (took) {
      for (let i = 0; i < took; i++) sound.pick(combo++);
      comboLeft = 0.9;
      spray(aim, 7 * took, 1.3);
      navigator.vibrate?.(6);
      tell({type: 'took', n: took, combo});
    }
    if (phase === 'float') {
      life -= held || took ? raw * 0.35 : raw;
      if (!left || life <= 0) {
        if (!left && life > 0) sound.done();
        tell({type: 'cleared', all: !left});
        phase = 'rest';
        clock = 0;
      }
    } else if (phase === 'rest') {
      for (const p of pieces) if (!p.gone) p.mesh.scale.multiplyScalar(Math.exp(-raw * 5));
      if (clock > 0.75) form(tell({type: 'next', index: at}) ?? (at + 1) % STARS.length);
    }

    // Light from inside, the weak spot, the ring and the dust.
    const inner = phase === 'charge' ? stress * 5 : phase === 'float' ? Math.max(0, 9 - clock * 7) : hits * 1.2;
    heart.intensity += (inner + hits * 1.5 - heart.intensity) * Math.min(1, raw * 10);
    halo.material.opacity = Math.min(0.5, 0.05 + heart.intensity * 0.035);
    if (star.alive) mats[0].emissiveIntensity = 2.4 + Math.sin(t * 2.1) * 0.8 + stress * 4;
    snow += raw;
    if (snow > 0.05) {
      snow = 0;
      mats[0].userData.snow?.();
    }
    spotLeft -= raw;
    if (spotLeft < 0 && phase === 'idle' && fresh) moveSpot();
    weak.visible = phase === 'idle' && fresh && Math.cos(rig.rotation.y) > 0.25;
    weak.position.copy(spot);
    const beat = 0.5 + 0.5 * Math.sin(t * 5);
    weak.material.opacity = Math.min(1, spotLeft * 3, (3.4 - spotLeft) * 3) * (0.55 + beat * 0.4);
    weak.scale.setScalar(0.24 + beat * 0.09);
    wave.scale.addScalar(raw * (still ? 3 : 8.5) * Math.max(0.35, slow));
    wave.material.opacity *= Math.exp(-raw * 2.3);
    wave.lookAt(camera.position);
    flash.material.opacity *= Math.exp(-raw * 3.4);
    flash.scale.addScalar(raw * 5);
    if (grit.life > 0) {
      grit.life -= dt * 0.42;
      const drag = Math.exp(-dt * 1.3);
      for (let i = 0; i < grit.p.length; i++) {
        grit.v[i] *= drag;
        grit.p[i] += grit.v[i] * dt;
      }
      chips.geometry.attributes.position.needsUpdate = true;
      chips.material.opacity = Math.max(0, Math.min(1, grit.life * 1.6));
    }
    if (!still) far.rotation.set(-pointer.y * 0.04, t * 0.006 + pointer.x * 0.05, 0);

    const jolt = still ? 0 : (shake ** 2 * 0.13 + (phase === 'charge' ? stress ** 2 * 0.012 : 0)) * 1;
    camera.position.set(rand(-jolt, jolt), rand(-jolt, jolt), camera.userData.z - (phase === 'charge' ? ease(Math.max(0, stress)) * 0.55 : 0));
    const pct = phase === 'charge' ? Math.round(stress * 50) / 50 : 0;
    if (pct !== told) tell({type: 'stress', value: (told = pct)});
  };

  let detail = 1;
  const resize = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 700 ? 1.6 : 1.75) * detail);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.userData.z = Math.max(5.5, 3.15 / (0.63 * camera.aspect));
    camera.position.z = camera.userData.z;
    camera.updateProjectionMatrix();
  };
  // A phone that can't keep up draws it a little softer instead of stuttering.
  const speed = watchSpeed(() => {
    if (detail <= 0.55) return;
    detail *= 0.82;
    resize();
  });
  resize();
  form(start);

  return {
    resize,
    frame(dt) {
      speed(performance.now());
      step(Math.min(0.05, dt));
      renderer.render(scene, camera);
    },
    /** Where the pointer is, from -1 to 1 both ways. */
    point(x, y) {
      if (held === 'drag') spin.vy = (x - pointer.x) * 26;
      Object.assign(pointer, {x, y, on: true});
    },
    leave: () => (pointer.on = false),
    press,
    release,
    go: (index) => phase !== 'charge' && form(index),
    destroy() {
      dead = true;
      clear();
      mats.forEach((m) => {
        for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
        m.dispose();
      });
      [plain, gels].forEach((r) => r.dispose());
      soft.dispose();
      renderer.dispose();
      freeGraphics(canvas, renderer.getContext());
    },
  };
}
