// Shared drawing for the HEVZIO city: sky colors, cars and repeatable randomness.

const SKY = [
  [0, [44, 32, 74], [150, 92, 128]],
  [120, [18, 16, 40], [58, 46, 92]],
  [300, [8, 8, 20], [26, 23, 52]],
  [450, [6, 6, 15], [20, 18, 42]],
  [540, [22, 24, 56], [92, 76, 122]],
  [600, [70, 82, 132], [240, 164, 140]],
];

export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const css = (c, alpha = 1) => `rgba(${c.join(',')},${alpha})`;

export function skyAt(m) {
  let i = 0;
  while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++;
  const [m0, top0, low0] = SKY[i];
  const [m1, top1, low1] = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
  return [mix(top0, top1, t), mix(low0, low1, t)];
}

export const PAINT = ['#2b2740', '#3a2430', '#23303f', '#4a4658', '#d8b04a', '#1d1a2b', '#5a2a34'];

/** Older iPhones can't draw rounded boxes, so they get square ones instead of an error. */
function roundBox(ctx, x, y, w, h, r) {
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function carGlow(ctx, l, t, dark) {
  const beam = ctx.createLinearGradient(l, 0, l + 95, 0);
  beam.addColorStop(0, `rgba(255,236,190,${0.2 + 0.32 * dark})`);
  beam.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(l - 1, -t * 0.42);
  ctx.lineTo(l + 95, -t * 0.62);
  ctx.lineTo(l + 95, 3);
  ctx.lineTo(l - 1, -t * 0.22);
  ctx.fill();
  const tail = ctx.createRadialGradient(0, -t * 0.4, 0, 0, -t * 0.4, 16);
  tail.addColorStop(0, 'rgba(255,50,60,.75)');
  tail.addColorStop(1, 'rgba(255,50,60,0)');
  ctx.fillStyle = tail;
  ctx.fillRect(-16, -t * 0.4 - 16, 32, 32);
}

/** One car, nose pointing right, wheels on y = 0. A wrecked car has no lights. */
export function drawCar(ctx, car, dark, wrecked = false) {
  const {len: l, tall: t, paint, van} = car;
  if (!wrecked) carGlow(ctx, l, t, dark);

  ctx.fillStyle = paint;
  ctx.beginPath();
  roundBox(ctx, 0, -t * 0.62, l, t * 0.5, [4, 5, 3, 3]);
  ctx.fill();
  ctx.beginPath();
  if (van) roundBox(ctx, 1, -t * 1.15, l * 0.86, t * 0.7, [4, 9, 0, 0]);
  else {
    ctx.moveTo(l * 0.14, -t * 0.58);
    ctx.lineTo(l * 0.27, -t);
    ctx.lineTo(l * 0.62, -t);
    ctx.lineTo(l * 0.8, -t * 0.58);
  }
  ctx.fill();
  ctx.fillStyle = wrecked ? 'rgba(4,3,8,.8)' : 'rgba(190,205,240,.42)';
  ctx.beginPath();
  if (van) roundBox(ctx, l * 0.56, -t * 1.02, l * 0.24, t * 0.36, 2);
  else {
    ctx.moveTo(l * 0.22, -t * 0.62);
    ctx.lineTo(l * 0.31, -t * 0.91);
    ctx.lineTo(l * 0.6, -t * 0.91);
    ctx.lineTo(l * 0.73, -t * 0.62);
  }
  ctx.fill();
  ctx.fillStyle = wrecked ? '#2a2632' : '#fff3d0';
  ctx.fillRect(l - 3, -t * 0.46, 3, t * 0.16);
  ctx.fillStyle = wrecked ? '#3a1418' : '#ff3b47';
  ctx.fillRect(0, -t * 0.48, 2.5, t * 0.18);
  for (const wx of [l * 0.21, l * 0.79]) {
    ctx.fillStyle = '#050409';
    ctx.beginPath();
    ctx.arc(wx, -t * 0.13, t * 0.2, 0, 6.3);
    ctx.fill();
    ctx.fillStyle = '#6f6b80';
    ctx.beginPath();
    ctx.arc(wx, -t * 0.13, t * 0.08, 0, 6.3);
    ctx.fill();
  }
}

export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
