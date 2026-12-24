import {star} from './shapes.js';

const WORD = ['S', 'T', '★', 'R', 'F', 'A', 'U', 'L', 'T'];
const NOISE = '#%&$@+=?!<>/{}01X7ΔΞΛ§¥'.split('');
const CELL = 74;
const W = 50;
const MID = 270;
const FONT = '800 40px "JetBrains Mono", ui-monospace, Menlo, monospace';

export function codeBreaker({score, lives, over}) {
  let level = 0;
  let at = 0;
  let points = 0;
  let left = 3;
  let flash = 0;
  let good = 0;
  let won = 0;
  let reels = [];

  const deal = () => {
    at = 0;
    reels = WORD.map((letter, i) => {
      const cells = Array.from({length: 6}, () => NOISE[Math.floor(Math.random() * NOISE.length)]);
      cells[Math.floor(Math.random() * 6)] = letter;
      return {cells, y: Math.random() * 6, v: (2.5 + i * 0.14 + level * 0.65) * (i % 2 ? -1 : 1), stopped: false};
    });
  };
  deal();

  const stop = () => {
    if (won || flash) return;
    const r = reels[at];
    const near = Math.round(r.y);
    if (r.cells[((near % 6) + 6) % 6] === WORD[at] && Math.abs(r.y - near) < 0.42) {
      r.y = near;
      r.stopped = true;
      good = 0.25;
      at += 1;
      score((points += 5));
      if (at === WORD.length) {
        won = 1.3;
        score((points += 20 + level * 10));
      }
    } else {
      flash = 0.35;
      lives(--left);
      if (!left) over();
    }
  };
  return {
    press: (name) => name === 'tap' && stop(),
    point: stop,
    step(dt) {
      flash = Math.max(0, flash - dt);
      good = Math.max(0, good - dt);
      if (won) {
        won = Math.max(0, won - dt);
        if (!won) {
          level += 1;
          deal();
        }
        return;
      }
      reels.forEach((r) => {
        if (!r.stopped) r.y += r.v * dt;
      });
    },
    draw(g) {
      const x0 = 240 - (W * WORD.length) / 2;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.font = '500 17px "JetBrains Mono", ui-monospace, Menlo, monospace';
      g.fillText(won ? 'cracked. next lock.' : `lock ${level + 1}`, 240, 48);
      const glyph = (c, x, y, k = 1) => {
        if (c === '★') {
          star(g, x, y, 22 * k);
          g.fill();
        } else {
          g.font = FONT.replace('40px', `${40 * k}px`);
          g.fillText(c, x, y + 3 * k);
        }
      };
      WORD.forEach((c, i) => {
        g.fillStyle = i < at ? '#fff' : i === at ? '#fff' : 'rgba(255,255,255,.3)';
        glyph(c, x0 + W * i + W / 2, 98, 0.62);
        if (i === at) g.fillRect(x0 + W * i + 10, 120, W - 20, 3);
      });
      g.save();
      g.beginPath();
      g.rect(0, MID - CELL * 1.5, 480, CELL * 3);
      g.clip();
      reels.forEach((r, i) => {
        const x = x0 + W * i + W / 2;
        const base = Math.round(r.y);
        for (let k = -2; k <= 2; k++) {
          const y = MID + (base + k - r.y) * CELL;
          const near = Math.max(0, 1 - Math.abs(y - MID) / (CELL * 1.6));
          if (r.stopped && k) continue;
          g.fillStyle = `rgba(255,255,255,${r.stopped ? 1 : near * (i === at ? 0.95 : 0.38)})`;
          glyph(r.cells[(((base + k) % 6) + 6) % 6], x, y);
        }
      });
      g.restore();
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(255,255,255,.3)';
      g.strokeRect(x0 - 6, MID - CELL / 2, W * WORD.length + 12, CELL);
      if (at < WORD.length) {
        g.strokeStyle = '#fff';
        g.lineWidth = 5;
        const shake = flash ? Math.sin(flash * 90) * 6 : 0;
        g.strokeRect(x0 + W * at + 1 + shake, MID - CELL / 2 - 5, W - 2, CELL + 10);
      }
      if (won || good || flash) {
        g.fillStyle = `rgba(255,255,255,${won ? won * 0.25 : good ? good * 0.6 : 0.12})`;
        g.fillRect(0, MID - CELL / 2, 480, CELL);
      }
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.font = '500 17px "JetBrains Mono", ui-monospace, Menlo, monospace';
      g.fillText(flash ? 'wrong key' : 'stop it on the letter above', 240, 432);
    },
  };
}
