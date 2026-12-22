import {useEffect, useRef, useState} from 'react';
import {PAINT, css, drawCar, mix, seeded, skyAt} from './cityArt.js';
import {useStage} from './useStage.js';

// The scene, in seconds: a calm city, a light in the sky, the hit, then the words over what is left.
const SEEN = 2.6;
const HIT = 5.2;
const WORDS = 9;
const GRAVITY = 760;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** A soft round blob, drawn once and stamped many times. */
function puff(rgb) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fill.addColorStop(0, `rgba(${rgb},1)`);
  fill.addColorStop(0.4, `rgba(${rgb},.5)`);
  fill.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fill;
  g.fillRect(0, 0, 128, 128);
  return c;
}

/** Everything is worked out from the time alone, so the scene can be resized or replayed at any moment. */
function makeScene(ctx, size, clock, onWords) {
  const smoke = puff('30,24,34');
  const dust = puff('104,78,80');
  const fire = puff('255,128,48');
  const hot = puff('255,226,170');
  const lav = puff('201,184,255');
  let city = null;

  const build = () => {
    const {w, h} = size;
    const rand = seeded(77);
    const between = (a, b) => a + rand() * (b - a);
    const road = Math.max(80, Math.min(120, h * 0.13));
    const ground = h - road;
    const ix = w * 0.5;
    const iy = ground + road * 0.34;
    const rock = clamp(w * 0.05, 30, 62);
    const tall = Math.min(h, 900);
    const wave = Math.max(w * 0.62, 420);
    const hitAt = (x) => HIT + 0.04 + Math.abs(x - ix) / wave;
    const debris = [];
    const fires = [];

    const stars = Array.from({length: Math.round(w / 6)}, () => ({x: rand() * w, y: rand() * h * 0.66, r: 0.4 + rand() * 1.3, p: rand() * 6.3}));

    const layers = [0, 1].map((depth) => {
      const list = [];
      let x = -20;
      while (x < w + 20) {
        const bw = (depth ? 58 : 42) + rand() * (depth ? 66 : 44);
        const bh = tall * (depth ? between(0.17, 0.42) : between(0.34, 0.6));
        const away = clamp(Math.abs(x + bw / 2 - ix) / (w * 0.5));
        const left = clamp(0.1 + away * 0.42 + between(-0.08, 0.12), 0.08, 0.68) * bh;
        const steps = Math.max(4, Math.round(bw / 11));
        // The side facing the crater is broken lower than the far side.
        const facing = x + bw / 2 < ix ? -1 : 1;
        const top = Array.from({length: steps + 1}, (_, i) => {
          const across = (i / steps - 0.5) * facing;
          return clamp(left * (1 + across * 0.55) + between(-0.2, 0.2) * Math.min(left, 90), 8, bh * 0.86);
        });
        const b = {
          x, w: bw, h: bh, top, depth, windows: [], mast: rand() < 0.22,
          at: hitAt(x + bw / 2) + (depth ? 0 : 0.18),
          lean: depth ? (x + bw / 2 < ix ? -1 : 1) * between(0, 0.075) : 0,
          rods: Array.from({length: 2 + Math.floor(rand() * 3)}, () => ({i: Math.floor(rand() * steps), l: between(8, 22), a: between(-0.5, 0.5)})),
        };
        if (depth) {
          for (let wy = 14; wy < bh - 14; wy += 17) {
            for (let wx = 10; wx < bw - 13; wx += 14) {
              if (rand() < 0.36) continue;
              b.windows.push({x: wx, y: bh - wy, warm: rand(), lit: rand() < 0.74, burns: rand() < 0.1, p: rand() * 6.3});
            }
          }
          const bits = Math.round(clamp((bw * bh) / 1500, 6, 16));
          const push = 1.25 - away * 0.6;
          for (let i = 0; i < bits; i++) {
            debris.push({
              at: b.at + between(0, 0.3), x: x + rand() * bw, y: ground - between(0.25, 1) * bh,
              vx: (x + bw / 2 < ix ? -1 : 1) * between(30, 330) * push + between(-60, 60), vy: -between(40, 470) * push,
              s: between(4, 17), k: between(0.5, 1.6), r: rand() * 6, vr: between(-7, 7), floor: ground + between(0, road * 0.8), glow: rand() < 0.18,
            });
          }
        }
        list.push(b);
        x += bw + (depth ? 5 : 0);
      }
      return list;
    });

    // Rock and road thrown out of the crater.
    for (let i = 0; i < 70; i++) {
      const a = between(-Math.PI * 0.94, -Math.PI * 0.06);
      const v = between(200, 860);
      debris.push({at: HIT, x: ix, y: iy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: between(3, 14), k: between(0.6, 1.5), r: rand() * 6, vr: between(-9, 9), floor: ground + between(0, road * 0.9), glow: rand() < 0.55});
    }

    // Our window: the one light that is still on afterwards.
    const spot = w < 700 ? 0.82 : 0.76;
    const home = layers[1].filter((b) => b.windows.length > 6).reduce((best, b) => (!best || Math.abs(b.x + b.w / 2 - w * spot) < Math.abs(best.x + best.w / 2 - w * spot) ? b : best), null);
    let ours = null;
    if (home) {
      home.top = home.top.map((v) => Math.max(v, Math.min(home.h * 0.82, 92 + (v % 23))));
      home.lean = 0;
      ours = home.windows.reduce((best, win) => {
        const far = (q) => Math.abs(q.y - 52) + Math.abs(q.x - home.w / 2) * 0.5;
        return !best || far(win) < far(best) ? win : best;
      }, null);
      ours.home = home;
    }

    for (const b of layers[1]) {
      if (b === home || rand() > (w < 700 ? 0.55 : 0.42)) continue;
      const i = Math.floor(b.top.length / 2);
      fires.push({x: b.x + b.w * 0.5, y: ground - Math.min(...b.top.slice(i - 1, i + 2)) + 5, s: between(13, 25), p: rand() * 9, at: b.at + between(0.4, 1.4)});
    }

    const rubble = [];
    for (let x = -10; x < w + 10; x += between(7, 17)) {
      const close = 1 - clamp(Math.abs(x - ix) / (w * 0.5));
      const s = between(6, 15 + close * 13);
      rubble.push({at: hitAt(x) + 0.55, x, y: ground + between(-3, 7), pts: Array.from({length: 6}, (_, i) => {
        const a = Math.PI + (i / 5) * Math.PI;
        return [Math.cos(a) * s * between(0.8, 1.4), Math.sin(a) * s * between(0.45, 1.05)];
      }), tone: rand()});
    }

    const lane = clamp(Math.round(w / 210), 3, 7);
    const span = w + 260;
    const cars = Array.from({length: lane * 2}, (_, n) => {
      const near = n % 2;
      const van = rand() < 0.2;
      const scale = near ? 1.22 : 0.95;
      const len = (van ? 58 : 48 + rand() * 8) * scale;
      const x0 = ((Math.floor(n / 2) + rand() * 0.45) / lane) * span;
      const v = near ? 92 : 78;
      // They brake when the light comes down.
      const stopped = 3.9 + 0.5;
      let x = ((x0 + v * stopped) % span) - 130;
      if (near) x = w - x - len;
      const dir = x + len / 2 < ix ? -1 : 1;
      const flips = [Math.PI + between(-0.12, 0.12), between(-0.2, 0.2), Math.PI + between(-0.12, 0.12), dir * 0.32];
      let to = clamp(x + dir * between(40, 210), 14, w - len - 14);
      if (Math.abs(to + len / 2 - ix) < rock * 3.2) to = ix + dir * rock * 3.4 - len / 2;
      return {near, van, len, tall: (van ? 19 : 17) * scale, paint: PAINT[Math.floor(rand() * PAINT.length)], x0, v, x, to, at: hitAt(x + len / 2), air: between(0.95, 1.5), up: between(70, 230), turn: flips[Math.floor(rand() * 4)] + dir * 2 * Math.PI, burns: rand() < 0.4, p: rand() * 9};
    });

    const lamps = [];
    const lampGap = Math.max(170, w / 6);
    for (let x = lampGap / 2; x < w; x += lampGap) {
      const away = clamp(Math.abs(x - ix) / (w * 0.5));
      lamps.push({x, at: hitAt(x), tilt: (x < ix ? -1 : 1) * clamp(1.45 - away * 1.05 + between(-0.2, 0.2), 0.16, 1.5), flickers: away > 0.7});
    }

    const crater = rock * 2.5;
    const rim = Array.from({length: 27}, (_, i) => {
      const a = Math.PI + (i / 26) * Math.PI;
      const side = Math.abs(Math.cos(a));
      return [Math.cos(a) * crater * between(0.96, 1.2), -(0.12 + side * 0.34) * rock * between(0.65, 1.35)];
    });
    const cracks = Array.from({length: 13}, (_, i) => {
      const a = (i / 13) * Math.PI * 2 + between(-0.15, 0.15);
      const l = crater * between(1.5, 3.4);
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const f = 0.75 / 3 + (k / 6) * (1 - 0.25);
        pts.push([Math.cos(a) * l * f + between(-9, 9), Math.sin(a) * l * f * 0.24 + between(-2.5, 2.5)]);
      }
      return pts;
    });
    const stone = Array.from({length: 13}, (_, i) => {
      const a = (i / 13) * Math.PI * 2;
      const r = between(0.8, 1.12);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    // Hot cracks run from the edge of the rock toward its middle.
    const veins = Array.from({length: 7}, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + between(-0.2, 0.2);
      const deep = between(0.15, 0.55);
      return [0.92, 0.92 - deep * 0.45, 0.92 - deep].map((r) => {
        const b = a + between(-0.16, 0.16);
        return [Math.cos(b) * r, Math.sin(b) * r];
      });
    });
    const pits = Array.from({length: 6}, () => [between(-0.6, 0.6), between(-0.6, 0.6), between(0.07, 0.19)]);
    const embers = Array.from({length: Math.round(clamp(w / 13, 30, 90))}, () => ({x: rand() * w, p: rand(), v: between(0.05, 0.13), d: between(-40, 40), s: between(0.8, 2.3)}));
    const billow = Array.from({length: w < 700 ? 30 : 46}, () => ({a: between(-1, 1), v: between(0.35, 1.15), s: between(80, 210) * clamp(w / 1000, 0.5, 1), l: between(0.1, 1), t: between(0.12, 0.45)}));

    city = {w, h, road, ground, ix, iy, rock, wave, stars, layers, debris, fires, ours, rubble, cars, span, lamps, crater, rim, cracks, stone, veins, pits, embers, billow};
  };

  const stamp = (img, x, y, r, alpha) => {
    if (alpha <= 0.004) return;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  };

  const shape = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };

  const drawFlame = (x, y, s, t, p, on) => {
    if (on <= 0) return;
    stamp(fire, x, y - s * 0.4, s * (3.3 + 0.3 * Math.sin(t * 7 + p)), 0.4 * on);
    for (let i = 0; i < 6; i++) {
      const f = (t * 0.95 + i / 6 + p) % 1;
      const wob = Math.sin(t * 5 + i * 2 + p) * s * 0.28 * f;
      stamp(f < 0.35 ? hot : fire, x + wob, y - f * s * 2.5, s * (0.86 - f * 0.58), (1 - f) * 0.8 * on);
    }
  };

  const drawSmoke = (x, y, reach, wide, t, p, on) => {
    for (let i = 0; i < 9; i++) {
      const f = (t * 0.055 + i / 9 + p) % 1;
      stamp(smoke, x + Math.sin(f * 4 + p * 9) * wide * 0.35 + f * reach * 0.2, y - f * reach, wide * (0.35 + f * 1.15), Math.sin(f * Math.PI) ** 0.7 * 0.62 * on);
    }
  };

  const drawRock = (x, y, r, turn, heat) => {
    const {stone, veins, pits} = city;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(r, r);
    const body = ctx.createRadialGradient(-0.2, 0.3, 0.1, 0, 0, 1.1);
    body.addColorStop(0, css(mix([72, 46, 46], [255, 214, 140], heat)));
    body.addColorStop(1, css(mix([24, 14, 19], [232, 92, 36], heat)));
    ctx.fillStyle = body;
    shape(stone);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(20,8,12,${0.42 - heat * 0.2})`;
    for (const [px, py, pr] of pits) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, 6.3);
      ctx.fill();
    }
    ctx.strokeStyle = heat > 0.5 ? '#fff1c8' : '#ff8a3c';
    ctx.lineWidth = 0.045;
    ctx.lineJoin = 'round';
    for (const v of veins) {
      shape(v);
      ctx.stroke();
    }
    ctx.restore();
  };

  return {
    resize: build,
    frame(now) {
      if (!city) return;
      // Pressing play counts as asking for motion, even on a phone set to reduce it.
      if (clock.asked) size.still = false;
      if (clock.start) {
        clock.start = false;
        clock.t = 0;
        clock.last = now;
      }
      clock.t += clamp((now - (clock.last ?? now)) / 1000, 0, 0.1);
      clock.last = now;
      const t = size.still ? 40 : clock.t;
      if (t >= WORDS) onWords();

      const {w, h, road, ground, ix, iy, rock, wave} = city;
      const since = t - HIT;
      const after = smooth(0.1, 3.4, since);
      const fall = clamp((t - SEEN) / (HIT - SEEN)) ** 2.3;
      const seen = smooth(SEEN, SEEN + 0.5, t);
      const falling = since < 0 && t > SEEN;
      const mx0 = w * 0.94;
      const my0 = -h * 0.06;
      const rx = mx0 + (ix - mx0) * fall;
      const ry = my0 + (iy - my0) * fall;

      const shake = size.still ? 0 : since < 0 ? smooth(HIT - 1.1, HIT, t) * 2.5 : 17 * Math.exp(-since * 1.9);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0a0916';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(Math.sin(t * 71) * shake, Math.cos(t * 59) * shake * 0.7);

      // Sky
      const [top0, low0] = skyAt(165);
      const top = mix(top0, [15, 9, 20], after);
      const low = mix(low0, [116, 44, 38], after);
      const sky = ctx.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, css(top));
      sky.addColorStop(1, css(low));
      ctx.fillStyle = sky;
      ctx.fillRect(-30, -30, w + 60, h + 60);
      ctx.fillStyle = '#fff';
      for (const s of city.stars) {
        ctx.globalAlpha = (1 - after * 0.72) * (size.still ? 0.7 : 0.45 + 0.4 * Math.sin(t * 1.4 + s.p));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.3);
        ctx.fill();
      }
      const moon = [w * 0.12, h * 0.115, clamp(w / 38, 17, 30)];
      stamp(lav, moon[0], moon[1], moon[2] * 5, 0.42 * (1 - after * 0.5));
      ctx.globalAlpha = 1;
      ctx.fillStyle = css(mix([244, 239, 255], [226, 168, 150], after));
      ctx.beginPath();
      ctx.arc(moon[0], moon[1], moon[2], 0, 6.3);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,96,140,.35)';
      for (const [cx, cy, cr] of [[-0.3, -0.2, 0.24], [0.32, 0.2, 0.17], [0, 0.48, 0.12]]) {
        ctx.beginPath();
        ctx.arc(moon[0] + cx * moon[2], moon[1] + cy * moon[2], cr * moon[2], 0, 6.3);
        ctx.fill();
      }

      // Light thrown by the meteor, then by the crater
      ctx.globalCompositeOperation = 'lighter';
      if (falling) stamp(fire, rx, ry, w * (0.12 + fall * 0.62) + 120, seen * (0.35 + fall * 0.55));
      if (since >= 0) {
        stamp(fire, ix, ground, Math.max(w * 0.42, 260) * (1 + 1.6 * Math.exp(-since * 2.2)), 0.55 + 0.45 * Math.exp(-since * 1.6) + (size.still ? 0 : 0.05 * Math.sin(t * 3)));
      }
      ctx.globalCompositeOperation = 'source-over';

      // Smoke behind the city
      if (since > 0) {
        const on = smooth(0.4, 3, since);
        drawSmoke(ix, ground, h * 0.95, Math.max(120, w * 0.13), t, 0.1, on);
        drawSmoke(w * 0.16, ground - 40, h * 0.7, 90, t, 0.45, on * 0.85);
        drawSmoke(w * 0.88, ground - 30, h * 0.75, 100, t, 0.72, on * 0.85);
      }

      // Buildings
      city.layers.forEach((list, depth) => {
        const tone = css(mix(mix(low0, [7, 6, 14], depth ? 0.93 : 0.66), depth ? [13, 8, 13] : [44, 20, 26], after));
        for (const b of list) {
          const k = clamp((t - b.at) / (depth ? 0.95 : 1.2)) ** 1.7;
          ctx.save();
          ctx.translate(b.x, ground);
          ctx.translate(b.w / 2, 0);
          ctx.rotate(b.lean * k);
          ctx.translate(-b.w / 2, 0);
          ctx.globalAlpha = 1;
          ctx.fillStyle = tone;
          const step = b.w / (b.top.length - 1);
          const at = (i) => b.h + (b.top[i] - b.h) * k;
          ctx.beginPath();
          ctx.moveTo(0, 14);
          b.top.forEach((_, i) => ctx.lineTo(i * step, -at(i)));
          ctx.lineTo(b.w + 1, 14);
          ctx.fill();
          if (b.mast && k < 0.05) ctx.fillRect(b.w / 2, -b.h - 20, 2, 20);
          if (k > 0) {
            ctx.strokeStyle = tone;
            ctx.lineWidth = 1.6;
            for (const rod of b.rods) {
              const y = -at(rod.i);
              ctx.beginPath();
              ctx.moveTo(rod.i * step, y + 3);
              ctx.lineTo(rod.i * step + rod.a * rod.l * k, y - rod.l * k);
              ctx.stroke();
            }
            if (depth) {
              // Fire light along the broken edge
              ctx.globalAlpha = 0.5 * k;
              ctx.strokeStyle = '#ff9a5a';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              b.top.forEach((_, i) => (i ? ctx.lineTo(i * step, -at(i)) : ctx.moveTo(0, -at(0))));
              ctx.stroke();
            }
          }
          for (const win of b.windows) {
            const roof = Math.min(at(Math.floor(win.x / step)), at(Math.min(b.top.length - 1, Math.ceil((win.x + 6) / step))));
            if (win.y > roof - 5 || win === city.ours) continue;
            if (t < b.at) {
              if (!win.lit) continue;
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = win.warm < 0.75 ? '#ffd49a' : '#cfe0ff';
            } else if (win.burns) {
              ctx.globalAlpha = 0.65 + 0.3 * Math.sin(t * 6 + win.p);
              ctx.fillStyle = '#ff7a35';
            } else {
              ctx.globalAlpha = 0.75;
              ctx.fillStyle = '#2c161a';
            }
            ctx.fillRect(win.x, -win.y, 6, 8);
          }
          ctx.restore();
        }
      });
      ctx.globalAlpha = 1;
      if (city.ours) {
        const x = city.ours.home.x + city.ours.x;
        const y = ground - city.ours.y;
        // It goes out in the blast, stutters, and comes back.
        const s = t - city.ours.home.at;
        const on = s < 0 ? 1 : s < 1.7 ? 0 : s < 2.5 ? (Math.sin(s * 34) > 0.2 ? 0.8 : 0.1) : 1;
        stamp(lav, x + 3, y + 4, 52 * (size.still ? 1 : 0.9 + 0.1 * Math.sin(t * 2.2)), 0.85 * on);
        ctx.globalAlpha = on;
        ctx.fillStyle = '#f6f1ff';
        ctx.fillRect(x - 1, y - 1, 9, 11);
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const f of city.fires) drawFlame(f.x, f.y, f.s, t, f.p, smooth(f.at, f.at + 1.2, t));
      ctx.globalCompositeOperation = 'source-over';

      // Street
      ctx.globalAlpha = 1;
      ctx.fillStyle = css(mix(mix(low0, [10, 9, 17], 0.88), [21, 13, 17], after));
      ctx.fillRect(-30, ground, w + 60, road + 40);
      ctx.fillStyle = `rgba(201,184,255,${0.16 * (1 - after)})`;
      ctx.fillRect(-30, ground, w + 60, 2);
      ctx.fillStyle = 'rgba(239,234,255,.2)';
      for (let x = 12; x < w; x += 46) {
        if (since > 0 && Math.abs(x + 11 - ix) < city.crater * 1.5) continue;
        ctx.fillRect(x, ground + road * 0.5, 22, 2);
      }

      // Broken road and crater
      if (since >= 0) {
        const grow = smooth(0, 0.35, since);
        const heat = 0.62 + 0.38 * Math.exp(-since * 0.5) + (size.still ? 0 : 0.08 * Math.sin(t * 2.3));
        ctx.save();
        ctx.beginPath();
        ctx.rect(-30, ground + 3, w + 60, road + 40);
        ctx.clip();
        ctx.translate(ix, iy);
        ctx.scale(grow, grow);
        for (const [width, color, a] of [[7, '#050308', 0.95], [2.2, '#ff8238', heat]]) {
          ctx.globalAlpha = clamp(a);
          ctx.strokeStyle = color;
          for (const c of city.cracks) {
            c.forEach(([x, y], i) => {
              if (!i) return;
              ctx.lineWidth = width * (1 - (i - 1) / 7);
              ctx.beginPath();
              ctx.moveTo(c[i - 1][0], c[i - 1][1]);
              ctx.lineTo(x, y);
              ctx.stroke();
            });
          }
        }
        ctx.globalAlpha = 1;
        const bowl = ctx.createRadialGradient(0, 0, rock * 0.3, 0, 0, city.crater);
        bowl.addColorStop(0, '#ff8a3a');
        bowl.addColorStop(0.42, '#7a2a1a');
        bowl.addColorStop(1, '#0b0609');
        ctx.save();
        ctx.scale(1, 0.32);
        ctx.fillStyle = bowl;
        ctx.beginPath();
        ctx.arc(0, 0, city.crater * 1.04, 0, 6.3);
        ctx.fill();
        ctx.restore();
        ctx.restore();
        ctx.globalAlpha = 1;
        drawRock(ix, iy - rock * 0.42, rock, 0.5, clamp(0.12 + 0.88 * Math.exp(-since * 0.75)));
        // The front lip of the crater hides the bottom of the rock.
        ctx.save();
        ctx.translate(ix, iy);
        ctx.scale(grow, grow);
        ctx.fillStyle = '#120a0f';
        ctx.beginPath();
        ctx.moveTo(-city.crater * 1.25, rock * 0.42);
        city.rim.forEach(([x, y]) => ctx.lineTo(x, y + rock * 0.42));
        ctx.lineTo(city.crater * 1.25, rock * 0.42);
        ctx.quadraticCurveTo(0, rock * 1.3, -city.crater * 1.25, rock * 0.42);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,138,60,.65)';
        ctx.lineWidth = 1.5;
        shape(city.rim.map(([x, y]) => [x, y + rock * 0.42]));
        ctx.stroke();
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter';
        stamp(fire, ix, iy - rock * 0.5, rock * 3.4, 0.5 * heat);
        ctx.globalCompositeOperation = 'source-over';
      }

      // Rubble at the foot of the buildings
      for (const r of city.rubble) {
        const k = smooth(r.at, r.at + 0.7, t);
        if (!k || Math.abs(r.x - ix) < city.crater * 0.9) continue;
        ctx.globalAlpha = 1;
        ctx.fillStyle = r.tone < 0.5 ? '#170d12' : r.tone < 0.85 ? '#24151a' : '#38201f';
        shape(r.pts.map(([x, y]) => [r.x + x, r.y + y * k]));
        ctx.fill();
      }

      // Lamps
      for (const l of city.lamps) {
        const down = smooth(l.at, l.at + 0.55, t);
        ctx.save();
        ctx.translate(l.x, ground + 2);
        ctx.rotate(l.tilt * down);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#14111f';
        ctx.fillRect(0, -50, 2.5, 50);
        ctx.fillRect(0, -50, 15, 2.5);
        const on = t < l.at ? 1 : l.flickers && Math.sin(t * 13) + Math.sin(t * 5.3) > 0.7 ? 0.7 : 0;
        stamp(fire, 14, -47, 46, 0.5 * on);
        ctx.restore();
      }

      // Cars
      for (const pass of [0, 1]) {
        for (const car of city.cars) {
          if (car.near !== pass) continue;
          const y = pass ? h - road * 0.13 : ground + road * 0.4;
          const s = (t - car.at) / car.air;
          ctx.save();
          ctx.globalAlpha = 1;
          if (s < 0) {
            const drive = Math.min(t, 3.9) + 0.5 * (1 - (1 - clamp((t - 3.9) / 1)) ** 2);
            const x = ((car.x0 + car.v * drive) % city.span) - 130;
            if (pass) {
              ctx.translate(w - x, y);
              ctx.scale(-1, 1);
            } else ctx.translate(x, y);
            drawCar(ctx, car, 0.9);
          } else {
            const f = clamp(s);
            const bounce = s > 1 && s < 1.35 ? Math.sin(((s - 1) / 0.35) * Math.PI) * 7 : 0;
            ctx.translate(car.x + (car.to - car.x) * f + car.len / 2, y - 4 * f * (1 - f) * car.up - bounce - car.tall * 0.5);
            ctx.rotate(car.turn * f);
            if (pass) ctx.scale(-1, 1);
            ctx.translate(-car.len / 2, car.tall * 0.5);
            drawCar(ctx, car, 0, true);
          }
          ctx.restore();
          if (car.burns && s > 1) {
            ctx.globalCompositeOperation = 'lighter';
            drawFlame(car.to + car.len / 2, y - car.tall * 0.8, 13, t, car.p, smooth(1, 2, s));
            ctx.globalCompositeOperation = 'source-over';
          }
        }
      }

      // Flying pieces, which stay where they land
      for (const d of city.debris) {
        const s = t - d.at;
        if (s < 0) continue;
        const land = (-d.vy + Math.sqrt(d.vy * d.vy + 2 * GRAVITY * Math.max(1, d.floor - d.y))) / GRAVITY;
        const f = Math.min(s, land);
        const x = d.x + d.vx * f * 0.8;
        if (s >= land && Math.abs(x - ix) < city.crater * 1.25) continue;
        if (x < -40 || x > w + 40) continue;
        ctx.save();
        ctx.translate(x, d.y + d.vy * f + 0.5 * GRAVITY * f * f);
        ctx.rotate(d.r + d.vr * f);
        ctx.globalAlpha = 1;
        const cool = Math.exp(-s * 0.55);
        ctx.fillStyle = d.glow ? css(mix([44, 22, 22], [255, 150, 70], cool)) : '#1d1117';
        ctx.fillRect(-d.s / 2, (-d.s * d.k) / 2 * 0.6, d.s, d.s * d.k * 0.6);
        ctx.restore();
      }

      // The meteor on its way down
      if (falling) {
        const dx = mx0 - ix;
        const dy = my0 - iy;
        const len = Math.hypot(dx, dy);
        const r = rock * (0.2 + 0.8 * fall);
        ctx.globalCompositeOperation = 'lighter';
        const tail = Math.min(len * 0.75, 90 + len * fall * 1.1);
        for (let i = 0; i < 34; i++) {
          const f = i / 34;
          const wob = Math.sin(t * 19 + i * 1.9) * r * 0.32 * f;
          stamp(f < 0.24 ? hot : fire, rx + (dx / len) * tail * f - (dy / len) * wob, ry + (dy / len) * tail * f + (dx / len) * wob, r * (1.9 - f * 1.35), seen * (1 - f) ** 1.4 * 0.62);
        }
        stamp(hot, rx, ry, r * 3, 0.75 * seen);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = seen;
        drawRock(rx, ry, r, -t * 2.4, 0.85);
      }

      // Blast: ring, dust, glow
      if (since >= 0) {
        const ring = since * wave;
        if (since < 1.7) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.6 * (1 - since / 1.7) ** 1.5;
          ctx.strokeStyle = '#ffd9b0';
          ctx.lineWidth = 3 + 16 * (1 - since / 1.7);
          ctx.beginPath();
          ctx.ellipse(ix, iy, ring + 10, (ring + 10) * 0.5, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          const ball = Math.min(1, since * 3.4);
          stamp(hot, ix, iy - rock, Math.max(w * 0.2, 170) * (0.4 + ball), (1 - smooth(0.1, 1.1, since)) * 0.95);
          stamp(fire, ix, iy - rock * 2 - since * 120, Math.max(w * 0.27, 210) * (0.4 + ball), 1 - smooth(0.3, 1.6, since));
          ctx.globalCompositeOperation = 'source-over';
        }
        if (since < 6) {
          for (const p of city.billow) {
            const s = since - p.t;
            if (s < 0) continue;
            const out = 1 - Math.exp(-s * 1.5);
            stamp(dust, ix + p.a * p.v * w * 0.72 * out, ground - p.l * h * 0.24 * out - s * 9, p.s * (0.45 + out), (w < 700 ? 0.42 : 0.55) * smooth(0, 0.3, s) * (1 - smooth(1.2, 5, s)));
          }
        }
        ctx.globalCompositeOperation = 'lighter';
        const lit = smooth(0.8, 3, since);
        for (const e of city.embers) {
          const f = (t * e.v + e.p) % 1;
          stamp(fire, e.x + Math.sin(f * 7 + e.p * 9) * 16 + e.d * f, h - f * h * 0.95, e.s * 2.4, Math.sin(f * Math.PI) * lit);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();

      // A shade behind the words, and one warm flash at the moment of the hit
      const words = smooth(WORDS - 1.4, WORDS + 0.6, t);
      if (words) {
        const shade = ctx.createLinearGradient(0, 0, 0, h * 0.66);
        shade.addColorStop(0, `rgba(10,6,14,${0.5 * words})`);
        shade.addColorStop(0.55, `rgba(10,6,14,${0.44 * words})`);
        shade.addColorStop(1, 'rgba(10,6,14,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, w, h * 0.66);
      }
      if (since >= 0 && since < 1.2) {
        ctx.globalAlpha = 0.86 * (1 - since / 1.2) ** 2.2;
        ctx.fillStyle = '#ffe6c8';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** What visitors see while the site is closed: the city, the meteor, and "Coming soon" over what is left. */
export function ComingSoon() {
  // null until the browser takes over, so the words still appear if the scene can't run.
  const [words, setWords] = useState(null);
  const clock = useRef({t: 0, start: true});
  const shown = useRef(false);
  const backup = useRef(0);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    setCalm(matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!shown.current) setWords(false);
    // Whatever happens to the scene, the words always arrive.
    backup.current = setTimeout(() => setWords(true), 16000);
    return () => clearTimeout(backup.current);
  }, []);

  const ref = useStage((ctx, size) =>
    makeScene(ctx, size, clock.current, () => {
      if (shown.current) return;
      shown.current = true;
      setWords(true);
    }),
  );

  const again = () => {
    clearTimeout(backup.current);
    shown.current = false;
    clock.current.start = true;
    clock.current.asked = true;
    setCalm(false);
    setWords(false);
  };

  return (
    <main className="soon">
      <canvas ref={ref} className="soon-canvas" aria-hidden="true" />
      <p className="soon-logo">HEVZIO</p>
      <div className={`soon-copy ${words === null ? '' : words ? 'go' : 'wait'}`}>
        <h1>Coming soon</h1>
        <p>We’re rebuilding the night.</p>
      </div>
      {words && <button type="button" className="soon-again" onClick={again}>{calm ? 'Play the crash' : 'Watch it again'}</button>}
    </main>
  );
}
