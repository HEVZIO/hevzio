import {Suspense, useEffect, useMemo, useState} from 'react';
import {Await, useLoaderData, useRouteLoaderData} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import Galaxy from '~/components/rb/Galaxy.jsx';
import TiltedCard from '~/components/rb/TiltedCard.jsx';
import ShinyText from '~/components/rb/ShinyText.jsx';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import ClickSpark from '~/components/rb/ClickSpark.jsx';
import StarBorder from '~/components/rb/StarBorder.jsx';
import CircularText from '~/components/rb/CircularText.jsx';
import DecryptedText from '~/components/rb/DecryptedText.jsx';
import Magnet from '~/components/rb/Magnet.jsx';
import siteStyles from '~/styles/site.css?url';

// The Shopify product this page sells. Change the handle to feature another product.
const PRODUCT_HANDLE = 'after-hours-hoodie';

// Photos bundled with the site, used for any colorway that has no image in Shopify yet.
const LOCAL_IMAGES = {
  'Midnight Navy': '/img/midnight_navy.jpg',
  'Deep Purple': '/img/deep_purple.jpg',
  'Washed Black': '/img/washed_black.jpg',
  'Storm Charcoal': '/img/charcoal.jpg',
  Burgundy: '/img/burgundy.jpg',
  'Forest Sage': '/img/forest_sage.jpg',
};
const SWATCHES = {
  'Midnight Navy': '#2c3a66',
  'Deep Purple': '#5b3f8a',
  'Washed Black': '#1e1e22',
  'Storm Charcoal': '#4a4a4e',
  Burgundy: '#6e2a33',
  'Forest Sage': '#3c5540',
};

export const links = () => [{rel: 'stylesheet', href: siteStyles}];

export const meta = () => [
  {title: 'HEVZIO | After Hours drop'},
  {
    name: 'description',
    content:
      'Cloud-wash hoodies with a sky full of quiet stars. Drop 01 from HEVZIO.',
  },
];

