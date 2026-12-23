import {seeded, skyAt} from './cityArt.js';
import {near, project} from './cityGL.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const light = (c, k) => {
  const l = c.map((v) => (v / 255) ** 2.2 * k);
  const grey = l[0] * 0.3 + l[1] * 0.55 + l[2] * 0.15;
  return l.map((v) => v + (grey - v) * 0.42);
};

/** What the sky and the street lamps do at a minute of the night (0 is 8 PM, 600 is 6 AM). */
export function lightAt(minute) {
  const [top, low] = skyAt(minute);
  const dark = clamp(minute / 170) * clamp((600 - minute) / 90);
  const t = light(top, 0.75).map((v, i) => v + [0.003, 0.002, 0.004][i]);
  const l = light(low, 0.85);
  // Below a city the sky never goes fully black.
  const glow = [0.052, 0.034, 0.062];
  return {
    uTop: t,
    uLow: l.map((v, i) => v + glow[i] * (0.5 + 0.5 * dark)),
    uAmb: l.map((v, i) => 0.16 + v * 1.5 + [0, 0.015, 0.06][i]),
    uHaze: l.map((v, i) => v * 0.62 + [0.052, 0.030, 0.046][i]),
    uCloud: l.map((v, i) => v * 1.05 + [0.050, 0.036, 0.058][i]),
    uStars: dark ** 1.5 * 0.85,
    uStreet: 1 - 0.55 * clamp((minute - 545) / 50),
  };
}

const LANES = [{x: 1.75, away: true}, {x: 5.2, away: true}, {x: -1.75}, {x: -5.2}];
const START = 50;
const LENGTH = 470;

/** Traffic: cars rendered in 3D, driving down the avenue with their lights on. */
export function makeTraffic(seed = 9) {
  const rand = seeded(seed);
  const cars = LANES.flatMap((lane, l) => {
    const speed = 9 + rand() * 4;
    return Array.from({length: 7}, (_, i) => ({
      ...lane, speed, y: START + ((i + 0.15 + rand() * 0.6) / 7) * LENGTH, look: Math.floor(rand() * 6), needs: (i * 4 + ((l * 7) % 4) + 0.5) / 28, on: null,
    }));
  });
  return (city, dt, busy, still) => {
    for (const c of cars) {
      if (c.on === null || still) c.on = busy > c.needs;
      c.y += (c.away ? 1 : -1) * c.speed * dt;
      const gone = c.away ? c.y > START + LENGTH : c.y < START;
      if (gone) {
        c.y += (c.away ? -1 : 1) * LENGTH;
        // Cars only join or leave the street at its ends.
        c.on = busy > c.needs;
      }
    }
    const seen = cars.filter((c) => c.on).sort((a, b) => b.y - a.y);
    const pools = [];
    const bodies = [];
    const lamps = [];
    for (const c of seen) {
      const at = project(c.x, c.y, 0.75);
      const edge = clamp((START + LENGTH - c.y) / 90) * clamp((c.y - START) / 6);
      const row = (c.away ? 0 : 3) + (at.deep < 98 ? 0 : at.deep < 175 ? 1 : 2);
      const cell = [c.look / 6, 1 - (row + 1) / 6];
      const d = near(at.deep) + 0.02;
      bodies.push({u: at.u, v: at.v, w: 4 * at.m, h: 4 * at.m, a: [...cell, ...cell], b: [0, edge, d, 1]});
      const ground = project(c.x, c.y - 1.5, 0);
      if (c.away) {
        const ahead = project(c.x, c.y + 8, 0);
        pools.push({u: ahead.u, v: ahead.v, w: 7 * at.m, h: 3.4 * at.m, a: [1, 0.8, 0.5, 0.32 * edge], b: [0, 0, d + 0.02, 0]});
        pools.push({u: ground.u, v: ground.v - 0.6 * at.m, w: 3.4 * at.m, h: 3.2 * at.m, a: [1, 0.05, 0.03, 0.42 * edge], b: [0, 0, d + 0.05, 0]});
      } else {
        const front = project(c.x, c.y - 10, 0);
        pools.push({u: front.u, v: front.v, w: 6.5 * at.m, h: 4.6 * at.m, a: [1, 0.84, 0.6, 0.55 * edge], b: [0, 0, d + 0.06, 0]});
        pools.push({u: ground.u, v: ground.v - 2.4 * at.m, w: 2.2 * at.m, h: 7 * at.m, a: [1, 0.86, 0.66, 0.38 * edge], b: [0, 0, d + 0.06, 0]});
      }
      for (const side of [-0.67, 0.67]) {
        const p = project(c.x + side, c.y + -2.3, 0.84);
        const big = (c.away ? 1.5 : 3.1) * p.m + 0.0016;
        lamps.push({u: p.u, v: p.v, w: big, h: big, a: c.away ? [1, 0.07, 0.05, 0.75 * edge] : [1, 0.88, 0.68, 0.62 * edge], b: [c.away ? 0.6 : 1.4 * edge, 0, d + 0.05, 0]});
      }
    }
    city.sprites(1, pools, {soft: 0.05});
    city.sprites(0, bodies, {sheet: 'cars', cell: [1 / 6, 1 / 6], soft: 0.03});
    city.sprites(1, lamps, {soft: 0.05});
  };
}
