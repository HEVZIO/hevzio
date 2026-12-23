import {useStage} from './useStage.js';

const LEVELS = 6;
const CUTS = 8;

/**
 * Path-traced crystals in metal cups: 8 cuts across, one row per tint.
 * Each is shrunk once per brightness, with the shadow it throws, so frames stay cheap.
 */
function cutStones(sheet, size, dpr) {
  const px = Math.max(8, Math.round(size * dpr));
  const pad = Math.round(px * 0.35);
  const from = sheet.width / CUTS;
  return [0, 1, 2].map((tint) =>
    Array.from({length: CUTS}, (_, cut) =>
      Array.from({length: LEVELS}, (__, level) => {
        const c = document.createElement('canvas');
        c.width = c.height = px + pad * 2;
        const g = c.getContext('2d');
        const k = level / (LEVELS - 1);
        g.imageSmoothingQuality = 'high';
        g.shadowColor = 'rgba(0,0,0,.8)';
        g.shadowBlur = px * 0.18;
        g.shadowOffsetY = px * 0.12;
        const draw = () => g.drawImage(sheet, cut * from, tint * from, from, from, pad, pad, px, px);
        draw();
        g.shadowColor = 'transparent';
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = `rgba(5,4,12,${Math.max(0, 0.78 - k * 1.15)})`;
        g.beginPath();
        g.arc(px / 2 + pad, px / 2 + pad, px / 2, 0, 6.3);
        g.fill();
        if (k > 0.66) {
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = (k - 0.66) * 2;
          draw();
        }
        c.pad = pad / dpr;
        return c;
      }),
    ),
  );
}

/** The flare a camera sees when a stone throws the light straight back. */
function flareImage() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  g.globalCompositeOperation = 'lighter';
  const glow = (sx, sy, r, a) => {
    g.save();
    g.scale(sx, sy);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
    f.addColorStop(0, `rgba(255,255,255,${a})`);
    f.addColorStop(0.25, `rgba(214,222,255,${a * 0.32})`);
    f.addColorStop(1, 'rgba(170,180,255,0)');
    g.fillStyle = f;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  glow(1, 1, 26, 0.8);
  for (const [a, l] of [[0.5, 1], [2.07, 0.75], [1.2, 0.4], [2.8, 0.35]]) {
    g.save();
    g.rotate(a);
    glow(l, 0.022, 62, 0.95);
    g.restore();
  }
  return c;
}

/** Words set in rhinestones. They scatter from the pointer, then click back into place. */
export function StoneWord({lines = ['AFTER', 'HOURS']}) {
  const ref = useStage((ctx, size, canvas) => {
    let stones = [];
    let sprites = null;
    let sheet = null;
    const flare = flareImage();
    let gap = 8;
    const pointer = {x: -999, y: -999, on: false};
    const light = {x: 0, y: 0};
    let alive = true;

    const build = () => {
      const {w, h} = size;
      if (!w || !alive || !sheet) return;
      const rows = w < 720 ? lines : [lines.join(' ')];
      gap = Math.max(6, Math.min(13, w / 92));
      sprites = cutStones(sheet, gap, Math.min(window.devicePixelRatio || 1, 2));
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
            cut: Math.floor(Math.random() * CUTS),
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
    const picture = new Image();
    picture.onload = () => {
      sheet = picture;
      build();
      document.fonts?.load('900 100px Unbounded', lines.join('')).then(build, () => {});
    };
    picture.src = '/img/scene/gems.webp';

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
          const glow = 0.26 + twinkle * 0.3 + near * (0.25 + facing * 0.65);
          const level = Math.min(LEVELS - 1, Math.floor(glow * LEVELS));
          // As the light moves, different facets catch it.
          const cut = still ? s.cut : (s.cut + Math.floor((Math.atan2(ly, lx) + 7 + s.spin) * 2.2 + t * s.speed * 0.16)) % CUTS;
          const stone = sprites[s.tint][cut][level];
          const pad = stone.pad;
          ctx.drawImage(stone, s.x - gap / 2 - pad, s.y - gap / 2 - pad, gap + pad * 2, gap + pad * 2);
          if (glow > 1.12 && facing > 0.93) flares.push(s);
        }
        ctx.globalCompositeOperation = 'lighter';
        for (const s of flares.slice(0, 46)) {
          const r = gap * (2.1 + 1.5 * Math.sin(t * s.speed * 2 + s.spin));
          if (r > 0) ctx.drawImage(flare, s.x - r, s.y - r, r * 2, r * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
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
