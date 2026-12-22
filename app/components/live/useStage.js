import {useEffect, useRef} from 'react';

/**
 * Runs a canvas only while it is on screen, at the right pixel size.
 * `make(ctx, size)` returns {resize, frame, destroy}.
 */
export function useStage(make) {
  const ref = useRef(null);
  const makeRef = useRef(make);
  makeRef.current = make;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const size = {w: 0, h: 0, still};
    const stage = makeRef.current(ctx, size, canvas);
    let raf = 0;
    let visible = false;

    const tick = (now) => {
      raf = 0;
      stage.frame(now);
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const fit = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.w = box.width;
      size.h = box.height;
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stage.resize?.();
      stage.frame(performance.now());
    };

    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    io.observe(canvas);
    document.addEventListener('visibilitychange', start);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', start);
      stage.destroy?.();
    };
  }, []);

  return ref;
}
