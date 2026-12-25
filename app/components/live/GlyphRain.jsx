import {useRef} from 'react';
import {pacer} from '~/lib/pace.js';
import {useStage} from './useStage.js';

const SET = 'STARFAULT★★#%&$@*+=?!<>/\\{}[]01X7ΔΞΛ§¥'.split('');
const any = () => SET[Math.floor(Math.random() * SET.length)];

/** Code falling behind the terminal. `surge.current` from 0 to 1 speeds it up while the password is being cracked. */
export function GlyphRain({surge}) {
  const power = useRef(0);
  const ref = useStage((ctx, size) => {
    let cols = [];
    let last = 0;
    const due = pacer(20);
    const step = 20;
    const build = () => {
      const rows = Math.ceil(size.h / step) + 1;
      cols = Array.from({length: Math.ceil(size.w / step)}, () => ({
        y: Math.random() * rows * 1.6 - rows * 0.6,
        v: 3 + Math.random() * 8,
        n: 6 + Math.floor(Math.random() * 16),
        cells: Array.from({length: rows}, any),
      }));
    };
    return {
      resize: build,
      frame(now) {
        if (!due(now) && !size.still) return;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        power.current += ((surge?.current ?? 0) - power.current) * 0.12;
        ctx.clearRect(0, 0, size.w, size.h);
        ctx.font = '15px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        cols.forEach((c, i) => {
          const rows = c.cells.length;
          if (!size.still) c.y += c.v * dt * (1 + power.current * 5);
          if (c.y - c.n > rows) c.y = -Math.random() * 14;
          const head = Math.floor(c.y);
          if (head >= 0 && head < rows && Math.random() < 0.6) c.cells[head] = any();
          for (let k = 0; k < c.n; k++) {
            const r = head - k;
            if (r < 0 || r >= rows) continue;
            const a = (1 - k / c.n) * (k ? 0.24 : 0.8) * (0.75 + power.current * 0.6);
            ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a)})`;
            ctx.fillText(c.cells[r], i * step + step / 2, r * step + 14);
          }
        });
      },
    };
  });
  return <canvas ref={ref} className="soon-rain" aria-hidden="true" />;
}
