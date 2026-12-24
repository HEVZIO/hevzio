import {useEffect, useRef, useState} from 'react';
import {Link, useFetcher, useNavigate} from 'react-router';
import {Money} from '@shopify/hydrogen';
import {Icon} from './Icons.jsx';

/** What a search found: clothes first, then drops, questions and pages. */
export function SearchResults({found, onPick}) {
  if (!found.products.length && !found.places.length) {
    return (
      <div className="state">
        <b>Nothing found for “{found.q}”.</b>
        <p>Try a shorter word, or <Link to="/shop" onClick={onPick}>look through the shop</Link>.</p>
      </div>
    );
  }
  return (
    <ul className="found">
      {found.products.map((p) => (
        <li key={p.id}>
          <Link to={`/products/${p.handle}`} onClick={onPick}>
            {p.featuredImage ? <img src={`${p.featuredImage.url}${p.featuredImage.url.includes('?') ? '&' : '?'}width=160`} alt="" /> : <span className="found-gap" />}
            <span><b>{p.title}</b><small><Money data={p.priceRange.minVariantPrice} as="span" /></small></span>
          </Link>
        </li>
      ))}
      {found.places.map((p) => (
        <li key={p.to + p.title}>
          <Link to={p.to} onClick={onPick}><span><b>{p.title}</b><small>{p.kind}</small></span></Link>
        </li>
      ))}
    </ul>
  );
}

export function SearchPanel({open, onClose}) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [q, setQ] = useState('');
  const fetcher = useFetcher({key: 'site-search'});
  const navigate = useNavigate();
  const load = useRef(fetcher.load);
  load.current = fetcher.load;

  useEffect(() => {
    const el = dialog.current;
    if (open && !el.open) {
      el.showModal();
      input.current?.select();
    }
    if (!open && el.open) el.close();
  }, [open]);

  // Wait for a pause in typing before asking the store.
  useEffect(() => {
    if (q.trim().length < 2) return undefined;
    const id = setTimeout(() => load.current(`/search?q=${encodeURIComponent(q.trim())}`), 220);
    return () => clearTimeout(id);
  }, [q]);

  const term = q.trim();
  const found = fetcher.data?.q === term ? fetcher.data : null;
  const outside = (e) => e.target === dialog.current && onClose();
  return (
    // Clicking the shaded area closes it; Escape does the same from the keyboard.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={dialog} className="search" aria-label="Search the site" onClose={onClose} onClick={outside}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!term) return;
          onClose();
          navigate(`/search?q=${encodeURIComponent(term)}`);
        }}
      >
        <Icon name="search" />
        <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clothes, drops, questions" aria-label="Search" autoComplete="off" enterKeyHint="search" maxLength={80} />
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search"><Icon name="close" /></button>
      </form>
      <div className="search-body" aria-live="polite">
        {term.length < 2 ? (
          <p className="note">Try “After Hours”, “tracking” or “shipping”.</p>
        ) : found ? (
          <SearchResults found={found} onPick={onClose} />
        ) : (
          <div className="bones" role="status" aria-label="Searching"><i /><i /><i /></div>
        )}
      </div>
    </dialog>
  );
}
