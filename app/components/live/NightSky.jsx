import {useEffect, useRef} from 'react';
import stars from './heroStars.json';

/**
 * The opening sky: a photograph of the Milky Way that turns as slowly as the real one, behind its own treeline.
 * The brightest stars in the photo flicker, and now and then one falls.
 */
export function NightSky() {
  const ref = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const W = (canvas.width = 1600);
    const H = (canvas.height = 1000);
    const dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    const g = dot.getContext('2d');
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, 'rgba(255,255,255,1)');
    fill.addColorStop(0.09, 'rgba(236,240,255,.75)');
    fill.addColorStop(0.28, 'rgba(180,196,255,.14)');
    fill.addColorStop(1, 'rgba(160,180,255,0)');
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);

    let raf = 0;
    let visible = false;
    let last = 0;
    let falling = null;
    let next = performance.now() + 2600;
    const lean = {x: 0, y: 0, tx: 0, ty: 0};

    const tick = (now) => {
      raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
      lean.x += (lean.tx - lean.x) * 0.04;
      lean.y += (lean.ty - lean.y) * 0.04;
      el.style.setProperty('--lx', lean.x.toFixed(4));
      el.style.setProperty('--ly', lean.y.toFixed(4));
      if (now - last < 32) return;
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      stars.forEach(([x, y, k], i) => {
        // Two uneven rhythms, faster near the horizon where the air is thicker.
        const a = 0.5 + 0.28 * Math.sin(t * (1.7 + y * 4 + (i % 5) * 0.3) + i * 1.7) + 0.22 * Math.sin(t * (4.1 + (i % 7) * 0.7) + i);
        const r = (7 + k * 13) * (0.75 + a * 0.5);
        ctx.globalAlpha = Math.max(0, a) * (0.25 + k * 0.6);
        ctx.drawImage(dot, x * W - r, y * H - r, r * 2, r * 2);
      });
      if (!falling && now > next) {
        const angle = 0.35 + Math.random() * 0.5;
        const way = Math.random() < 0.5 ? -1 : 1;
        falling = {at: now, x: W * (0.25 + Math.random() * 0.5), y: H * (0.06 + Math.random() * 0.24), dx: Math.cos(angle) * way, dy: Math.sin(angle), life: 420 + Math.random() * 420, k: 0.5 + Math.random() * 0.5};
      }
      if (falling) {
        const f = (now - falling.at) / falling.life;
        if (f >= 1.25) {
          falling = null;
          next = now + 5000 + Math.random() * 9000;
        } else {
          const run = 420 * falling.k;
          const head = Math.min(1, f) * run;
          const tail = Math.max(0, f - 0.32) * run;
          const [x1, y1, x2, y2] = [falling.x + falling.dx * tail, falling.y + falling.dy * tail, falling.x + falling.dx * head, falling.y + falling.dy * head];
          const streak = ctx.createLinearGradient(x1, y1, x2, y2);
          streak.addColorStop(0, 'rgba(190,205,255,0)');
          streak.addColorStop(0.8, 'rgba(220,232,255,.7)');
          streak.addColorStop(1, 'rgba(255,255,255,1)');
          ctx.globalAlpha = falling.k * Math.sin(Math.min(1, f / 1.25) * Math.PI);
          ctx.strokeStyle = streak;
          ctx.lineCap = 'round';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    const start = () => {
      if (visible && !raf && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    io.observe(el);
    const move = (e) => {
      lean.tx = e.clientX / innerWidth - 0.5;
      lean.ty = e.clientY / innerHeight - 0.5;
    };
    addEventListener('pointermove', move, {passive: true});
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', start);
    };
  }, []);

  return (
    <div className="nsky" ref={ref}>
      <div className="nsky-frame">
        <div className="nsky-turn">
          <img src="/img/scene/hero-sky.webp" alt="" fetchPriority="high" />
          <canvas ref={canvasRef} />
        </div>
        <img className="nsky-trees" src="/img/scene/hero-trees.webp" alt="" />
      </div>
    </div>
  );
}
