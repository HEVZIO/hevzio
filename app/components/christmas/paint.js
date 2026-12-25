import {useEffect} from 'react';
import {pacer} from '~/lib/pace.js';

export const COLORS = [[255, 206, 138], [255, 48, 36], [48, 235, 92], [62, 118, 255], [255, 146, 34]];

export function sheet(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  paint(c.getContext('2d'), c.width, c.height);
  return c;
}

/** A soft round light. */
export const glow = (size, [r, g, b], core = 0.08) =>
  sheet(size, size, (x) => {
    const m = size / 2;
    const f = x.createRadialGradient(m, m, 0, m, m, m);
    f.addColorStop(0, `rgba(${(r + 510) / 3}, ${(g + 510) / 3}, ${(b + 510) / 3}, 1)`);
    f.addColorStop(core, `rgba(${r}, ${g}, ${b}, 0.85)`);
    f.addColorStop(core * 2.6, `rgba(${r}, ${g}, ${b}, 0.26)`);
    f.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.06)`);
    f.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    x.fillStyle = f;
    x.fillRect(0, 0, size, size);
  });

/**
 * Keeps a canvas as big as its box and draws it `fps` times a second, only while it can be seen.
 * `setup(width, height, scale)` runs on every new size and returns the function that draws one frame.
 * People who ask for less motion get a single still frame.
 */
export function useCanvas(ref, setup, fps, maxScale = 2) {
  useEffect(() => {
    const canvas = ref.current;
    const x = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let draw = null;
    let seen = false;
    let id = 0;
    let last = 0;
    const due = pacer(fps);
    const frame = (now) => {
      id = requestAnimationFrame(frame);
      if (!due(now)) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      draw?.(x, now / 1000, dt);
    };
    const play = () => {
      cancelAnimationFrame(id);
      if (!still && seen && !document.hidden) id = requestAnimationFrame(frame);
    };
    const size = () => {
      const {clientWidth: w, clientHeight: h} = canvas;
      if (!w || !h) return;
      const s = Math.min(devicePixelRatio || 1, maxScale);
      const [cw, ch] = [Math.round(w * s), Math.round(h * s)];
      if (draw && canvas.width === cw && canvas.height === ch) return;
      canvas.width = cw;
      canvas.height = ch;
      draw = setup(w, h, s);
      draw(x, 1, 0);
    };
    const grow = new ResizeObserver(size);
    grow.observe(canvas);
    const look = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      play();
    });
    look.observe(canvas);
    document.addEventListener('visibilitychange', play);
    return () => {
      cancelAnimationFrame(id);
      grow.disconnect();
      look.disconnect();
      document.removeEventListener('visibilitychange', play);
    };
  }, [ref, setup, fps, maxScale]);
}
