import {useCallback, useEffect, useRef, useState} from 'react';
import {nightDrive} from './nightDrive.js';
import {codeBreaker} from './codeBreaker.js';
import {lightsOut} from './lightsOut.js';

export const SIZE = 480;
const GAMES = [
  {id: 'drive', name: 'Night Drive', make: nightDrive, line: 'Last ride home. Dodge the traffic, grab the stars.', how: 'Arrow keys, or tap the left or right side.'},
  {id: 'code', name: 'Code Breaker', make: codeBreaker, line: 'Stop every reel on the right letter to crack the word.', how: 'Space bar, or tap to stop a reel.'},
  {id: 'lights', name: 'Lights Out', make: lightsOut, line: 'Put the city to sleep. Leave the star window on.', how: 'Tap lit windows, or use arrow keys and space.'},
];
const KEYS = {ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'tap', Enter: 'tap'};

const best = (id) => {
  try {
    return Number(localStorage.getItem(`stunna-best-${id}`)) || 0;
  } catch {
    return 0;
  }
};

/**
 * One game on screen. Each game is `make(tools)` returning {step(dt), draw(g), press(name), point(x, y)},
 * drawn on a 480 by 480 board. `tools.score(n)`, `tools.lives(n)` and `tools.over()` report back.
 */
function Cabinet({game}) {
  const ref = useRef(null);
  const run = useRef(null);
  const [state, setState] = useState('ready');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [top, setTop] = useState(0);
  const [record, setRecord] = useState(false);

  useEffect(() => setTop(best(game.id)), [game.id]);

  const paint = useCallback((it) => {
    const canvas = ref.current;
    if (!canvas) return;
    const px = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2), 1200)) || SIZE;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    const g = canvas.getContext('2d');
    g.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
    g.fillStyle = '#0c0c0e';
    g.fillRect(0, 0, SIZE, SIZE);
    it.draw(g);
  }, []);

  // A still of the game before it starts.
  useEffect(() => {
    const it = game.make({score() {}, lives() {}, over() {}});
    for (let i = 0; i < 150; i++) it.step(1 / 60, true);
    paint(it);
    const again = () => !run.current && paint(it);
    addEventListener('resize', again);
    document.fonts?.ready.then(again);
    return () => removeEventListener('resize', again);
  }, [game, paint]);

  const start = () => {
    let total = 0;
    setScore(0);
    setLives(3);
    setRecord(false);
    setState('playing');
    ref.current.focus({preventScroll: true});
    run.current = game.make({
      score: (n) => setScore((total = n)),
      lives: setLives,
      over: () => {
        run.current = null;
        setState('over');
        if (total <= best(game.id)) return;
        setTop(total);
        setRecord(true);
        try {
          localStorage.setItem(`stunna-best-${game.id}`, total);
        } catch {
          // Private windows may refuse. The best score then lasts for this visit only.
        }
      },
    });
  };

  useEffect(() => {
    if (state !== 'playing') return undefined;
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      const it = run.current;
      if (!it) return;
      // Coming back to the tab picks up where it stopped instead of jumping ahead.
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      it.step(dt);
      paint(it);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const key = (e) => {
      const name = KEYS[e.key];
      if (!name || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|BUTTON|A)$/.test(document.activeElement?.tagName)) return;
      e.preventDefault();
      if (!e.repeat) run.current?.press(name);
    };
    addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', key);
    };
  }, [state, paint]);
  useEffect(() => () => {
    run.current = null;
  }, []);

  const point = (e) => {
    if (state !== 'playing') return;
    e.preventDefault();
    const box = ref.current.getBoundingClientRect();
    run.current?.point(((e.clientX - box.left) / box.width) * SIZE, ((e.clientY - box.top) / box.height) * SIZE);
  };

  return (
    <div className="arc-play">
      <div className="arc-hud">
        <span>Score <b>{score}</b></span>
        <span aria-label={`${lives} lives left`}>{[0, 1, 2].map((i) => <i key={i} className={`arc-life ${i < lives ? '' : 'gone'}`} />)}</span>
        <span>Best <b>{top}</b></span>
      </div>
      <div className="arc-screen">
        <canvas ref={ref} tabIndex={state === 'playing' ? 0 : -1} className={state === 'playing' ? 'on' : ''} onPointerDown={point} role="img" aria-label={`${game.name}. ${game.how}`} />
        {state !== 'playing' && (
          <div className="arc-card">
            <h3>{state === 'over' ? (record ? 'New best' : 'Game over') : game.name}</h3>
            <p>{state === 'over' ? `You scored ${score}.` : game.line}</p>
            <button type="button" className="arc-btn" onClick={start}>{state === 'over' ? 'Play again' : 'Play'}</button>
            <small>{game.how}</small>
          </div>
        )}
      </div>
    </div>
  );
}

/** Three small games made for the brand. Best scores stay on the visitor's own device. */
export function Arcade() {
  const [at, setAt] = useState(0);
  return (
    <div className="arc">
      <div className="arc-list" role="group" aria-label="Choose a game">
        {GAMES.map((g, i) => (
          <button key={g.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            <b>{g.name}</b>
            <span>{g.line}</span>
          </button>
        ))}
      </div>
      <Cabinet key={GAMES[at].id} game={GAMES[at]} />
    </div>
  );
}
