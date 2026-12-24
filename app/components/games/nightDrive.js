import {sky, star} from './shapes.js';

const SKY = 178;
const LANE = 138;
const MID = 240;
/** Where a spot on the road lands on screen. z is 1 at the bumper and grows toward the horizon. */
const at = (lane, z) => ({x: MID + (lane * LANE) / z, y: SKY + 250 / z, k: 1 / z});

function car(g, {x, y, k}, mine) {
  const w = 92 * k;
  const h = 62 * k;
  g.fillStyle = mine ? '#fff' : '#3a3a40';
  g.strokeStyle = '#fff';
  g.lineWidth = Math.max(0.8, 2 * k);
  g.beginPath();
  g.moveTo(x - w * 0.5, y);
  g.lineTo(x - w * 0.5, y - h * 0.5);
  g.lineTo(x - w * 0.36, y - h * 0.58);
  g.lineTo(x - w * 0.27, y - h);
  g.lineTo(x + w * 0.27, y - h);
  g.lineTo(x + w * 0.36, y - h * 0.58);
  g.lineTo(x + w * 0.5, y - h * 0.5);
  g.lineTo(x + w * 0.5, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#0c0c0e';
  g.beginPath();
  g.moveTo(x - w * 0.28, y - h * 0.6);
  g.lineTo(x - w * 0.21, y - h * 0.9);
  g.lineTo(x + w * 0.21, y - h * 0.9);
  g.lineTo(x + w * 0.28, y - h * 0.6);
  g.fill();
  g.fillRect(x - w * 0.44, y - 3 * k, w * 0.18, 9 * k);
  g.fillRect(x + w * 0.26, y - 3 * k, w * 0.18, 9 * k);
  if (mine) {
    star(g, x, y - h * 0.27, 9 * k);
    g.fill();
  } else {
    g.fillStyle = '#fff';
    g.shadowColor = '#fff';
    g.shadowBlur = 16 * k;
    g.fillRect(x - w * 0.43, y - h * 0.42, w * 0.2, h * 0.13);
    g.fillRect(x + w * 0.23, y - h * 0.42, w * 0.2, h * 0.13);
    g.shadowBlur = 0;
  }
}

export function nightDrive({score, lives, over}) {
  let lane = 0;
  let x = 0;
  let road = 0;
  let speed = 5;
  let wait = 0.6;
  let points = 0;
  let left = 3;
  let hurt = 0;
  let time = 0;
  let things = [];
  // The skyline stays the same all night.
  const towers = Array.from({length: 22}, (_, i) => ({x: i * 23 - 8, w: 17 + ((i * 7) % 9), h: 28 + ((i * 37) % 84), seed: i * 13}));

  const move = (by) => {
    lane = Math.max(-1, Math.min(1, lane + by));
  };
  return {
    press(name) {
      if (name === 'left') move(-1);
      if (name === 'right') move(1);
    },
    point: (px) => move(px < MID ? -1 : 1),
    step(dt, demo) {
      time += dt;
      speed = Math.min(14, 5 + time * 0.11);
      road += dt * speed;
      hurt = Math.max(0, hurt - dt);
      x += (lane - x) * Math.min(1, dt * 14);
      wait -= dt;
      if (wait <= 0) {
        // One lane always stays clear.
        const free = Math.floor(Math.random() * 3) - 1;
        const both = Math.random() < Math.min(0.6, time * 0.012);
        [-1, 0, 1].filter((l) => l !== free).forEach((l, i) => {
          if (i === 0 || both) things.push({lane: l, z: 14, kind: 'car'});
        });
        if (Math.random() < 0.6) things.push({lane: free, z: 14, kind: 'star'});
        wait = Math.max(0.62, 1.5 - time * 0.014);
      }
      for (const t of things) {
        const before = t.z;
        t.z -= dt * speed * (t.kind === 'car' ? 0.82 : 1);
        if (demo || t.done || before < 0.86 || t.z > 1.12 || Math.abs(t.lane - x) > 0.5) continue;
        if (t.kind === 'star') {
          t.done = true;
          score((points += 5));
        } else if (!hurt) {
          t.done = true;
          hurt = 1.3;
          lives(--left);
          if (!left) return over();
        }
      }
      things = things.filter((t) => {
        if (t.z > 0.72 && !(t.done && t.kind === 'star')) return true;
        if (t.kind === 'car' && !t.done && !demo) score((points += 1));
        return false;
      });
      return undefined;
    },
    draw(g) {
      sky(g, 60, 150);
      for (const t of towers) {
        g.fillStyle = '#1d1d21';
        g.fillRect(t.x - x * 6, SKY - t.h, t.w, t.h);
        g.fillStyle = 'rgba(255,255,255,.6)';
        for (let wy = 6; wy < t.h - 5; wy += 8) for (let wx = 3; wx < t.w - 4; wx += 6) if ((t.seed + wy * 3 + wx * 7) % 5 < 2) g.fillRect(t.x - x * 6 + wx, SKY - t.h + wy, 2, 3);
      }
      g.fillStyle = '#131316';
      g.fillRect(0, SKY, 480, 302);
      g.fillStyle = '#212126';
      g.beginPath();
      g.moveTo(MID - 12, SKY);
      g.lineTo(MID + 12, SKY);
      g.lineTo(MID + 270, 480);
      g.lineTo(MID - 270, 480);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      for (const side of [-1.62, 1.62]) {
        g.beginPath();
        g.moveTo(MID + side * 8, SKY);
        g.lineTo(MID + side * 167, 480);
        g.stroke();
      }
      g.fillStyle = '#fff';
      for (let i = 0; i < 16; i++) {
        const z = 0.75 + ((i * 1.1 - road) % 17.6 + 17.6) % 17.6;
        for (const l of [-0.5, 0.5]) {
          const a = at(l, z);
          const b = at(l, z + 0.42);
          g.beginPath();
          g.moveTo(a.x - 4 * a.k, a.y);
          g.lineTo(a.x + 4 * a.k, a.y);
          g.lineTo(b.x + 4 * b.k, b.y);
          g.lineTo(b.x - 4 * b.k, b.y);
          g.fill();
        }
        // Street lights slide past on both sides.
        if (i % 3) continue;
        for (const s of [-1, 1]) {
          const p = at(s * 2.1, z);
          g.fillRect(p.x - 1.5 * p.k, p.y - 210 * p.k, 3 * p.k, 210 * p.k);
          g.fillRect(p.x - (s > 0 ? 44 * p.k : 0), p.y - 210 * p.k, 44 * p.k, 4 * p.k);
        }
      }
      const mine = () => {
        if (!hurt || Math.floor(hurt * 12) % 2) car(g, at(x, 1), true);
      };
      let drawn = false;
      for (const t of [...things].sort((a, b) => b.z - a.z)) {
        if (!drawn && t.z < 1) {
          mine();
          drawn = true;
        }
        const p = at(t.lane, t.z);
        if (t.kind === 'car') car(g, p);
        else {
          g.fillStyle = '#fff';
          g.shadowColor = '#fff';
          g.shadowBlur = 14 * p.k;
          star(g, p.x, p.y - 34 * p.k, 21 * p.k, road * 0.6);
          g.fill();
          g.shadowBlur = 0;
        }
      }
      if (!drawn) mine();
    },
  };
}
