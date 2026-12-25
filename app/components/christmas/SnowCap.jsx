import {useRef} from 'react';
import {useCanvas} from './paint.js';

function setup(w, h, s) {
  const seed = Math.random() * 100;
  const lump = (x) => Math.sin(x * 0.021 + seed) * 0.5 + Math.sin(x * 0.057 + seed * 2) * 0.28 + Math.sin(x * 0.13 + seed * 3) * 0.12;
  const base = h * 0.72;
  return (x) => {
    x.setTransform(s, 0, 0, s, 0, 0);
    x.clearRect(0, 0, w, h);
    x.beginPath();
    x.moveTo(0, base);
    for (let i = 0; i <= w; i += 2) {
      const edge = Math.min(1, i / 16, (w - i) / 16);
      x.lineTo(i, base - Math.sqrt(Math.max(0, edge)) * h * (0.42 + lump(i) * 0.26));
    }
    // It hangs over the front edge a little, more in some places than in others.
    for (let i = w; i >= 0; i -= 2) x.lineTo(i, base + h * 0.13 * (1 + lump(i * 1.7 + 40)));
    x.closePath();
    const f = x.createLinearGradient(0, h * 0.1, 0, h);
    f.addColorStop(0, '#ffffff');
    f.addColorStop(0.45, '#e9eef7');
    f.addColorStop(0.8, '#b4c1d8');
    f.addColorStop(1, '#8796b3');
    x.fillStyle = f;
    x.shadowColor = 'rgba(0, 0, 0, 0.45)';
    x.shadowBlur = 5 * s;
    x.shadowOffsetY = 2 * s;
    x.fill();
    x.shadowColor = 'transparent';
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < w * 1.6; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(120, 138, 170, 0.22)' : 'rgba(255, 255, 255, 0.6)';
      x.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
    }
    x.globalCompositeOperation = 'source-over';
  };
}

/** Snow that settled on the top edge of a box. */
export function SnowCap() {
  const ref = useRef(null);
  useCanvas(ref, setup, 0.01);
  return <canvas ref={ref} className="xm-cap" aria-hidden="true" />;
}
