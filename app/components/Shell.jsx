import {createContext, Suspense, useContext, useEffect, useRef, useState} from 'react';
import {Await, Link, useRouteLoaderData} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import ClickSpark from '~/components/rb/ClickSpark.jsx';
import {BagButton} from '~/components/live/BagButton.jsx';
import {NightClock} from '~/components/live/NightClock.jsx';
import {useTouchLife} from '~/components/live/useTouchLife.js';

// Photos bundled with the site, used when a colorway has no image in Shopify yet.
export const LOCAL_IMAGES = {
  'Midnight Navy': '/img/midnight_navy.jpg',
  'Deep Purple': '/img/deep_purple.jpg',
  'Washed Black': '/img/washed_black.jpg',
  'Storm Charcoal': '/img/charcoal.jpg',
  Burgundy: '/img/burgundy.jpg',
  'Forest Sage': '/img/forest_sage.jpg',
};

const BagContext = createContext({openBag: () => {}});
export const useBag = () => useContext(BagContext);

/** Shared frame for every page: nav, click sparks, bag drawer and footer. */
export function Shell({children}) {
  const root = useRouteLoaderData('root');
  const [open, setOpen] = useState(false);
  useTouchLife();
  // After "Add to bag" the panel waits for the bag icon to catch its star, then opens.
  const adding = useRef(null);
  const openAfterAdd = () => {
    clearTimeout(adding.current);
    adding.current = setTimeout(() => {
      adding.current = null;
      setOpen(true);
    }, 3000);
  };
  const caught = () => {
    if (!adding.current) return;
    clearTimeout(adding.current);
    adding.current = setTimeout(() => {
      adding.current = null;
      setOpen(true);
    }, 1000);
  };
  useEffect(() => () => clearTimeout(adding.current), []);

  useEffect(() => {
    if (location.hash === '#bag') setOpen(true);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <BagContext.Provider value={{openBag: openAfterAdd}}>
      <ClickSpark sparkColor={['#fff4dc', '#ffffff', '#ffc98a']} shape="streak" sparkSize={9} sparkRadius={34} sparkCount={11}>
        <header className="nav">
          <Link to="/" className="logo">HEVZIO</Link>
          <nav className="links">
            <Link to="/#story">Story</Link>
            <Link to="/#chapters">Drops</Link>
            <Link to="/shop">Shop</Link>
          </nav>
          <NightClock />
          <Suspense fallback={<BagButton onOpen={() => setOpen(true)} />}>
            <Await resolve={root?.cart}>
              {(cart) => <BagButton count={cart?.totalQuantity ?? 0} onOpen={() => setOpen(true)} onCaught={caught} />}
            </Await>
          </Suspense>
        </header>

        {children}

        <footer className="foot">
          <div className="wrap fgrid">
            <Link to="/" className="logo">HEVZIO</Link>
            <nav><Link to="/#story">Story</Link><Link to="/#chapters">Drops</Link><Link to="/shop">Shop</Link></nav>
            <p>© {new Date().getFullYear()} HEVZIO. Offline on purpose.</p>
          </div>
        </footer>

        <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
        <aside className={`drawer ${open ? 'show' : ''}`} aria-hidden={!open} aria-label="Your bag">
          <div className="dhead">
            <h2>Your bag</h2>
            <button className="x" onClick={() => setOpen(false)} aria-label="Close bag">×</button>
          </div>
          <Suspense fallback={<p className="empty">Loading your bag…</p>}>
            <Await resolve={root?.cart}>{(cart) => <Bag cart={cart} />}</Await>
          </Suspense>
        </aside>
      </ClickSpark>
    </BagContext.Provider>
  );
}

function Bag({cart}) {
  const lines = cart?.lines?.nodes ?? [];
  if (!lines.length) {
    return (
      <p className="empty">
        Nothing here yet. <Link to="/shop">Visit the shop</Link>.
      </p>
    );
  }
  return (
    <>
      <ul className="lines">
        {lines.map((line) => {
          const m = line.merchandise;
          const color = m.selectedOptions.find((o) => o.name === 'Color')?.value;
          const details = m.selectedOptions
            .filter((o) => o.name !== 'Color' && o.value !== 'Default Title')
            .map((o) => o.value)
            .join(' · ');
          return (
            <li key={line.id}>
              <img src={m.image?.url ?? LOCAL_IMAGES[color] ?? ''} alt="" />
              <div>
                <b>{m.product.title}</b>
                <span>
                  {[color, details].filter(Boolean).join(' · ')}
                  {' · '}
                  <Money data={m.price} />
                </span>
                <div className="q">
                  <CartForm route="/cart" action={line.quantity > 1 ? CartForm.ACTIONS.LinesUpdate : CartForm.ACTIONS.LinesRemove} inputs={line.quantity > 1 ? {lines: [{id: line.id, quantity: line.quantity - 1}]} : {lineIds: [line.id]}}>
                    <button type="submit" aria-label="Remove one">−</button>
                  </CartForm>
                  <span>{line.quantity}</span>
                  <CartForm route="/cart" action={CartForm.ACTIONS.LinesUpdate} inputs={{lines: [{id: line.id, quantity: line.quantity + 1}]}}>
                    <button type="submit" aria-label="Add one">+</button>
                  </CartForm>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="dfoot">
        <div className="sub"><span>Subtotal</span><b><Money data={cart.cost.subtotalAmount} /></b></div>
        <a className="add wide linkbtn" href={cart.checkoutUrl}>Checkout</a>
      </div>
    </>
  );
}
