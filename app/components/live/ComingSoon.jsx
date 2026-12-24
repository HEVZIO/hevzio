import {useEffect, useRef, useState} from 'react';
import {IMPACT_Y, near, project} from './cityGL.js';
import {lightAt} from './cityLife.js';
import {seeded} from './cityArt.js';
import fires from './fires.json';
import {Mark} from '~/components/site/Mark.jsx';
import {DropLock} from './DropLock.jsx';
import {useCity} from './useCity.js';

// The scene, in seconds: a calm city, a light in the sky, the hit, then the words over what is left.
const SEEN = 2.2;
const HIT = 5.6;
const WORDS = 11;
const GRAVITY = 15;
const BLAST = {frames: 88, cols: 8, rows: 11, rate: 13.5, wide: 132};
const FIRE = {frames: 64, cols: 8, rows: 8, rate: 17};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The place on a picture sheet for one moment of a filmed loop, and how far it is to the next one. */
function cells({frames, cols, rows}, f, loop) {
  const i = loop ? Math.floor(f) % frames : Math.min(frames - 1, Math.floor(f));
  const j = loop ? (i + 1) % frames : Math.min(frames - 1, i + 1);
  const at = (n) => [(n % cols) / cols, 1 - (Math.floor(n / cols) + 1) / rows];
  return {a: [...at(i), ...at(j)], blend: f - Math.floor(f)};
}

