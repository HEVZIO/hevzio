import {useEffect, useRef} from 'react';

/** A dark patch of real sky. The visitor's pointer is the light that shows what is printed there. */
export function HiddenSky() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('lit');
      return undefined;
    }
    const at = {x: 0.3, y: 0.5};
    const to = {x: 0.3, y: 0.5};
    let held = false;
    let letGo = 0;
    let raf = 0;
    let visible = false;

    const tick = (now) => {
      raf = 0;
      if (!held) {
        to.x = 0.5 + Math.cos(now / 2600) * 0.34;
        to.y = 0.5 + Math.sin(now / 1900) * 0.2;
      }
      at.x += (to.x - at.x) * 0.1;
      at.y += (to.y - at.y) * 0.1;
      el.style.setProperty('--x', `${(at.x * 100).toFixed(2)}%`);
      el.style.setProperty('--y', `${(at.y * 100).toFixed(2)}%`);
      if (visible) raf = requestAnimationFrame(tick);
    };
    const move = (e) => {
      const box = el.getBoundingClientRect();
      held = true;
      clearTimeout(letGo);
      to.x = (e.clientX - box.left) / box.width;
      to.y = (e.clientY - box.top) / box.height;
    };
    // After a tap the light stays put for a moment, since a finger leaves right away.
    const leave = (e) => {
      clearTimeout(letGo);
      letGo = setTimeout(() => (held = false), e.pointerType === 'touch' ? 1500 : 0);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', leave);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(letGo);
      io.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointercancel', leave);
    };
  }, []);

  return (
    <section className="hidden-sky" ref={ref}>
      <div className="hs-beam" aria-hidden="true" />
      <div className="hs-print">
        <img className="hs-stars" src="/img/scene/stars.webp" alt="" loading="lazy" />
        <h2>The world sleeps.<br />We don’t.</h2>
      </div>
      <p className="live-hint" aria-hidden="true">Move the light</p>
    </section>
  );
}