/**
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({context}) {
  try {
    const {product} = await context.storefront.query(PRODUCT_QUERY, {
      variables: {handle: PRODUCT_HANDLE},
      cache: context.storefront.CacheShort(),
    });
    return {product};
  } catch (error) {
    // Keep the page up even if Shopify can't be reached for a moment.
    console.error(error);
    return {product: null};
  }
}

const optionValue = (variant, name) =>
  variant.selectedOptions.find((o) => o.name === name)?.value;

export default function Home() {
  const {product} = useLoaderData();
  const root = useRouteLoaderData('root');
  const [open, setOpen] = useState(false);
  const [sizes, setSizes] = useState({});
  const [pick, setPick] = useState(null);

  const variants = product?.variants?.nodes ?? [];
  const colors = useMemo(() => {
    const opt = product?.options?.find((o) => o.name === 'Color');
    return (opt?.optionValues ?? []).map((v) => v.name);
  }, [product]);
  const sizeList = useMemo(() => {
    const opt = product?.options?.find((o) => o.name === 'Size');
    return (opt?.optionValues ?? []).map((v) => v.name);
  }, [product]);

  const imageFor = (color) => {
    const v = variants.find((x) => optionValue(x, 'Color') === color && x.image);
    return v?.image?.url ?? LOCAL_IMAGES[color] ?? product?.featuredImage?.url;
  };
  const variantFor = (color, size) =>
    variants.find(
      (x) => optionValue(x, 'Color') === color && optionValue(x, 'Size') === size,
    );
  const priceFor = (color) => variants.find((x) => optionValue(x, 'Color') === color)?.price;

  useEffect(() => {
    if (!pick && colors.length) setPick(colors[0]);
  }, [colors, pick]);

  useEffect(() => {
    if (location.hash === '#bag') setOpen(true);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const hero = colors[0];
  const featured = pick || hero;

  return (
    <ClickSpark sparkColor={['#c9b8ff', '#ffffff', '#8ea6bf']} shape="star" sparkSize={12} sparkRadius={26} sparkCount={7}>
      <header className="nav">
        <a href="#top" className="logo">HEVZIO</a>
        <nav className="links">
          <a href="#shop">Shop</a>
          <a href="#drop">The drop</a>
          <a href="#story">Story</a>
        </nav>
        <button className="bagbtn" onClick={() => setOpen(true)}>
          Bag{' '}
          <Suspense fallback={<span className="pill">0</span>}>
            <Await resolve={root?.cart}>
              {(cart) => <span className="pill">{cart?.totalQuantity ?? 0}</span>}
            </Await>
          </Suspense>
        </button>
      </header>

      <section className="hero" id="top">
        <div className="sky" aria-hidden="true">
          <Galaxy hueShift={250} saturation={0.35} density={1.1} glowIntensity={0.35} twinkleIntensity={0.5} starSpeed={0.3} rotationSpeed={0.04} mouseRepulsion repulsionStrength={1.5} />
        </div>
        <div className="hero-in">
          <div className="hero-copy">
            <p className="kicker"><ShinyText text="Drop 01 · After Hours" color="#a49dbd" shineColor="#ffffff" speed={3} /></p>
            <h1 className="word">
              <DecryptedText text="HEVZIO" animateOn="view" sequential revealDirection="start" speed={60} characters="HEVZIO✦★☆*+#" />
            </h1>
            <p className="lede">Cloud-wash hoodies with a sky full of quiet stars. Made for late nights, long drives and phones left on silent.</p>
            <div className="ctas">
              <Magnet padding={60} magnetStrength={3}>
                <StarBorder as="a" href="#shop" color="#c9b8ff" stars={2} sparkle radius={999} className="cta">Shop the drop</StarBorder>
              </Magnet>
              <a className="ghost" href="#drop">See colorways</a>
            </div>
          </div>
          {hero && (
            <div className="hero-art">
              <TiltedCard imageSrc={imageFor(hero)} altText={`${hero} ${product.title}`} containerHeight="min(520px,86vw)" imageHeight="min(480px,80vw)" imageWidth="min(480px,80vw)" rotateAmplitude={10} scaleOnHover={1.04} showTooltip={false} flipOnClick={false} radius={22} floating glareColor="#c9b8ff" />
              <div className="badge">
                <CircularText text="OFFLINE ✦ ON ✦ PURPOSE ✦ EST 2000 ✦ " size={150} fontSize={13} spinDuration={22} onHover="speedUp" color="#efeaff" />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={['AFTER HOURS ✦ HEVZIO ✦ DROP 01 ✦ ', 'CLOUD WASH ✦ STAR FIELD ✦ HEAVYWEIGHT ✦ ']} velocity={60} className="mq" />
      </div>

      <section className="shop" id="shop">
        <div className="wrap">
          <div className="head">
            <h2>The After Hours drop</h2>
            <p className="note">{colors.length} colorways, one hoodie.</p>
          </div>
          {!product && <p className="note">This product isn't available right now. Check back soon.</p>}
          <div className="grid">
            {colors.map((color) => {
              const size = sizes[color];
              const variant = size ? variantFor(color, size) : null;
              const price = priceFor(color);
              return (
                <article className="card" key={color}>
                  <TiltedCard imageSrc={imageFor(color)} altText={`${color} ${product.title}`} containerHeight="auto" imageHeight="100%" imageWidth="100%" rotateAmplitude={9} scaleOnHover={1.03} showTooltip={false} flipOnClick={false} radius={16} glareColor="#c9b8ff" />
                  <div className="meta">
                    <div>
                      <h3>{color}</h3>
                      <p>{product.title}</p>
                    </div>
                    {price && <strong><Money data={price} /></strong>}
                  </div>
                  <div className="sizes" role="group" aria-label={`Size for ${color}`}>
                    {sizeList.map((s) => {
                      const v = variantFor(color, s);
                      const soldOut = v && !v.availableForSale;
                      return (
                        <button key={s} disabled={!v || soldOut} className={size === s ? 'on' : ''} aria-pressed={size === s} onClick={() => setSizes((x) => ({...x, [color]: s}))}>{s}</button>
                      );
                    })}
                  </div>
                  {variant ? (
                    <CartForm route="/cart" action={CartForm.ACTIONS.LinesAdd} inputs={{lines: [{merchandiseId: variant.id, quantity: 1}]}}>
                      {(fetcher) => (
                        <button type="submit" className="add" disabled={fetcher.state !== 'idle'} onClick={() => setOpen(true)}>
                          {fetcher.state !== 'idle' ? 'Adding…' : `Add ${size} to bag`}
                        </button>
                      )}
                    </CartForm>
                  ) : (
                    <button className="add" disabled>Choose a size</button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {featured && (
        <section className="drop" id="drop">
          <div className="wrap split">
            <div className="stage">
              <img key={featured} src={imageFor(featured)} alt={`${featured} ${product.title}`} />
            </div>
            <div className="info">
              <h2>Pick your sky</h2>
              <p className="big">{featured}</p>
              <div className="swatches" role="radiogroup" aria-label="Colorway">
                {colors.map((c) => (
                  <button key={c} role="radio" aria-checked={featured === c} aria-label={c} title={c} className={featured === c ? 'on' : ''} style={{'--sw': SWATCHES[c] ?? '#555'}} onClick={() => setPick(c)} />
                ))}
              </div>
              <div className="desc" dangerouslySetInnerHTML={{__html: product.descriptionHtml}} />
              <a className="add wide linkbtn" href="#shop">Choose your size</a>
            </div>
          </div>
        </section>
      )}

      <section className="story" id="story">
        <div className="wrap">
          <h2>Built for the hours nobody posts.</h2>
          <p>HEVZIO started with one idea: the best part of the night is when the phone goes quiet. Every piece is dyed like a cloudy sky, dusted with stars that only show up when you look close.</p>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap fgrid">
          <a href="#top" className="logo">HEVZIO</a>
          <nav><a href="#shop">Shop</a><a href="#drop">Colorways</a><a href="#story">Story</a></nav>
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
          <Await resolve={root?.cart}>
            {(cart) => <Bag cart={cart} />}
          </Await>
        </Suspense>
      </aside>
    </ClickSpark>
  );
}

function Bag({cart}) {
  const lines = cart?.lines?.nodes ?? [];
  if (!lines.length) {
    return <p className="empty">Nothing here yet. Pick a colorway and a size.</p>;
  }
  return (
    <>
      <ul className="lines">
        {lines.map((line) => {
          const m = line.merchandise;
          const color = m.selectedOptions.find((o) => o.name === 'Color')?.value;
          const size = m.selectedOptions.find((o) => o.name === 'Size')?.value;
          return (
            <li key={line.id}>
              <img src={m.image?.url ?? LOCAL_IMAGES[color]} alt="" />
              <div>
                <b>{color ?? m.product.title}</b>
                <span>Size {size} · <Money data={m.price} /></span>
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

const PRODUCT_QUERY = `#graphql
  query HevzioProduct($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      title
      descriptionHtml
      featuredImage { url altText }
      options { name optionValues { name } }
      variants(first: 100) {
        nodes {
          id
          availableForSale
          price { amount currencyCode }
          image { url altText }
          selectedOptions { name value }
        }
      }
    }
  }
`;

