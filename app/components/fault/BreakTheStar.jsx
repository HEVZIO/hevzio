import {useCallback, useEffect, useRef, useState} from 'react';
import {makeSound} from './sound.js';

const NAMES = ['Chrome', 'Concrete', 'Obsidian', 'Washed denim', 'Ice', 'Rust', 'Porcelain', 'Magma', 'Oil', 'Dead channel', 'Gold', 'Starfault'];
const KEY = 'starfault-broken';
const load = () => {
  try {
    const it = JSON.parse(localStorage.getItem(KEY));
    return {broken: (it?.broken ?? []).filter((i) => NAMES[i]), pieces: Number(it?.pieces) || 0};
  } catch {
    return {broken: [], pieces: 0};
  }
};
const nextOf = (broken, after = -1) => {
  for (let i = 1; i <= NAMES.length; i++) {
    const n = (after + i + NAMES.length) % NAMES.length;
    if (!broken.includes(n)) return n;
  }
  return (after + 1) % NAMES.length;
};

/** Twelve stars made of twelve things. Hold one until it breaks, then pull the pieces in. What you broke is remembered. */
export function BreakTheStar() {
  const canvas = useRef(null);
  const box = useRef(null);
  const it = useRef(null);
  const sound = useRef(null);
  const save = useRef({broken: [], pieces: 0});
  const [seen, setSeen] = useState({broken: [], pieces: 0});
  const [star, setStar] = useState({index: 0, name: NAMES[0], hits: 1});
  // loading, ready (hold it), cracked (again), loose (pull them in), plain (this browser can't draw it)
  const [mode, setMode] = useState('loading');
  const [stress, setStress] = useState(0);
  const [shout, setShout] = useState(null);
  const [loud, setLoud] = useState(false);

  const keep = useCallback((change) => {
    save.current = {...save.current, ...change};
    setSeen(save.current);
    try {
      localStorage.setItem(KEY, JSON.stringify(save.current));
    } catch {
      // Private windows may refuse. It then lasts for this visit only.
    }
  }, []);

  useEffect(() => {
    let gone = false;
    let begun = false;
    let raf = 0;
    let last = 0;
    let visible = false;
    save.current = load();
    setSeen(save.current);
    const yell = (text) => setShout({text, id: Math.random()});

    const tell = (e) => {
      if (e.type === 'star') {
        setStar({index: e.index, name: e.name, hits: e.hits});
        setMode('forming');
      } else if (e.type === 'ready') setMode('ready');
      else if (e.type === 'stress') setStress(e.value);
      else if (e.type === 'weak') yell('Weak spot');
      else if (e.type === 'crack') {
        setMode('cracked');
        yell(e.left === 1 ? 'One more' : `${e.left} more`);
      } else if (e.type === 'burst') {
        setMode('loose');
        const fresh = !save.current.broken.includes(e.index);
        const broken = fresh ? [...save.current.broken, e.index] : save.current.broken;
        if (fresh) keep({broken});
        yell(fresh && broken.length === NAMES.length ? 'All twelve' : e.clean ? 'Clean break' : 'Broken');
      } else if (e.type === 'took') {
        keep({pieces: save.current.pieces + e.n});
        if (e.combo && e.combo % 10 < e.n) yell(`${e.combo} in a row`);
      } else if (e.type === 'cleared' && e.all) yell('Got them all');
      else if (e.type === 'next') return nextOf(save.current.broken, e.index);
      return undefined;
    };
    const tick = (now) => {
      raf = 0;
      if (!it.current || gone) return;
      it.current.frame(last ? (now - last) / 1000 : 0.016);
      last = now;
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const run = () => {
      last = 0;
      if (!raf && visible && !document.hidden && it.current) raf = requestAnimationFrame(tick);
    };
    const begin = async () => {
      if (begun || import.meta.env.SSR) return;
      begun = true;
      try {
        const {createFault} = await import('./engine.js');
        if (gone) return;
        sound.current ??= makeSound();
        it.current = createFault(canvas.current, {
          sound: sound.current,
          tell,
          still: matchMedia('(prefers-reduced-motion: reduce)').matches,
          start: nextOf(save.current.broken),
        });
        run();
      } catch (error) {
        console.warn(error);
        if (!gone) setMode('plain');
      }
    };
    // The 3D part is only downloaded once someone gets close to it.
    const near = new IntersectionObserver(([e]) => e.isIntersecting && begin(), {rootMargin: '900px'});
    const on = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      document.documentElement.classList.toggle('flt-seen', e.intersectionRatio > 0.4);
      if (!visible) it.current?.release();
      run();
    }, {threshold: [0, 0.4, 0.6]});
    near.observe(box.current);
    on.observe(box.current);
    const fit = new ResizeObserver(() => it.current?.resize());
    fit.observe(canvas.current);
    document.addEventListener('visibilitychange', run);
    const lost = (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      it.current?.destroy();
      it.current = null;
      setMode('loading');
    };
    // Phones take graphics memory back when another app is opened. Build the star again once it is returned.
    const found = () => {
      begun = false;
      begin();
    };
    const el = canvas.current;
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', found);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('flt-seen');
      near.disconnect();
      on.disconnect();
      fit.disconnect();
      document.removeEventListener('visibilitychange', run);
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', found);
      it.current?.destroy();
      it.current = null;
      sound.current?.close();
      sound.current = null;
    };
  }, [keep]);

  const place = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    it.current?.point(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  const flip = () => {
    sound.current ??= makeSound();
    sound.current.on(!loud);
    setLoud(!loud);
  };
  const all = seen.broken.length === NAMES.length;
  const hint = {loading: 'Loading', forming: '', ready: star.hits > 1 ? `Press and hold. This one takes ${star.hits} hits.` : 'Press and hold until it breaks', cracked: 'Keep going', loose: 'Hold to pull the pieces in', plain: 'Your browser can’t draw this one. Try it on another phone or computer.'}[mode];

  return (
    <section className={`flt ${mode}`} ref={box} aria-label="Break the star">
      <h2 className="sr">Break the star</h2>
      <canvas ref={canvas} className="flt-canvas" aria-hidden="true" />
      {mode === 'plain' && <span className="flt-still" aria-hidden="true" />}
      <button
        type="button"
        className="flt-hit"
        aria-label={`${star.name} star. Hold to break it, then hold again to collect the pieces.`}
        disabled={mode === 'loading' || mode === 'plain'}
        onPointerDown={(e) => {
          if (e.button) return;
          place(e);
          e.currentTarget.setPointerCapture(e.pointerId);
          it.current?.press();
        }}
        onPointerMove={place}
        onPointerUp={(e) => {
          it.current?.release();
          if (e.pointerType !== 'mouse') it.current?.leave();
        }}
        onPointerCancel={() => { it.current?.release(); it.current?.leave(); }}
        onPointerLeave={() => it.current?.leave()}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault();
          if (e.repeat) return;
          it.current?.point(0, 0);
          it.current?.press(true);
        }}
        onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && it.current?.release()}
        onBlur={() => it.current?.release()}
      />
      <div className="flt-top">
        <p><b>{seen.pieces.toLocaleString('en-US')}</b> pieces</p>
        <button type="button" className="flt-sound" aria-pressed={loud} onClick={flip}>{loud ? 'Sound on' : 'Sound off'}</button>
      </div>
      {shout && <p key={shout.id} className="flt-shout" aria-hidden="true">{shout.text}</p>}
      <div className="flt-low">
        <div className="flt-name">
          <strong>{star.name}</strong>
          <span role="status">{hint}</span>
          <i aria-hidden="true"><i style={{transform: `scaleX(${stress})`}} /></i>
        </div>
        <div className="flt-tray" role="group" aria-label={`${seen.broken.length} of ${NAMES.length} broken`}>
          {NAMES.map((name, i) => {
            const done = seen.broken.includes(i);
            return (
              <button key={name} type="button" className={`${done ? 'done' : ''} ${i === star.index ? 'now' : ''}`} disabled={!done && !all} aria-label={done ? `Break ${name} again` : `Star ${i + 1}, not broken yet`} title={done ? name : undefined} onClick={() => it.current?.go(i)}><i /></button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
