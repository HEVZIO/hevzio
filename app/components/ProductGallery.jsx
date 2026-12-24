import {useEffect, useRef, useState} from 'react';
import {Icon} from '~/components/site/Icons.jsx';

const bare = (url) => url.split('?')[0];
/** Shopify makes any size on request, so phones never download a giant photo. */
const at = (url, width) => (url.includes('cdn.shopify.com') ? `${url}${url.includes('?') ? '&' : '?'}width=${width}` : url);
const set = (url) => (url.includes('cdn.shopify.com') ? [480, 800, 1200, 1800].map((w) => `${at(url, w)} ${w}w`).join(', ') : undefined);

/**
 * Every photo of a product in one strip: swipe it, use the arrows or tap a small photo. Tapping the big one fills the screen.
 * `focus` is the photo of the chosen color, and picking another color slides to it.
 */
export function ProductGallery({images, focus, title}) {
  const all = images.some((i) => focus && bare(i.url) === bare(focus)) || !focus ? images : [{url: focus}, ...images];
  const track = useRef(null);
  const zoom = useRef(null);
  const [now, setNow] = useState(0);
  const many = all.length > 1;

  const go = (i, smooth = true) => {
    const el = track.current;
    const to = (i + all.length) % all.length;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollTo({left: to * el.clientWidth, behavior: smooth && !calm ? 'smooth' : 'auto'});
    setNow(to);
  };
  const slide = useRef(go);
  slide.current = go;
  const first = useRef(true);
  useEffect(() => {
    const i = all.findIndex((x) => focus && bare(x.url) === bare(focus));
    if (i >= 0) slide.current(i, !first.current);
    first.current = false;
    // Only a new color moves the strip, not every redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  // The strip can be swiped, so where it rests decides which photo counts as current.
  useEffect(() => {
    const el = track.current;
    let id = 0;
    const settle = () => {
      clearTimeout(id);
      id = setTimeout(() => el.clientWidth && setNow(Math.round(el.scrollLeft / el.clientWidth)), 90);
    };
    el.addEventListener('scroll', settle, {passive: true});
    return () => {
      clearTimeout(id);
      el.removeEventListener('scroll', settle);
    };
  }, []);

  const keys = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(now + (e.key === 'ArrowRight' ? 1 : -1));
  };
  const name = (img, i) => img.altText || (many ? `${title}, photo ${i + 1} of ${all.length}` : title);
  if (!all.length) return <div className="gal gal-empty"><span className="mark" role="img" aria-label="Photo coming soon" /></div>;

  return (
    <div className={`gal ${many ? '' : 'solo'}`}>
      {many && (
        <div className="gal-thumbs">
          {all.map((img, i) => (
            <button key={img.url} type="button" className={i === now ? 'on' : ''} aria-current={i === now} aria-label={`Show photo ${i + 1}`} onClick={() => go(i)}>
              <img src={at(img.url, 200)} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="gal-stage">
        {/* The arrows and small photos do the same for people who can't swipe. */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div className="gal-track" ref={track} onKeyDown={keys}>
          {all.map((img, i) => (
            <button key={img.url} type="button" className="gal-slide" tabIndex={i === now ? 0 : -1} aria-label={`${name(img, i)}. Open full screen`} onClick={() => zoom.current.showModal()}>
              <img src={at(img.url, 1200)} srcSet={set(img.url)} sizes="(max-width: 900px) 100vw, 56vw" alt={name(img, i)} loading={i ? 'lazy' : 'eager'} />
            </button>
          ))}
        </div>
        {many && (
          <div className="gal-nav">
            <button type="button" onClick={() => go(now - 1)} aria-label="Previous photo"><Icon name="left" /></button>
            <span aria-live="polite">{now + 1} / {all.length}</span>
            <button type="button" onClick={() => go(now + 1)} aria-label="Next photo"><Icon name="right" /></button>
          </div>
        )}
      </div>
      <dialog ref={zoom} className="gal-zoom" aria-label={`${title}, full screen`} onKeyDown={keys}>
        <div className="gz-scroll"><img src={at(all[now]?.url ?? all[0].url, 2400)} alt={name(all[now] ?? all[0], now)} /></div>
        <button type="button" className="gz-close" onClick={() => zoom.current.close()} aria-label="Close full screen"><Icon name="close" /></button>
        {many && (
          <div className="gal-nav">
            <button type="button" onClick={() => go(now - 1, false)} aria-label="Previous photo"><Icon name="left" /></button>
            <span>{now + 1} / {all.length}</span>
            <button type="button" onClick={() => go(now + 1, false)} aria-label="Next photo"><Icon name="right" /></button>
          </div>
        )}
      </dialog>
    </div>
  );
}
