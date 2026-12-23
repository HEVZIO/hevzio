import {useEffect, useRef} from 'react';
import {createCity} from './cityGL.js';

/**
 * Runs the city on a canvas: loads it when it gets close, draws only while it is on screen,
 * and lowers the resolution on phones that can't keep up. `make(city, size)` returns frame(now, seconds since the last one).
 */
export function useCity(make, {soon = false} = {}) {
  const ref = useRef(null);
  const makeRef = useRef(make);
  makeRef.current = make;

  useEffect(() => {
    const canvas = ref.current;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const size = {w: 0, h: 0, still, drift: [0, 0]};
    const lean = {x: 0, y: 0};
    let alive = true;
    let city = null;
    let frame = null;
    let raf = 0;
    let last = 0;
    let visible = false;
    let asked = false;
    let scale = 1;
    let slow = 0;
    let count = 0;

    const paint = (now) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      // Phones that fall behind get fewer pixels instead of a stutter.
      if (dt && !size.still) {
        slow += now - last;
        if (++count === 45) {
          if (slow / count > 29 && scale > 0.5) {
            scale *= 0.8;
            fit();
          }
          slow = count = 0;
        }
      }
      last = now;
      size.drift[0] += (lean.x * 0.012 - size.drift[0]) * 0.05;
      size.drift[1] += (lean.y * 0.006 - size.drift[1]) * 0.05;
      frame(now, dt);
    };
    const tick = (now) => {
      raf = 0;
      if (!alive || !frame) return;
      paint(now);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (raf || !frame || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const fit = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      size.w = box.width;
      size.h = box.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const room = Math.sqrt((city?.small ? 1.1e6 : 2.4e6) / (box.width * box.height));
      const k = Math.min(dpr, room) * scale;
      canvas.width = Math.round(box.width * k);
      canvas.height = Math.round(box.height * k);
    };
    const begin = async () => {
      if (asked) return;
      asked = true;
      try {
        city = await createCity(canvas, {soon, alive: () => alive});
        if (!city) return;
        fit();
        frame = makeRef.current(city, size, canvas);
        paint(performance.now());
        canvas.classList.add('ready');
        start();
      } catch (error) {
        // The still picture behind the canvas stays up.
        console.warn(error);
      }
    };

    const move = (e) => {
      if (still) return;
      lean.x = e.clientX / innerWidth - 0.5;
      lean.y = 0.5 - e.clientY / innerHeight;
    };
    const lost = (e) => {
      e.preventDefault();
      frame = null;
      canvas.classList.remove('ready');
    };
    const ro = new ResizeObserver(() => {
      fit();
      if (frame) paint(performance.now());
    });
    ro.observe(canvas);
    const near = new IntersectionObserver(([e]) => e.isIntersecting && begin(), {rootMargin: '900px'});
    near.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    io.observe(canvas);
    addEventListener('pointermove', move, {passive: true});
    document.addEventListener('visibilitychange', start);
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      near.disconnect();
      io.disconnect();
      removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', start);
      canvas.removeEventListener('webglcontextlost', lost);
      // React's development mode mounts twice, and a lost canvas can't be used again.
      if (!import.meta.env.DEV) city?.destroy();
    };
  }, [soon]);

  return ref;
}
