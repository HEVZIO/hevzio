import {Link} from 'react-router';
import {isOut} from '~/lib/drops.js';

/** Small moving picture for each drop. */
export function DropArt({kind}) {
  if (kind === 'clock') return <span className="art art-clock" aria-hidden="true">3<b>:</b>00</span>;
  if (kind === 'signal') return <span className="art art-signal" aria-hidden="true"><i /><i /><i /><i /></span>;
  return <span className="art art-moon" aria-hidden="true" />;
}

/** A drop on the home page. The whole card opens the drop, and its light follows the pointer. */
export function DropCard({drop}) {
  const follow = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--px', `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty('--py', `${e.clientY - box.top}px`);
  };
  return (
    <Link
      to={`/drops/${drop.slug}`}
      prefetch="intent"
      className={`chapter ${isOut(drop) ? 'live' : ''}`}
      style={{'--glow': drop.glow}}
      onPointerMove={follow}
    >
      <div className="ch-tag">
        {drop.tag}
        <DropArt kind={drop.art} />
      </div>
      <div className="ch-main">
        <h3>{drop.name}</h3>
        <p>{drop.body}</p>
      </div>
      <div className="ch-end">
        <span className="ch-status">{drop.status}</span>
        <svg className="ch-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>
      </div>
    </Link>
  );
}
