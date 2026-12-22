import {useEffect, useRef, useState} from 'react';
import {useStage} from './useStage.js';

// The night runs from 8 PM (0) to 6 AM (600), in minutes.
const LENGTH = 600;
const THREE = 420;

const LINES = [
  [0, 'Everyone is still posting.'],
  [120, 'Streetlights on. Phones going quiet.'],
  [240, 'One window after another goes dark.'],
  [310, 'The last cars head home.'],
  [375, 'The world sleeps. We don’t.'],
  [480, 'Still up. Still out here.'],
  [555, 'Home before the sun finds us.'],
];

const SKY = [
  [0, [44, 32, 74], [150, 92, 128]],
  [120, [18, 16, 40], [58, 46, 92]],
  [300, [8, 8, 20], [26, 23, 52]],
  [450, [6, 6, 15], [20, 18, 42]],
  [540, [22, 24, 56], [92, 76, 122]],
  [600, [70, 82, 132], [240, 164, 140]],
];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c, alpha = 1) => `rgba(${c.join(',')},${alpha})`;

function skyAt(m) {
  let i = 0;
  while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++;
  const [m0, top0, low0] = SKY[i];
  const [m1, top1, low1] = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
  return [mix(top0, top1, t), mix(low0, low1, t)];
}

// How busy the street is, from 0 (empty) to 1 (packed). Empty from about 2:40 to 4:20 AM.
const TRAFFIC = [[0, 1], [120, 0.9], [240, 0.5], [330, 0.2], [400, 0], [500, 0], [560, 0.3], [600, 0.55]];

function trafficAt(m) {
  const i = Math.max(1, TRAFFIC.findIndex(([at]) => at >= m));
  const [m0, a] = TRAFFIC[i - 1];
  const [m1, b] = TRAFFIC[i];
  return a + (b - a) * Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
}

const PAINT = ['#2b2740', '#3a2430', '#23303f', '#4a4658', '#d8b04a', '#1d1a2b', '#5a2a34'];

