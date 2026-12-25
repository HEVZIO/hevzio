import {useEffect, useRef, useState} from 'react';

/** The real number of people in line, on a counter that rolls up to it. Shows nothing until the number is known. */
export function LineCount({count}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (count === null) return undefined;
    const start = from.current;
    if (start === count || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = count;
      setShown(count);
      return undefined;
    }
    let id = 0;
    const began = performance.now();
    const turn = (now) => {
      const t = Math.min(1, Math.max(0, (now - began) / 900));
      from.current = Math.round(start + (count - start) * (1 - (1 - t) ** 3));
      setShown(from.current);
      if (t < 1) id = requestAnimationFrame(turn);
    };
    id = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(id);
  }, [count]);

  if (count === null) return null;
  if (count === 0) return <div className="tm-count"><span>Nobody’s in line yet. First spot is open.</span></div>;
  return (
    <div className="tm-count">
      <span aria-hidden="true">{count === 1 ? 'person in line' : 'people in line'}</span>
      <b aria-hidden="true">{String(shown).padStart(4, '0').split('').map((d, i, all) => <i key={all.length - i}>{d}</i>)}</b>
      <span className="tm-count-read">{count} {count === 1 ? 'person' : 'people'} in line</span>
    </div>
  );
}
