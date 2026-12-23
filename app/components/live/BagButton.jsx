import {useEffect, useRef, useState} from 'react';

// Survives the button being redrawn while the cart reloads, so we know when something was added.
let lastCount = null;

/**
 * The night bag. The moon on it fills as the bag does: empty is a new moon, four or more is full.
 * It swings toward the pointer, opens on hover and catches a light when something is added.
 */
export function BagButton({count = null, onOpen, onCaught}) {
  const ref = useRef(null);
  const [caught, setCaught] = useState(0);
  const total = count ?? lastCount ?? 0;

  useEffect(() => {
    if (count === null) return;
    if (lastCount !== null && count > lastCount) {
      setCaught((n) => n + 1);
      onCaught?.();
    }
    lastCount = count;
    // Only a change in the count matters here, not a new callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    let x = 0;
    let y = 0;
    const swing = () => {
      raf = 0;
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = x - (box.left + box.width / 2);
      const dy = y - (box.top + box.height / 2);
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 320);
      ref.current.style.setProperty('--swing', `${(-Math.sign(dx) * Math.min(1, Math.abs(dx) / 60) * near * 16).toFixed(1)}deg`);
    };
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(swing);
    };
    // Scrolling makes it swing too, then it hangs still again.
    let from = window.scrollY;
    let rest = 0;
    const sway = () => {
      const by = window.scrollY - from;
      from = window.scrollY;
      ref.current?.style.setProperty('--swing', `${Math.max(-18, Math.min(18, by * 0.7)).toFixed(1)}deg`);
      clearTimeout(rest);
      rest = setTimeout(() => ref.current?.style.setProperty('--swing', '0deg'), 110);
    };
    addEventListener('scroll', sway, {passive: true});
    addEventListener('pointermove', move, {passive: true});
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('scroll', sway);
      clearTimeout(rest);
      cancelAnimationFrame(raf);
    };
  }, []);

  const phase = Math.min(total, 4) / 4;
  return (
    <button ref={ref} type="button" className={`bag ${total ? 'has' : ''}`} onClick={onOpen} aria-label={`Open your bag, ${total} ${total === 1 ? 'item' : 'items'}`}>
      <svg key={caught} className={caught ? 'caught' : ''} viewBox="0 0 48 52" aria-hidden="true">
        <defs>
          <mask id="bag-moon">
            <rect width="48" height="52" fill="#000" />
            <circle cx="24" cy="33" r="8" fill="#fff" />
            <circle className="bag-shade" cx="24" cy="33" r="8.4" fill="#000" style={{transform: `translateX(${phase * -17}px)`}} />
          </mask>
        </defs>
        <ellipse className="bag-star" cx="24" cy="7" rx="1.6" ry="6.5" />
        <path className="bag-handle" d="M16 19v-4a8 8 0 0 1 16 0v4" />
        <path className="bag-body" d="M9 19h30l3 25a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z" />
        <circle className="bag-ring" cx="24" cy="33" r="8" />
        <image className="bag-fill" href="/img/scene/moon.webp" x="16" y="25" width="16" height="16" mask="url(#bag-moon)" />
        <path className="bag-flap" d="M9 19h30l-2.5 5h-25Z" />
      </svg>
      {total > 0 && <span className="bag-count">{total}</span>}
    </button>
  );
}