/** One car, nose pointing right, wheels on y = 0. */
function drawCar(ctx, car, dark) {
  const {len: l, tall: t, paint, van} = car;
  const beam = ctx.createLinearGradient(l, 0, l + 95, 0);
  beam.addColorStop(0, `rgba(255,236,190,${0.2 + 0.32 * dark})`);
  beam.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(l - 1, -t * 0.42);
  ctx.lineTo(l + 95, -t * 0.62);
  ctx.lineTo(l + 95, 3);
  ctx.lineTo(l - 1, -t * 0.22);
  ctx.fill();
  const tail = ctx.createRadialGradient(0, -t * 0.4, 0, 0, -t * 0.4, 16);
  tail.addColorStop(0, 'rgba(255,50,60,.75)');
  tail.addColorStop(1, 'rgba(255,50,60,0)');
  ctx.fillStyle = tail;
  ctx.fillRect(-16, -t * 0.4 - 16, 32, 32);

  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.roundRect(0, -t * 0.62, l, t * 0.5, [4, 5, 3, 3]);
  ctx.fill();
  ctx.beginPath();
  if (van) ctx.roundRect(1, -t * 1.15, l * 0.86, t * 0.7, [4, 9, 0, 0]);
  else {
    ctx.moveTo(l * 0.14, -t * 0.58);
    ctx.lineTo(l * 0.27, -t);
    ctx.lineTo(l * 0.62, -t);
    ctx.lineTo(l * 0.8, -t * 0.58);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(190,205,240,.42)';
  ctx.beginPath();
  if (van) ctx.roundRect(l * 0.56, -t * 1.02, l * 0.24, t * 0.36, 2);
  else {
    ctx.moveTo(l * 0.22, -t * 0.62);
    ctx.lineTo(l * 0.31, -t * 0.91);
    ctx.lineTo(l * 0.6, -t * 0.91);
    ctx.lineTo(l * 0.73, -t * 0.62);
  }
  ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.fillRect(l - 3, -t * 0.46, 3, t * 0.16);
  ctx.fillStyle = '#ff3b47';
  ctx.fillRect(0, -t * 0.48, 2.5, t * 0.18);
  for (const wx of [l * 0.21, l * 0.79]) {
    ctx.fillStyle = '#050409';
    ctx.beginPath();
    ctx.arc(wx, -t * 0.13, t * 0.2, 0, 6.3);
    ctx.fill();
    ctx.fillStyle = '#6f6b80';
    ctx.beginPath();
    ctx.arc(wx, -t * 0.13, t * 0.08, 0, 6.3);
    ctx.fill();
  }
}

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const clockText = (m) => {
  const total = (20 * 60 + Math.round(m)) % 1440;
  const h = Math.floor(total / 60);
  return `${h % 12 || 12}:${String(total % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** Minutes since 8 PM right now, or null in the daytime. */
const nightNow = () => {
  const d = new Date();
  const m = (d.getHours() * 60 + d.getMinutes() - 20 * 60 + 1440) % 1440;
  return m <= LENGTH ? m : null;
};

/** Drag through the night. The city shuts off around one window that never does. */
export function NightCity() {
  const [minute, setMinute] = useState(THREE);
  const [live, setLive] = useState(false);
  const [nightTime, setNightTime] = useState(false);
  const [playing, setPlaying] = useState(false);
  const scene = useRef(null);
  const target = useRef(THREE);
  const drag = useRef(null);
  target.current = minute;

  useEffect(() => {
    const now = nightNow();
    setNightTime(now !== null);
    if (now !== null) {
      setMinute(now);
      setLive(true);
    } else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMinute(0);
      setPlaying(true);
    }
  }, []);

  // In the daytime the night plays by itself, from 8 PM until 3:00, while it is on screen.
  useEffect(() => {
    if (!playing) return undefined;
    let seen = false;
    const io = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting), {threshold: 0.35});
    io.observe(scene.current);
    const id = setInterval(() => {
      if (!seen || document.hidden) return;
      if (target.current >= THREE) setPlaying(false);
      else setMinute((m) => Math.min(THREE, m + 1));
    }, 110);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [playing]);

  useEffect(() => {
    if (!live) return undefined;
    const id = setInterval(() => {
      const now = nightNow();
      if (now !== null) setMinute(now);
    }, 10000);
    return () => clearInterval(id);
  }, [live]);

  const go = (m) => {
    setLive(false);
    setPlaying(false);
    setMinute(Math.round(Math.min(LENGTH, Math.max(0, m))));
  };

  const ref = useStage((ctx, size) => {
    let shown = target.current;
    let layers = [];
    let stars = [];
    let ours = null;
    let cars = [];
    let ground = 0;
    let before = 0;

    const build = () => {
      const {w, h} = size;
      const rand = seeded(77);
      ground = h - 74;
      stars = Array.from({length: Math.round(w / 6)}, () => ({x: rand() * w, y: rand() * h * 0.66, r: 0.4 + rand() * 1.3, p: rand() * 6.3}));
      layers = [0, 1].map((depth) => {
        const list = [];
        let x = -20;
        while (x < w + 20) {
          const bw = (depth ? 58 : 42) + rand() * (depth ? 66 : 44);
          const bh = h * (depth ? 0.14 + rand() * 0.24 : 0.28 + rand() * 0.24);
          const b = {x, y: ground - bh, w: bw, h: bh, mast: rand() < 0.22, windows: []};
          if (depth) {
            for (let wy = b.y + 14; wy < ground - 14; wy += 17) {
              for (let wx = x + 10; wx < x + bw - 13; wx += 14) {
                if (rand() < 0.36) continue;
                // Most lights go out between 8:30 PM and 2:50 AM and come back near dawn.
                b.windows.push({x: wx, y: wy, off: 30 + rand() ** 0.75 * 380, on: 500 + rand() * 170, warm: rand()});
              }
            }
          }
          list.push(b);
          x += bw + (depth ? 5 : 0);
        }
        return list;
      });
      const near = layers[1].filter((b) => b.windows.length > 6);
      const home = near.reduce((best, b) => (Math.abs(b.x + b.w / 2 - w * 0.62) < Math.abs(best.x + best.w / 2 - w * 0.62) ? b : best), near[0]);
      ours = home?.windows[Math.min(4, home.windows.length - 1)] ?? null;

      const count = Math.max(6, Math.min(16, Math.round(w / 85)));
      cars = Array.from({length: count}, (_, i) => {
        const near = i % 2;
        const van = rand() < 0.2;
        const size = near ? 1.18 : 0.92;
        return {
          near,
          van,
          len: (van ? 58 : 48 + rand() * 8) * size,
          tall: (van ? 19 : 17) * size,
          paint: PAINT[Math.floor(rand() * PAINT.length)],
          x: ((Math.floor(i / 2) + 0.2 + rand() * 0.5) / Math.ceil(count / 2)) * (w + 200) - 100,
          speed: (near ? 88 : 66) + rand() * 46,
          // The street has to be at least this busy for the car to come out.
          needs: (i + 0.5) / count,
          out: false,
          fresh: true,
        };
      });
    };

    return {
      resize: build,
      frame(now) {
        const {w, h, still} = size;
        const t = now / 1000;
        shown += (target.current - shown) * (still ? 1 : 0.12);
        const [top, low] = skyAt(shown);
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, css(top));
        sky.addColorStop(1, css(low));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        const dark = Math.min(1, Math.max(0, shown / 170)) * Math.min(1, Math.max(0, (LENGTH - shown) / 90));
        ctx.fillStyle = '#fff';
        for (const s of stars) {
          ctx.globalAlpha = dark * (still ? 0.7 : 0.45 + 0.4 * Math.sin(t * 1.4 + s.p));
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, 6.3);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const p = shown / LENGTH;
        const mx = w * (0.06 + p * 0.88);
        const my = w < 700 ? h * (0.58 - Math.sin(p * Math.PI) * 0.47) : h * (0.45 - Math.sin(p * Math.PI) * 0.34);
        const mr = Math.max(17, Math.min(30, w / 38));
        const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5);
        halo.addColorStop(0, 'rgba(224,214,255,.42)');
        halo.addColorStop(1, 'rgba(201,184,255,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
        ctx.fillStyle = '#f4efff';
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, 6.3);
        ctx.fill();
        ctx.fillStyle = 'rgba(160,146,200,.35)';
        for (const [cx, cy, cr] of [[-0.3, -0.2, 0.24], [0.32, 0.2, 0.17], [0, 0.48, 0.12]]) {
          ctx.beginPath();
          ctx.arc(mx + cx * mr, my + cy * mr, cr * mr, 0, 6.3);
          ctx.fill();
        }

        layers.forEach((list, depth) => {
          ctx.fillStyle = css(mix(low, [7, 6, 14], depth ? 0.93 : 0.66));
          for (const b of list) {
            ctx.fillRect(b.x, b.y, b.w + 1, b.h + 2);
            if (b.mast) ctx.fillRect(b.x + b.w / 2, b.y - 20, 2, 20);
          }
        });
        for (const b of layers[1] ?? []) {
          for (const win of b.windows) {
            if (win === ours) continue;
            const lit = Math.max(1 - Math.max(0, shown - win.off) / 5, (shown - win.on) / 5);
            if (lit <= 0) continue;
            ctx.globalAlpha = Math.min(1, lit) * 0.85;
            ctx.fillStyle = win.warm < 0.75 ? '#ffd49a' : '#cfe0ff';
            ctx.fillRect(win.x, win.y, 6, 8);
          }
        }
        ctx.globalAlpha = 1;
        if (ours) {
          const pulse = still ? 1 : 0.85 + 0.15 * Math.sin(t * 2.2);
          const r = 46 * pulse;
          const g = ctx.createRadialGradient(ours.x + 4, ours.y + 5, 2, ours.x + 4, ours.y + 5, r);
          g.addColorStop(0, 'rgba(201,184,255,.75)');
          g.addColorStop(1, 'rgba(201,184,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(ours.x - r, ours.y - r, r * 2 + 8, r * 2 + 8);
          ctx.fillStyle = '#f2ecff';
          ctx.fillRect(ours.x - 1, ours.y - 1, 9, 11);
        }

        // Street
        ctx.fillStyle = css(mix(low, [10, 9, 17], 0.88));
        ctx.fillRect(0, ground, w, h - ground);
        ctx.fillStyle = 'rgba(201,184,255,.16)';
        ctx.fillRect(0, ground, w, 2);
        ctx.fillStyle = 'rgba(239,234,255,.2)';
        for (let x = 12; x < w; x += 46) ctx.fillRect(x, ground + 37, 22, 2);
        const lampGap = Math.max(170, w / 6);
        for (let x = lampGap / 2; x < w; x += lampGap) {
          ctx.fillStyle = '#14111f';
          ctx.fillRect(x, ground - 48, 2.5, 50);
          ctx.fillRect(x, ground - 48, 15, 2.5);
          const pool = ctx.createRadialGradient(x + 14, ground - 45, 1, x + 14, ground - 45, 46);
          pool.addColorStop(0, 'rgba(255,190,110,.55)');
          pool.addColorStop(1, 'rgba(255,170,90,0)');
          ctx.fillStyle = pool;
          ctx.fillRect(x - 32, ground - 91, 92, 92);
        }

        // Cars leave by driving off, never by vanishing.
        const step = before ? Math.min(0.05, (now - before) / 1000) : 0;
        before = now;
        const busy = trafficAt(target.current);
        for (const pass of [0, 1]) {
          for (const car of cars) {
            if (car.near !== pass) continue;
            const wanted = busy > car.needs;
            if (car.fresh || still) {
              car.out = wanted;
              car.fresh = false;
            }
            const lane = cars.filter((o) => o !== car && o.near === car.near && o.out);
            if (!car.out) {
              // Wait for a gap before pulling onto the street.
              if (!wanted || lane.some((o) => o.x < 60 + car.needs * 90)) continue;
              car.out = true;
              car.x = -car.len - 100;
            }
            // Ease off behind a slower car instead of driving through it.
            const ahead = Math.min(...lane.filter((o) => o.x > car.x).map((o) => o.x - car.x - car.len), 999);
            const pace = car.speed * (wanted ? 1 : 1.35) * Math.min(1, Math.max(0, (ahead - 14) / 60));
            if (!still) car.x += pace * step;
            if (car.x > w + 100) {
              car.out = false;
              continue;
            }
            ctx.save();
            // The far lane drives right, the near lane drives left.
            if (car.near) {
              ctx.translate(w - car.x, h - 10);
              ctx.scale(-1, 1);
            } else ctx.translate(car.x, ground + 29);
            drawCar(ctx, car, dark);
            ctx.restore();
          }
        }
      },
    };
  });

  const line = LINES.reduce((found, item) => (minute >= item[0] ? item : found), LINES[0])[1];
  const keys = {ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60};

  return (
    <section className="night" ref={scene} aria-label="A night in the city">
      <canvas ref={ref} className="night-canvas" aria-hidden="true" />
      <div
        className="night-drag"
        role="slider"
        tabIndex={0}
        aria-label="Time of night"
        aria-valuemin={0}
        aria-valuemax={LENGTH}
        aria-valuenow={Math.round(minute)}
        aria-valuetext={`${clockText(minute)}. ${line}`}
        onPointerDown={(e) => {
          drag.current = {x: e.clientX, from: minute, w: e.currentTarget.clientWidth};
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d && Math.abs(e.clientX - d.x) > 3) go(d.from + ((e.clientX - d.x) / (d.w * 0.88)) * LENGTH);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (keys[e.key]) go(minute + keys[e.key]);
          else if (e.key === 'Home') go(0);
          else if (e.key === 'End') go(LENGTH);
          else return;
          e.preventDefault();
        }}
      />
      <div className="night-copy">
        <div className="night-time">{clockText(minute)}</div>
        <p>{line}</p>
        <div className="night-row">
          {live ? (
            <span className="night-live"><i aria-hidden="true" />Your time, live</span>
          ) : (
            <>
              <span>Drag to move through the night</span>
              {nightTime && <button type="button" onClick={() => { setMinute(nightNow() ?? THREE); setLive(true); }}>Back to now</button>}
              {minute !== THREE && <button type="button" onClick={() => go(THREE)}>Go to 3:00</button>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
