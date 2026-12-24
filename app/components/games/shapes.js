/** The five-point star from the wordmark, as a path ready to fill. */
export function star(g, x, y, r, turn = 0.33) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.48 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}

/** The same scattered night sky every time: `n` stars above `low`. */
export function sky(g, n, low) {
  g.fillStyle = 'rgba(255,255,255,.65)';
  for (let i = 1; i <= n; i++) {
    const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = Math.abs(Math.sin(i * 78.233) * 24634.6345) % 1;
    const s = i % 6 ? 1.3 : 2.4;
    g.fillRect(x * 480, y * low, s, s);
  }
}
