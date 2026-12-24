// Shared by the Starfault city scenes: sky colors through the night, and repeatable randomness.

const SKY = [
  [0, [44, 32, 74], [150, 92, 128]],
  [120, [18, 16, 40], [58, 46, 92]],
  [300, [8, 8, 20], [26, 23, 52]],
  [450, [6, 6, 15], [20, 18, 42]],
  [540, [22, 24, 56], [92, 76, 122]],
  [600, [70, 82, 132], [240, 164, 140]],
];

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export function skyAt(m) {
  let i = 0;
  while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++;
  const [m0, top0, low0] = SKY[i];
  const [m1, top1, low1] = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
  return [mix(top0, top1, t), mix(low0, low1, t)];
}

export function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
