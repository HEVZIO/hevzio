import {useStage} from './useStage.js';

const TINTS = [
  [255, 255, 255],
  [201, 184, 255],
  [168, 200, 235],
];
const LEVELS = 6;

/** Pre-draws one faceted stone per tint and brightness so frames stay cheap. */
function cutStones(size) {
  const px = Math.ceil(size * 2);
  return TINTS.map((tint) =>
    Array.from({length: LEVELS}, (_, level) => {
      const c = document.createElement('canvas');
      c.width = c.height = px;
      const g = c.getContext('2d');
      const r = px / 2;
      const base = 0.22 + (level / (LEVELS - 1)) * 0.78;
      const shade = (k) => `rgb(${tint.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
      g.translate(r, r);
      g.fillStyle = shade(base * 0.6);
      g.beginPath();
      g.arc(0, 0, r * 0.97, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const b = ((i + 1) / 8) * Math.PI * 2;
        g.fillStyle = shade(base * [0.78, 1, 0.62, 0.9, 0.7, 1.05, 0.58, 0.84][i]);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
        g.lineTo(Math.cos(b) * r * 0.96, Math.sin(b) * r * 0.96);
        g.fill();
      }
      g.fillStyle = shade(base * 1.15);
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        g.lineTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
      }
      g.fill();
      return c;
    }),
  );
}

/** Words set in rhinestones. They scatter from the pointer, then click back into place. */
export function StoneWord({lines = ['AFTER', 'HOURS']}) {
  const ref = useStage((ctx, size, canvas) => {
    let stones = [];
    let sprites = null;
    let gap = 8;
    const pointer = {x: -999, y: -999, on: false};
    const light = {x: 0, y: 0};
    let alive = true;

    const build = () => {
      const {w, h} = size;
      if (!w || !alive) return;
      const rows = w < 720 ? lines : [lines.join(' ')];
      gap = Math.max(5, Math.min(9.5, w / 118));
      sprites = cutStones(gap);
      const off = document.createElement('canvas');
      off.width = Math.round(w);
      off.height = Math.round(h);
      const g = off.getContext('2d', {willReadFrequently: true});
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let font = 400;
      const set = () => (g.font = `900 ${font}px Unbounded, sans-serif`);
      set();
      const widest = Math.max(...rows.map((r) => g.measureText(r).width));
      font = Math.min((font * w * 0.92) / widest, (h * 0.74) / rows.length);
      set();
      rows.forEach((row, i) => g.fillText(row, w / 2, h / 2 + (i - (rows.length - 1) / 2) * font * 1.08));
      const data = g.getImageData(0, 0, off.width, off.height).data;
      stones = [];
      const step = gap * 0.88;
      let odd = false;
      for (let y = 0; y < off.height; y += step, odd = !odd) {
        for (let x = odd ? gap / 2 : 0; x < off.width; x += gap) {
          if (data[(Math.floor(y) * off.width + Math.floor(x)) * 4 + 3] < 140) continue;
          const roll = Math.random();
          stones.push({
            hx: x, hy: y,
            x: size.still ? x : x + (Math.random() - 0.5) * 60,
            y: size.still ? y : y - Math.random() * h * 0.8,
            vx: 0, vy: 0,
            tint: roll < 0.78 ? 0 : roll < 0.93 ? 1 : 2,
            facing: Math.random() * Math.PI * 2,
            spin: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 1.8,
          });
        }
      }
    };

    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
      pointer.on = true;
    };
    const leave = () => {
      pointer.on = false;
      pointer.x = pointer.y = -999;
    };
    const burst = (e) => {
      move(e);
      if (size.still) return;
      for (const s of stones) {
        const dx = s.x - pointer.x;
        const dy = s.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 260) continue;
        const kick = (1 - d / 260) * 26;
        s.vx += (dx / d) * kick;
        s.vy += (dy / d) * kick - 4;
      }
    };
    // Scrolling shakes the stones loose; they settle once the page stops.
    let lastScroll = window.scrollY;
    const shake = () => {
      const by = Math.max(-70, Math.min(70, window.scrollY - lastScroll));
      lastScroll = window.scrollY;
      if (size.still) return;
      for (const s of stones) {
        const loose = 0.03 + (s.speed - 0.6) * 0.09;
        s.vy -= by * loose;
        s.vx += by * loose * 0.5 * Math.cos(s.facing);
      }
    };
    addEventListener('scroll', shake, {passive: true});
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', burst);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointercancel', leave);
    document.fonts?.load('900 100px Unbounded', lines.join('')).then(build, () => {});

    return {
      resize: build,
      frame(now) {
        const {w, h, still} = size;
        const t = now / 1000;
        ctx.clearRect(0, 0, w, h);
        if (!sprites) return;
        const tx = pointer.on ? pointer.x : w / 2 + Math.cos(t * 0.5) * w * 0.42;
        const ty = pointer.on ? pointer.y : h / 2 + Math.sin(t * 0.8) * h * 0.3;
        light.x += (tx - light.x) * 0.12;
        light.y += (ty - light.y) * 0.12;
        const reach = Math.max(60, gap * 10);
        const flares = [];
        for (const s of stones) {
          if (!still) {
            const dx = s.x - pointer.x;
            const dy = s.y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < reach * reach) {
              const d = Math.sqrt(d2) || 1;
              const push = (1 - d / reach) * 2.6;
              s.vx += (dx / d) * push;
              s.vy += (dy / d) * push;
            }
            s.vx = (s.vx + (s.hx - s.x) * 0.035) * 0.86;
            s.vy = (s.vy + (s.hy - s.y) * 0.035) * 0.86;
            s.x += s.vx;
            s.y += s.vy;
          }
          const lx = light.x - s.x;
          const ly = light.y - s.y;
          const near = Math.max(0, 1 - Math.hypot(lx, ly) / (w * 0.32));
          const facing = 0.5 + 0.5 * Math.cos(Math.atan2(ly, lx) - s.facing);
          const twinkle = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * s.speed + s.spin);
          const glow = 0.12 + twinkle * 0.3 + near * (0.25 + facing * 0.65);
          const level = Math.min(LEVELS - 1, Math.floor(glow * LEVELS));
          ctx.drawImage(sprites[s.tint][level], s.x - gap / 2, s.y - gap / 2, gap, gap);
          if (glow > 1.12 && facing > 0.93) flares.push(s);
        }
        ctx.strokeStyle = 'rgba(255,255,255,.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const s of flares.slice(0, 40)) {
          const r = gap * 1.5;
          ctx.moveTo(s.x - r, s.y);
          ctx.lineTo(s.x + r, s.y);
          ctx.moveTo(s.x, s.y - r);
          ctx.lineTo(s.x, s.y + r);
        }
        ctx.stroke();
      },
      destroy() {
        alive = false;
        removeEventListener('scroll', shake);
        canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerdown', burst);
        canvas.removeEventListener('pointerleave', leave);
        canvas.removeEventListener('pointercancel', leave);
      },
    };
  });

  return (
    <section className="stones">
      <h2 className="sr">{lines.join(' ')}</h2>
      <canvas ref={ref} className="stones-canvas" aria-hidden="true" />
      <p className="live-hint" aria-hidden="true">Touch the stones</p>
    </section>
  );
}
