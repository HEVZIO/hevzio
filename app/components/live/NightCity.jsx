import {useEffect, useRef, useState} from 'react';
import {lightAt, makeTraffic} from './cityLife.js';
import {useCity} from './useCity.js';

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

// How busy the street is, from 0 (empty) to 1 (packed). Empty from about 2:40 to 4:20 AM.
const TRAFFIC = [[0, 1], [120, 0.9], [240, 0.5], [330, 0.2], [400, 0], [500, 0], [560, 0.3], [600, 0.55]];

function trafficAt(m) {
  const i = Math.max(1, TRAFFIC.findIndex(([at]) => at >= m));
  const [m0, a] = TRAFFIC[i - 1];
  const [m1, b] = TRAFFIC[i];
  return a + (b - a) * Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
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

// Our window's place in the picture. Narrow screens can't see the first one, so they get the second.
const OURS = [[0.7723, 0.2205], [0.5992, 0.35]];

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

  const ref = useCity((city, size, canvas) => {
    let shown = target.current;
    const traffic = makeTraffic();

    return (now, dt) => {
      const {w, h, still, drift} = size;
      const t = still ? 20 : now / 1000;
      shown += (target.current - shown) * (still ? 1 : 1 - Math.exp(-dt * 7));
      const px = canvas.width / w;
      const p = shown / LENGTH;
      const tall = w < 700;
      const moon = [
        w * (0.08 + p * 0.84),
        h * (tall ? 0.5 + Math.sin(p * Math.PI) * 0.42 : 0.6 + Math.sin(p * Math.PI) * 0.27),
        Math.max(24, Math.min(42, w / 30)),
      ];
      city.frame(0.47);
      city.draw({
        ...lightAt(shown), uT: t, uMinute: shown, uDrift: drift, uGrain: still ? 0 : t,
        uMoon: [moon[0] * px, moon[1] * px, moon[2] * px, 1],
      });
      traffic(city, still ? 0 : dt, trafficAt(target.current), still);
      // Our window, the one that never goes dark.
      const [u, v] = OURS.find(([x]) => x < city.map[0] + city.map[2] - 0.02) ?? OURS[1];
      // The second window is further away, so its light is smaller.
      const k = u === OURS[0][0] ? 1 : 0.45;
      const pulse = still ? 1 : 0.88 + 0.12 * Math.sin(t * 2.2);
      city.sprites(1, [
        {u, v, w: 0.085 * k, h: 0.085 * k, a: [0.62, 0.48, 1, 0.75 * pulse], b: [0, 0, 1, 0]},
        {u, v, w: 0.026 * k, h: 0.026 * k, a: [0.8, 0.72, 1, 0.8], b: [0.3, 0, 1, 0]},
      ]);
    };
  });

  const line = LINES.reduce((found, item) => (minute >= item[0] ? item : found), LINES[0])[1];
  const keys = {ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60};

  return (
    <section className="night" ref={scene} aria-label="A night in the city">
      <img className="night-canvas night-still" src="/img/scene/poster-night.webp" alt="" loading="lazy" />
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
