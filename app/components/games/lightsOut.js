import {sky, star} from './shapes.js';

const COLS = 5;
const ROWS = 5;
const X = 62;
const Y = 74;
const PITCH = 73;
const BOX = [54, 58];
const LIMIT = 13;

export function lightsOut({score, lives, over}) {
  let time = 0;
  let wait = 0.5;
  let special = 3;
  let points = 0;
  let left = 3;
  let hurt = 0;
  let cursor = null;
  const panes = Array.from({length: COLS * ROWS}, () => ({on: false, glow: 0, star: 0}));
  const lit = () => panes.filter((p) => p.on && !p.star).length;

  const tap = (i) => {
    const p = panes[i];
    if (!p?.on) return;
    p.on = false;
    if (p.star) {
      p.star = 0;
      hurt = 0.5;
      lives(--left);
      if (!left) over();
    } else score((points += 1));
  };
  const move = (dx, dy) => {
    const i = cursor ?? 12;
    if (cursor === null) return (cursor = i);
    const c = Math.max(0, Math.min(COLS - 1, (i % COLS) + dx));
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor(i / COLS) + dy));
    return (cursor = r * COLS + c);
  };
  return {
    press(name) {
      if (name === 'tap') tap(cursor);
      else move({left: -1, right: 1}[name] ?? 0, {up: -1, down: 1}[name] ?? 0);
    },
    point(x, y) {
      cursor = null;
      const c = Math.floor((x - X + (PITCH - BOX[0]) / 2) / PITCH);
      const r = Math.floor((y - Y + (PITCH - BOX[1]) / 2) / PITCH);
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) tap(r * COLS + c);
    },
    step(dt, demo) {
      time += dt;
      hurt = Math.max(0, hurt - dt);
      wait -= dt;
      special -= dt;
      const dark = panes.filter((p) => !p.on);
      const pick = () => dark[Math.floor(Math.random() * dark.length)];
      if (wait <= 0 && dark.length) {
        pick().on = true;
        wait = Math.max(0.24, 0.85 - time * 0.011) * (0.7 + Math.random() * 0.6);
      }
      if (special <= 0) {
        const p = dark.length ? panes.filter((q) => !q.on)[0] && pick() : null;
        if (p && !p.on) {
          p.on = true;
          p.star = 3.2;
        }
        special = 3 + Math.random() * 3;
      }
      for (const p of panes) {
        if (p.star) {
          p.star -= dt;
          if (p.star <= 0) {
            p.star = 0;
            p.on = false;
            // Leaving it alone is worth something too.
            if (!demo) score((points += 3));
          }
        }
        p.glow += ((p.on ? 1 : 0) - p.glow) * Math.min(1, dt * 16);
      }
      if (!demo && lit() >= LIMIT) over();
    },
    draw(g) {
      sky(g, 70, 470);
      g.fillStyle = '#1b1b1f';
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      const shake = hurt ? Math.sin(hurt * 70) * 5 : 0;
      g.save();
      g.translate(shake, 0);
      g.fillRect(40, 54, 400, 430);
      g.strokeRect(40, 54, 400, 440);
      g.fillStyle = '#fff';
      g.fillRect(86, 26, 3, 28);
      g.fillRect(360, 34, 44, 20);
      panes.forEach((p, i) => {
        const x = X + (i % COLS) * PITCH;
        const y = Y + Math.floor(i / COLS) * PITCH;
        g.fillStyle = '#0c0c0e';
        g.fillRect(x, y, ...BOX);
        if (p.glow > 0.02) {
          g.globalAlpha = p.glow;
          if (p.star) {
            g.strokeStyle = '#fff';
            g.strokeRect(x, y, ...BOX);
            g.fillStyle = '#fff';
            star(g, x + BOX[0] / 2, y + BOX[1] / 2, 21);
            g.fill();
          } else {
            g.fillStyle = '#fff';
            g.shadowColor = '#fff';
            g.shadowBlur = 16;
            g.fillRect(x, y, ...BOX);
            g.shadowBlur = 0;
            g.fillStyle = '#1b1b1f';
            g.fillRect(x + BOX[0] / 2 - 1.5, y, 3, BOX[1]);
            g.fillRect(x, y + BOX[1] / 2 - 1.5, BOX[0], 3);
          }
          g.globalAlpha = 1;
        }
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 2;
        g.strokeRect(x, y, ...BOX);
        if (i === cursor) {
          g.strokeStyle = '#fff';
          g.lineWidth = 3;
          g.setLineDash([7, 5]);
          g.strokeRect(x - 6, y - 6, BOX[0] + 12, BOX[1] + 12);
          g.setLineDash([]);
        }
      });
      g.restore();
      // How close the city is to waking up.
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.fillRect(40, 456, 400, 8);
      g.fillStyle = '#fff';
      g.fillRect(40, 456, 400 * Math.min(1, lit() / LIMIT), 8);
    },
  };
}
