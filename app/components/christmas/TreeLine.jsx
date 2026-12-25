import {useRef} from 'react';
import {BULBS} from './bulbs.js';
import {COLORS, glow, useCanvas} from './paint.js';

function setup(w, h, s) {
  // The picture is wider than a phone, so only the part that shows gets a canvas and lights.
  const wide = Math.max(w, (h * 2400) / 760);
  const k = wide / 2400;
  const left = (w - wide) / 2;
  const top = h - 760 * k;
  const art = COLORS.map((c) => glow(48, c, 0.13));
  const lamps = [];
  for (let i = 0; i < BULBS.length; i += 4) {
    const x = left + BULBS[i] * k;
    const y = top + BULBS[i + 1] * k;
    const r = Math.max(3, (BULBS[i + 3] / 610) * 22 * k + 1.5);
    if (x < -r || x > w + r || y < -r) continue;
    lamps.push({x, y, c: BULBS[i + 2], r, phase: Math.random() * 6.28, beat: 0.5 + Math.random() * 1.3});
  }
  return (x, t) => {
    x.setTransform(s, 0, 0, s, 0, 0);
    x.clearRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    for (const l of lamps) {
      x.globalAlpha = 0.68 + 0.32 * Math.sin(t * l.beat + l.phase);
      x.drawImage(art[l.c], l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    x.globalCompositeOperation = 'source-over';
  };
}

/** Snow-covered trees at night. The picture is rendered ahead of time; only its lights are drawn live. */
export function TreeLine({className = ''}) {
  const ref = useRef(null);
  useCanvas(ref, setup, 20, 1.5);
  return (
    <div className={`xm-trees ${className}`} aria-hidden="true">
      <div>
        <img src="/img/snow-trees.webp" width="2400" height="760" alt="" decoding="async" />
      </div>
      <canvas ref={ref} />
    </div>
  );
}
