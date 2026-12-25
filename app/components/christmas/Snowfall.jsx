import {useRef} from 'react';
import {sheet, useCanvas} from './paint.js';

/** Soft clumps with ragged edges, since real flakes in the air are never neat stars. */
const flake = (rgb, blur) =>
  sheet(64, 64, (x) => {
    for (let i = 0; i < 9; i++) {
      const a = Math.random() * 6.28;
      const d = Math.random() * 9;
      const cx = 32 + Math.cos(a) * d;
      const cy = 32 + Math.sin(a) * d;
      const r = 9 + Math.random() * 8 + blur * 6;
      const f = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      f.addColorStop(0, `rgba(${rgb}, ${0.5 - blur * 0.32})`);
      f.addColorStop(blur ? 0.3 : 0.55, `rgba(${rgb}, ${0.3 - blur * 0.2})`);
      f.addColorStop(1, `rgba(${rgb}, 0)`);
      x.fillStyle = f;
      x.fillRect(0, 0, 64, 64);
    }
  });

// The flakes already in the air, so a phone changing height mid-scroll doesn't start the snow over.
let kept = null;

function setup(w, h, s) {
  const make = (rgb) => [0, 0, 0, 1].map((blur) => flake(rgb, blur));
  const white = make('255, 255, 255');
  const grey = make('112, 126, 150');
  const flakes = kept?.w === w ? kept.flakes : Array.from({length: Math.round(Math.min(190, 46 + (w * h) / 8200))}, () => {
    // Most are far away and small. A few drift past close to the eye, large and out of focus.
    const near = Math.random() ** 3.2;
    const close = near > 0.8;
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      size: close ? 20 + Math.random() * 18 : 3.4 + near * 13,
      fall: 26 + near * 88 + Math.random() * 12,
      sway: 6 + Math.random() * 20,
      beat: 0.3 + Math.random() * 0.8,
      phase: Math.random() * 6.28,
      alpha: close ? 0.34 : 0.4 + near * 0.55,
      art: close ? 3 : Math.floor(Math.random() * 3),
    };
  });
  kept = {w, flakes};
  return (x, t, dt) => {
    x.setTransform(s, 0, 0, s, 0, 0);
    x.clearRect(0, 0, w, h);
    const light = document.documentElement.dataset.theme === 'light' && !document.querySelector('.soon');
    const art = light ? grey : white;
    const wind = Math.sin(t * 0.13) * 14 + Math.sin(t * 0.41 + 2) * 7;
    for (const f of flakes) {
      f.y += f.fall * dt;
      f.x += wind * (f.fall / 70) * dt;
      if (f.y > h + 30) {
        f.y = -30;
        f.x = Math.random() * w;
      }
      if (f.x > w + 30) f.x -= w + 60;
      else if (f.x < -30) f.x += w + 60;
      x.globalAlpha = f.alpha;
      x.drawImage(art[f.art], f.x + Math.sin(t * f.beat + f.phase) * f.sway - f.size, f.y - f.size, f.size * 2, f.size * 2);
    }
  };
}

/** Snow over the whole window. Clicks and taps go straight through it. */
export function Snowfall() {
  const ref = useRef(null);
  useCanvas(ref, setup, 60, 1.5);
  return <canvas ref={ref} className="xm-snow" aria-hidden="true" />;
}
