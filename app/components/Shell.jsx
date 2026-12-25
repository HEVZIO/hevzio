import {createContext, Suspense, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {Await, Link, useFetcher, useLocation, useRouteLoaderData} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import ClickSpark from '~/components/rb/ClickSpark.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {BagButton} from '~/components/live/BagButton.jsx';
import {NightClock} from '~/components/live/NightClock.jsx';
import {CookieBanner, openCookieSettings} from '~/components/site/CookieBanner.jsx';
import {Mark} from '~/components/site/Mark.jsx';
import {Icon} from '~/components/site/Icons.jsx';
import {SearchPanel} from '~/components/site/Search.jsx';
import {BackToTop, ConfirmModal, ProgressBars, ThemeToggle, ToastProvider, useToast} from '~/components/site/ui.jsx';
import {LightString} from '~/components/christmas/LightString.jsx';
import {TreeLine} from '~/components/christmas/TreeLine.jsx';
import {isChristmas} from '~/lib/christmas.js';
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

const BagContext = createContext({openBag: () => {}, stopBag: () => {}});
export const useBag = () => useContext(BagContext);

const PAGES = [['/#story', 'Story'], ['/#chapters', 'Drops'], ['/shop', 'Shop'], ['/arcade', 'Games'], ['/faq', 'Questions']];

/** Shared frame for every page: nav, search, click sparks, bag drawer, cookie choice and footer. */
export function Shell({children}) {
  const root = useRouteLoaderData('root');
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [down, setDown] = useState(false);
  const {pathname, hash} = useLocation();
  useEffect(() => setMenu(false), [pathname, hash]);
  useEffect(() => {
    const on = () => setDown(scrollY > 40);
    on();
    addEventListener('scroll', on, {passive: true});
    return () => removeEventListener('scroll', on);
  }, []);
  useTouchLife();
  // After "Add to bag" the panel waits for the bag icon to catch its star, then opens.
  const adding = useRef(null);
  const stopBag = useCallback(() => {
    clearTimeout(adding.current);
    adding.current = null;
  }, []);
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
    const onKey = (e) => {
      // A window on top of the bag closes first.
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      setOpen(false);
      setMenu(false);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <ToastProvider>
    <BagContext.Provider value={{openBag: openAfterAdd, stopBag}}>
      <ClickSpark sparkColor={['#111113', '#8a8a8e', '#ffffff']} shape="streak" sparkSize={9} sparkRadius={34} sparkCount={11}>
        <a className="skip" href="#main">Skip to content</a>
        <ProgressBars />
        <header className={`nav ${down ? 'down' : ''}`}>
          <Link to="/" className="logo"><Mark /></Link>
          <nav className="links" aria-label="Main">
            {PAGES.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}
            <Link to="/contact" className="contact-btn">Contact</Link>
          </nav>
          <NightClock />
          <button type="button" className="icon-btn" onClick={() => setSearching(true)} aria-label="Search"><Icon name="search" /></button>
          <ThemeToggle />
          <Suspense fallback={<BagButton onOpen={() => setOpen(true)} />}>
            <Await resolve={root?.cart}>
              {(cart) => <BagButton count={cart?.totalQuantity ?? 0} onOpen={() => setOpen(true)} onCaught={caught} />}
            </Await>
          </Suspense>
          <button type="button" className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Close menu' : 'Open menu'}><Icon name={menu ? 'close' : 'menu'} /></button>
          {isChristmas() && !menu && <LightString />}
        </header>
        <nav id="menu" className={`menu ${menu ? 'show' : ''}`} aria-label="Menu" inert={menu ? undefined : ''}>
          {PAGES.map(([to, name]) => <Link key={to} to={to} onClick={() => setMenu(false)}>{name}</Link>)}
          <Link to="/contact" onClick={() => setMenu(false)}>Contact</Link>
          <ThemeToggle withLabel />
        </nav>
        <SearchPanel open={searching} onClose={() => setSearching(false)} />

        <main id="main" tabIndex={-1}>{children}</main>

        {isChristmas() && <TreeLine />}
        <footer className="foot backed">
          <Backdrop kind="signal" />
          <div className="wrap fgrid">
            <Link to="/" className="logo"><Mark /></Link>
            <nav aria-label="Footer">
              {PAGES.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}
              <Link to="/contact">Contact</Link>
              <Link to="/policies/privacy-policy">Privacy</Link>
              <button type="button" onClick={openCookieSettings}>Cookies</button>
            </nav>
            <p>© {new Date().getFullYear()} Starfault</p>
          </div>
        </footer>

        <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
        <aside className={`drawer ${open ? 'show' : ''}`} aria-hidden={!open} inert={open ? undefined : ''} aria-label="Your bag">
          <div className="dhead">
            <h2>Your bag</h2>
            <button className="x" onClick={() => setOpen(false)} aria-label="Close bag">×</button>
          </div>
          <Suspense fallback={<div className="bones pad" role="status" aria-label="Loading your bag"><i /><i /></div>}>
            <Await resolve={root?.cart}>{(cart) => <Bag cart={cart} />}</Await>
          </Suspense>
        </aside>
        <BackToTop />
        <CookieBanner />
      </ClickSpark>
    </BagContext.Provider>
    </ToastProvider>
  );
}

/** Fewer or more of one item. Going below one asks first, since that removes it. */
function Quantity({line}) {
  const fetcher = useFetcher();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const told = useRef(null);
  const busy = fetcher.state !== 'idle';
  const title = line.merchandise.product.title;
  useEffect(() => {
    if (busy || !fetcher.data || told.current === fetcher.data) return;
    told.current = fetcher.data;
    if (fetcher.data.errors?.length) toast('Your bag didn’t change. Try that again in a moment.', 'error');
  }, [busy, fetcher.data, toast]);
  const change = (action, inputs) =>
    fetcher.submit({[CartForm.INPUT_NAME]: JSON.stringify({action, inputs})}, {method: 'post', action: '/cart'});
  const setTo = (quantity) => change(CartForm.ACTIONS.LinesUpdate, {lines: [{id: line.id, quantity}]});
  const remove = () => {
    setAsking(false);
    change(CartForm.ACTIONS.LinesRemove, {lineIds: [line.id]});
  };
  return (
    <div className="q" aria-busy={busy}>
      <button type="button" disabled={busy} aria-label={line.quantity > 1 ? 'One less' : `Remove ${title}`} onClick={() => (line.quantity > 1 ? setTo(line.quantity - 1) : setAsking(true))}>−</button>
      <span>{busy ? <span className="spin" aria-label="Updating" /> : line.quantity}</span>
      <button type="button" disabled={busy} aria-label="One more" onClick={() => setTo(line.quantity + 1)}>+</button>
      <button type="button" className="textbtn" disabled={busy} onClick={() => setAsking(true)}>Remove</button>
      <ConfirmModal
        open={asking}
        title="Take this out of your bag?"
        body={`${title} will be removed. You can add it again from the shop.`}
        yes="Remove it"
        onYes={remove}
        onNo={() => setAsking(false)}
      />
    </div>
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
              {m.image?.url || LOCAL_IMAGES[color] ? <img src={m.image?.url ?? LOCAL_IMAGES[color]} alt="" /> : <span className="found-gap" />}
              <div>
                <b>{m.product.title}</b>
                <span>
                  {[color, details].filter(Boolean).join(' · ')}
                  {' · '}
                  <Money data={m.price} />
                </span>
                <Quantity line={line} />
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
