import {useEffect, useRef, useState} from 'react';
import {pacer} from '~/lib/pace.js';
import {useStage} from './useStage.js';

const SEGMENTS = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
};
const SHAPES = {
  a: '12,4 48,4 41,12 19,12', b: '52,8 52,48 48,51 44,46 44,16', c: '52,56 52,96 44,88 44,58 48,53',
  d: '12,100 48,100 41,92 19,92', e: '8,56 8,96 16,88 16,58 12,53', f: '8,8 8,48 12,51 16,46 16,16', g: '14,52 19,48 41,48 46,52 41,56 19,56',
};

function Digit({n}) {
  return (
    <svg viewBox="0 0 60 104" className="seg" aria-hidden="true">
      {Object.entries(SHAPES).map(([k, points]) => <polygon key={k} points={points} className={SEGMENTS[n].includes(k) ? 'on' : ''} />)}
    </svg>
  );
}

/** Drop 02. A bedside clock stuck at 3:00, in a dark room the pointer lights up. */
export function AlarmScene() {
  const ref = useRef(null);
  const [snoozes, setSnoozes] = useState(0);
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const three = new Date(now);
      three.setHours(3, 0, 0, 0);
      if (three <= now) three.setDate(three.getDate() + 1);
      const m = Math.ceil((three - now) / 60000);
      setLeft(now.getHours() === 3 && now.getMinutes() === 0 ? 'It is 3:00 right now.' : `The next 3:00 AM is in ${Math.floor(m / 60)}h ${m % 60}m.`);
    };
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, []);

  // Phones have no pointer resting on the page, so there the light wanders until a finger takes it.
  const touched = useRef(-9999);
  useEffect(() => {
    if (!matchMedia('(hover: none)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const el = ref.current;
    const due = pacer(30);
    let raf = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (!due(now) || now - touched.current < 1500) return;
      el.style.setProperty('--x', `${50 + Math.cos(now / 2300) * 34}%`);
      el.style.setProperty('--y', `${46 + Math.sin(now / 1700) * 24}%`);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const minutes = (snoozes * 9) % 60;
  const move = (e) => {
    touched.current = performance.now();
    const box = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--x', `${((e.clientX - box.left) / box.width) * 100}%`);
    ref.current.style.setProperty('--y', `${((e.clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div className="scene alarm" ref={ref} onPointerMove={move} onPointerDown={move}>
      <div className="prop prop-clock">
        <img src="/img/scene/clock.webp" alt="" />
        <div className="alarm-face" role="img" aria-label={`An alarm clock showing 3:${String(minutes).padStart(2, '0')}`}>
        <Digit n={3} />
        <span className="alarm-colon"><i /><i /></span>
        <Digit n={Math.floor(minutes / 10)} />
        <Digit n={minutes % 10} />
        </div>
      </div>
      <div className="alarm-torch" aria-hidden="true" />
      <button type="button" className="snooze" onClick={() => setSnoozes((n) => n + 1)}>Snooze</button>
      <p className="scene-note" aria-live="polite">{snoozes ? 'Nine more minutes. You said that last time.' : left ?? '\u00a0'}</p>
    </div>
  );
}

/** Drop 03. An old TV full of static that clears around the pointer, and a signal that dies as you get close. */
export function StaticScene() {
  const wrap = useRef(null);
  const bars = useRef(4);
  const [strength, setStrength] = useState(4);

  const ref = useStage((ctx, size, canvas) => {
    // One field of snow at the TV's own resolution; the glass stretches it.
    const tile = document.createElement('canvas');
    tile.width = 400;
    tile.height = 280;
    const g = tile.getContext('2d');
    const noise = g.createImageData(400, 280);
    // Rolled once and read from random places, since a phone can't roll 112,000 dice 25 times a second.
    const dice = Float32Array.from({length: 65536}, () => Math.random() ** 2.1 * 0.95);
    const wander = (t) => Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3) * 0.4;
    const at = {x: 0.12, y: 0.3};
    const to = {x: 0.12, y: 0.3, held: false};
    let last = -999;
    let letGo = 0;
    const host = canvas.closest('.scene');
    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      to.x = (e.clientX - box.left) / box.width;
      to.y = (e.clientY - box.top) / box.height;
      to.held = true;
      clearTimeout(letGo);
    };
    const leave = (e) => {
      clearTimeout(letGo);
      letGo = setTimeout(() => (to.held = false), e.pointerType === 'touch' ? 1500 : 0);
    };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerdown', move);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    return {
      frame(now) {
        const {w, h, still} = size;
        if (!to.held) {
          to.x = still ? 0.5 : 0.5 + Math.cos(now / 2400) * 0.44;
          to.y = still ? 0.5 : 0.5 + Math.sin(now / 1700) * 0.2;
        }
        at.x += (to.x - at.x) * (still ? 1 : 0.12);
        at.y += (to.y - at.y) * (still ? 1 : 0.12);
        if (now - last > 40 && !(still && last > 0)) {
          last = now;
          const d = noise.data;
          const roll = ((now / 5200) % 1.3) * 280;
          for (let y = 0; y < 280; y++) {
            // A bright band climbs the picture, some lines tear, and each line blurs sideways like a real tube.
            const band = Math.exp(-(((y - 280 + roll) / 26) ** 2)) * 0.45;
            const line = 0.72 + Math.random() * 0.2 + band + (Math.random() < 0.012 ? 0.6 : 0);
            let v = 0;
            let die = Math.floor(Math.random() * 65536);
            for (let x = 0; x < 400; x++) {
              v = v * 0.42 + dice[die++ & 65535];
              const k = Math.min(255, v * line * 205);
              const i = (y * 400 + x) * 4;
              d[i] = k * 0.92;
              d[i + 1] = k * 0.97;
              d[i + 2] = Math.min(255, k * 1.12 + 6);
              d[i + 3] = 255;
            }
          }
          g.putImageData(noise, 0, 0);
        }
        const t = still ? 0 : now / 1000;
        ctx.globalCompositeOperation = 'source-over';
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(tile, wander(t) * 1.5 - 3, 0, w + 6, h);
        ctx.fillStyle = 'rgba(3,4,9,.30)';
        for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1.2);
        const r = w * 0.4;
        const hole = ctx.createRadialGradient(at.x * w, at.y * h, r * 0.35, at.x * w, at.y * h, r);
        hole.addColorStop(0, 'rgba(0,0,0,1)');
        hole.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = hole;
        ctx.fillRect(0, 0, w, h);
        const away = Math.hypot((at.x - 0.5) * w, (at.y - 0.5) * h) / (w * 0.62);
        const next = Math.max(0, Math.min(4, Math.floor(away * 5)));
        if (next !== bars.current) {
          bars.current = next;
          setStrength(next);
        }
      },
      destroy() {
        host.removeEventListener('pointermove', move);
        host.removeEventListener('pointerdown', move);
        host.removeEventListener('pointerleave', leave);
        host.removeEventListener('pointercancel', leave);
        clearTimeout(letGo);
      },
    };
  });

  return (
    <div className="scene static" ref={wrap}>
      <div className="prop prop-tv">
        <img src="/img/scene/tv.webp" alt="" />
        <div className="tv-screen">
          <div className="static-words" aria-hidden="true">
            <span className="bars">{[1, 2, 3, 4].map((n) => <i key={n} className={strength >= n ? 'on' : ''} />)}</span>
            <strong>{strength ? 'Searching…' : 'No signal'}</strong>
            <span>{strength ? 'Come closer.' : 'Good. Nobody can reach you here.'}</span>
          </div>
          <canvas ref={ref} aria-hidden="true" />
          <div className="tv-glass" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