/** Everything is worked out from the time alone, so the scene can be resized or replayed at any moment. */
function makeScene(city, size, canvas, clock, onWords) {
  const rand = seeded(41);
  const between = (a, b) => a + rand() * (b - a);
  const chunks = Array.from({length: 120}, () => {
    const turn = rand() * 6.283;
    const out = between(5, 34);
    return {x: Math.cos(turn) * 9, y: Math.sin(turn) * 7, vx: Math.cos(turn) * out, vy: Math.sin(turn) * out, vz: between(14, 58), s: between(0.35, 1) ** 2 * 1.9, r: rand() * 6, vr: between(-5, 5), hot: rand() < 0.45 ? 1 : 0.15, n: [rand(), rand()], late: rand() * 0.25};
  });
  const embers = Array.from({length: 90}, () => ({x: rand(), p: rand(), v: between(0.03, 0.08), d: between(-0.05, 0.05), s: between(0.0012, 0.0034), k: between(0.4, 1)}));
  const calm = lightAt(215);
  let flared = -99;

  return (now, dt) => {
    // Pressing play counts as asking for motion, even on a phone set to reduce it.
    if (clock.asked) size.still = false;
    if (clock.start) {
      clock.start = false;
      clock.t = 0;
    }
    clock.t += dt;
    // The right password makes the whole ruin flare up.
    if (clock.flare) {
      clock.flare = false;
      flared = clock.t;
    }
    const surge = size.still ? 0 : Math.exp(-(clock.t - flared) * 1.5);
    const t = size.still ? 40 : clock.t;
    if (t >= WORDS) onWords();
    const since = t - HIT;
    const px = canvas.width / size.w;

    const shake = size.still ? 0 : since < 0 ? smooth(HIT - 1.3, HIT, t) * 0.0011 : 0.017 * Math.exp(-since * 1.7) + surge * 0.0035;
    city.frame(0.49, [Math.sin(t * 61) * shake, Math.cos(t * 47) * shake * 1.4]);

    // The rock comes in from far behind the towers.
    const side = canvas.width / canvas.height < 0.8 ? 80 : 250;
    const fall = clamp((t - SEEN) / (HIT - SEEN)) ** 1.35;
    const rockAt = (f) => project(side * (1 - f), 430 + (IMPACT_Y - 430) * f, 330 * (1 - f) + 2);
    const rock = rockAt(fall);
    const [rx, ry] = city.px(rock.u, rock.v);
    const back = rockAt(fall - 0.02);
    const [bx, by] = city.px(back.u, back.v);
    const len = Math.hypot(bx - rx, by - ry) || 1;
    const full = canvas.width / city.map[2];
    const imp = project(0, IMPACT_Y, 0);
    const falling = since < 0 && t > SEEN ? smooth(SEEN, SEEN + 0.6, t) * (0.22 + 0.78 * fall ** 1.6) : 0;

    city.draw({
      ...calm, uT: t, uMinute: 215, uDrift: size.drift, uGrain: size.still ? 0 : t,
      uMoon: [size.w * 0.14 * px, size.h * 0.86 * px, clamp(size.w / 34, 20, 38) * px, 1 - smooth(0.2, 2.5, since) * 0.9],
      uImp: [imp.u, imp.v], uRock: [rx, ry, 5.4 * rock.m * full, 0], uDir: [(bx - rx) / len, (by - ry) / len],
      uSince: since >= 0 ? since : -1, uWords: smooth(WORDS - 1.6, WORDS + 0.6, t), uFalling: falling, uHeat: since > 0 ? Math.max(Math.exp(-since * 0.62), surge * 0.75) : 0,
    });
    if (since < 0) return;

    const burn = [];
    const glow = [];
    fires.forEach(([u, v, deep, r], i) => {
      const on = smooth(2.6 + (i % 7) * 0.35, 5.4 + (i % 7) * 0.35, since);
      if (!on) return;
      const m = 0.75 / deep;
      const w = r * (2.3 + (i % 5) * 0.55) * m;
      const h = w * (1.1 + (i % 4) * 0.22) * on;
      const {a, blend} = cells(FIRE, t * FIRE.rate + i * 23.7, true);
      const d = near(deep) + 0.035;
      burn.push({u: u + (i % 2 ? 0.07 : -0.07) * w, v: v + (h * 0.42 - r * 0.2 * m) * (16 / 9), w: i % 2 ? w : -w, h, a, b: [blend, on, d, 0.85], deep});
      const flick = size.still ? 1 : 0.85 + 0.15 * Math.sin(t * 9 + i * 2.1) * Math.sin(t * 5.3 + i);
      glow.push({u, v: v + r * 0.9 * m, w: r * 7 * m, h: r * 6 * m, a: [1, 0.36, 0.1, 0.34 * on * flick], b: [0, 0, d + 0.04, 0]});
    });
    burn.sort((a, b) => b.deep - a.deep);
    city.sprites(1, glow, {wrecked: true, soft: 0.1});
    city.sprites(0, burn, {sheet: 'fire', cell: [1 / FIRE.cols, 1 / FIRE.rows], wrecked: true, soft: 0.03, tint: [0.62, 0.46, 0.42]});

    const stays = 1 - smooth(4.6, 7.6, since);
    if (stays > 0) {
      const w = BLAST.wide * imp.m;
      const h = (w * 356) / 512;
      const {a, blend} = cells(BLAST, since * BLAST.rate, false);
      city.sprites(0, [{u: imp.u, v: imp.v + (h / 2 - 12 * imp.m) * (16 / 9), w, h, a, b: [blend, stays, near(imp.deep) + 0.10, 1]}], {sheet: 'blast', cell: [1 / BLAST.cols, 1 / BLAST.rows], wrecked: true, soft: 0.08, tint: [0.80, 0.60, 0.53]});
      city.sprites(1, [{u: imp.u, v: imp.v + 12 * imp.m, w: 190 * imp.m, h: 130 * imp.m, a: [1, 0.45, 0.16, 0.9 * Math.exp(-since * 1.1)], b: [0, 0, 1, 0]}]);
    }

    if (since < 9) {
      const flying = [];
      const sparks = [];
      for (const c of chunks) {
        const s = since - c.late;
        if (s < 0) continue;
        const z = 1 + c.vz * s - 0.5 * GRAVITY * s * s;
        if (z < 0) continue;
        const at = project(c.x + c.vx * s, IMPACT_Y + c.y + c.vy * s, z);
        if (at.deep < 6) continue;
        const warm = c.hot * Math.exp(-s * 0.55);
        const clear = smooth(0.3, 0.8, since);
        // Fast pieces smear, the way a camera records them.
        const later = project(c.x + c.vx * (s + 0.03), IMPACT_Y + c.y + c.vy * (s + 0.03), z + (c.vz - GRAVITY * s) * 0.03);
        const [sx, sy] = [later.u - at.u, (later.v - at.v) * (9 / 16)];
        const smear = Math.hypot(sx, sy);
        if (c.s * at.m > 0.03) continue;
        const d = near(at.deep) + 0.02;
        flying.push({u: at.u, v: at.v, w: c.s * at.m + smear, h: c.s * at.m, turn: smear > c.s * at.m * 0.3 ? Math.atan2(sy, sx) : c.r + c.vr * s, a: [clear, warm, ...c.n], b: [0, 0, d, 0], deep: at.deep});
        if (warm > 0.2) sparks.push({u: at.u, v: at.v, w: c.s * 3.4 * at.m, h: c.s * 3.4 * at.m, a: [1, 0.4, 0.1, warm * 0.6 * clear], b: [0, 0, d, 0]});
      }
      flying.sort((a, b) => b.deep - a.deep);
      city.sprites(1, sparks, {wrecked: true});
      city.sprites(2, flying, {wrecked: true});
    }

    const lit = smooth(1, 4, since);
    city.sprites(1, embers.map((e) => {
      const f = (t * e.v + e.p) % 1;
      const [x0, y0, w, h] = city.map;
      return {u: x0 + (e.x + Math.sin(f * 9 + e.p * 9) * 0.02 + e.d * f) * w, v: y0 + f * h, w: e.s * Math.sqrt(w), h: e.s * Math.sqrt(w), a: [1, 0.42, 0.12, Math.sin(f * Math.PI) * lit * e.k], b: [1.2 * lit * Math.sin(f * Math.PI), 0, 1, 0]};
    }));
  };
}

/** What visitors see while the site is closed: the city, the meteor, and the locked drop over what is left. */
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
    backup.current = setTimeout(() => setWords(true), 20000);
    return () => clearTimeout(backup.current);
  }, []);

  const ref = useCity(
    (city, size, canvas) => {
      // The scene is running, so it decides when the words come. A slow phone gets plenty of extra time.
      clearTimeout(backup.current);
      if (!shown.current) backup.current = setTimeout(() => setWords(true), 90000);
      return makeScene(city, size, canvas, clock.current, () => {
        if (shown.current) return;
        shown.current = true;
        clearTimeout(backup.current);
        setWords(true);
      });
    },
    {soon: true},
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
      <img className="soon-canvas soon-still" src="/img/scene/poster-soon.webp" alt="" />
      <canvas ref={ref} className="soon-canvas" aria-hidden="true" />
      <p className="soon-logo"><Mark /></p>
      <div className={`soon-copy ${words === null ? '' : words ? 'go' : 'wait'}`}>
        <DropLock onUnlock={() => { clock.current.flare = true; }} />
      </div>
      {words && <button type="button" className="soon-again" onClick={again}>{calm ? 'Play the crash' : 'Watch it again'}</button>}
    </main>
  );
}
