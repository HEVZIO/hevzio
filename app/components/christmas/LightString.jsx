import {useRef} from 'react';
import {COLORS, glow, sheet, useCanvas} from './paint.js';

const ORDER = [1, 0, 2, 4, 3];

/** One glass bulb in its socket, hanging from the top middle. `on` false paints the glass unlit. */
const bulb = (len, [r, g, b], on) =>
  sheet(len, len * 1.5, (x, w, h) => {
    const m = w / 2;
    const top = h * 0.24;
    const wide = w * 0.29;
    x.beginPath();
    x.moveTo(m - wide * 0.55, top);
    x.bezierCurveTo(m - wide * 1.35, h * 0.44, m - wide * 0.95, h * 0.74, m, h * 0.97);
    x.bezierCurveTo(m + wide * 0.95, h * 0.74, m + wide * 1.35, h * 0.44, m + wide * 0.55, top);
    x.closePath();
    const k = on ? 1 : 0.34;
    const f = x.createRadialGradient(m, h * 0.47, 0, m, h * 0.52, h * 0.44);
    if (on) f.addColorStop(0, `rgb(${(r + 765) / 4}, ${(g + 765) / 4}, ${(b + 765) / 4})`);
    f.addColorStop(on ? 0.34 : 0, `rgb(${r * k}, ${g * k}, ${b * k})`);
    f.addColorStop(1, `rgb(${r * k * 0.42}, ${g * k * 0.42}, ${b * k * 0.42})`);
    x.fillStyle = f;
    x.fill();
    // The window of light that glass always shows on one side.
    x.fillStyle = `rgba(255, 255, 255, ${on ? 0.55 : 0.3})`;
    x.beginPath();
    x.ellipse(m - wide * 0.45, h * 0.44, w * 0.045, h * 0.1, 0.22, 0, 7);
    x.fill();
    const c = x.createLinearGradient(m - wide * 0.6, 0, m + wide * 0.6, 0);
    c.addColorStop(0, '#07110b');
    c.addColorStop(0.35, '#2c4a37');
    c.addColorStop(1, '#050b07');
    x.fillStyle = c;
    x.fillRect(m - wide * 0.6, 0, wide * 1.2, top + h * 0.02);
    x.fillStyle = 'rgba(0, 0, 0, 0.45)';
    for (let i = 1; i < 4; i++) x.fillRect(m - wide * 0.6, (top * i) / 4, wide * 1.2, Math.max(1, h * 0.012));
  });

function setup(w, h, s) {
  const small = w < 600;
  const len = small ? 13 : 17;
  const gap = small ? 34 : 46;
  const swag = Math.min(330, Math.max(190, w / Math.max(1, Math.round(w / 270))));
  const spans = Math.max(1, Math.round(w / swag));
  const span = w / spans;
  const sag = h * 0.24;
  const lit = COLORS.map((c) => bulb(len * s, c, true));
  const off = COLORS.map((c) => bulb(len * s, c, false));
  const halo = COLORS.map((c) => glow(len * 5 * s, c, 0.1));
  const drop = (x) => {
    const u = (((x % span) + span) % span) / span;
    return 2 + sag * 4 * u * (1 - u);
  };
  const n = Math.max(2, Math.round(w / gap));
  const lamps = Array.from({length: n}, (_, i) => {
    const x = ((i + 0.5) * w) / n;
    return {x, y: drop(x), k: ORDER[i % ORDER.length], tilt: (Math.random() - 0.5) * 0.3, phase: Math.random() * 6.28, group: i % 3};
  });
  return (x, t) => {
    x.setTransform(s, 0, 0, s, 0, 0);
    x.clearRect(0, 0, w, h);
    for (const [dy, color, width] of [[1, 'rgba(0, 0, 0, 0.55)', 2.6], [0, '#1d3325', 1.8], [-0.5, 'rgba(120, 160, 135, 0.5)', 0.6]]) {
      x.strokeStyle = color;
      x.lineWidth = width;
      x.beginPath();
      for (let i = 0; i <= w; i += 6) x[i ? 'lineTo' : 'moveTo'](i, drop(i) + dy + Math.sin(i * 0.21) * 0.6);
      x.stroke();
    }
    for (const l of lamps) {
      // Every third one breathes at a time, slowly. Nothing here ever flashes.
      const power = 0.72 + 0.28 * Math.sin(t * 1.1 + l.group * 2.1 + l.phase * 0.25);
      x.save();
      x.translate(l.x, l.y);
      x.rotate(l.tilt + Math.sin(t * 0.9 + l.phase) * 0.035);
      x.drawImage(off[l.k], -len / 2, 0, len, len * 1.5);
      x.globalAlpha = power;
      x.drawImage(lit[l.k], -len / 2, 0, len, len * 1.5);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = power * 0.62;
      x.drawImage(halo[l.k], -len * 2.5, -len * 1.65, len * 5, len * 5);
      x.restore();
    }
  };
}

/** A string of old glass Christmas lights, as wide as whatever it hangs in. */
export function LightString({className = ''}) {
  const ref = useRef(null);
  useCanvas(ref, setup, 24);
  return <canvas ref={ref} className={`xm-lights ${className}`} aria-hidden="true" />;
}
