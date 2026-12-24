import {useEffect, useRef, useState} from 'react';
import {Link, useLoaderData} from 'react-router';
import {Money} from '@shopify/hydrogen';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {ProductCard} from '~/components/ProductCard.jsx';
import {ProductGallery} from '~/components/ProductGallery.jsx';
import {Shell} from '~/components/Shell.jsx';
import {CopyButton, FaqList} from '~/components/site/ui.jsx';
import {DROPS, isHeld} from '~/lib/drops.js';
import {FAQ} from '~/lib/siteInfo.js';
import {AddToBag, PRODUCT_FIELDS, ProductPicker, useProductSelection} from '~/components/ProductBuy.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = ({data}) => {
  const p = data?.product;
  if (!p) return [{title: 'Starfault'}];
  const words = p.description?.slice(0, 155);
  return [
    {title: `${p.title} | Starfault`},
    ...(words ? [{name: 'description', content: words}, {property: 'og:description', content: words}] : []),
    {property: 'og:title', content: p.title},
    ...(p.featuredImage ? [{property: 'og:image', content: p.featuredImage.url}] : []),
  ];
};

/**
 * One product, found by its handle, e.g. /products/after-dark-hoodie, and a few others to show under it.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({params, context}) {
  const {product, products} = await context.storefront.query(PRODUCT_QUERY, {
    variables: {handle: params.handle},
    cache: context.storefront.CacheShort(),
  });
  if (!product) throw new Response('Not found', {status: 404});
  return {product, more: products.nodes.filter((p) => p.handle !== product.handle && !isHeld(p.handle)).slice(0, 3)};
}

export default function ProductPage() {
  const {product, more} = useLoaderData();
  // A different product starts fresh, with nothing picked.
  return (
    <Shell>
      <Product key={product.id} product={product} />
      {more.length > 0 && (
        <section className="more">
          <div className="wrap">
            <h2>More from the shop</h2>
            <div className="grid">{more.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </div>
        </section>
      )}
      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={['FREE YOUR NIGHT ★ STARFAULT ★ OFFLINE ON PURPOSE ★ ']} velocity={50} className="mq" />
      </div>
    </Shell>
  );
}

function Product({product}) {
  const sel = useProductSelection(product);
  const held = isHeld(product.handle);
  const drop = DROPS.find((d) => d.products.includes(product.handle));
  const buy = useRef(null);
  const [nudge, setNudge] = useState(0);
  const was = sel.was;

  // Pressing the button too early points at what is still missing instead of doing nothing.
  const ask = () => setNudge((n) => n + 1);
  useEffect(() => {
    if (!nudge) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const row = buy.current?.querySelector('.pick.need');
    row?.scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'});
    row?.querySelector('button:not(:disabled)')?.focus({preventScroll: true});
  }, [nudge]);
  const price = (
    <>
      <Money as="span" data={sel.price} />
      {was && <s><span className="sr">Was </span><Money as="span" data={was} /></s>}
    </>
  );

  return (
    <>
    <section className="pd backed">
      <Backdrop kind="smoke" />
      <div className="pd-in">
        <ProductGallery images={product.images.nodes} focus={sel.image} title={product.title} />
        <div className="pd-info">
          <nav className="pd-crumbs" aria-label="Where you are">
            <Link to="/shop">Shop</Link>
            {drop && <><span aria-hidden="true">/</span><Link to={`/drops/${drop.slug}`}>{drop.tag}</Link></>}
          </nav>
          <h1>{product.title}</h1>
          <p className="pd-price">{price}</p>

          <div className="pd-buy" ref={buy}>
            {held ? (
              <div className="pd-held">
                <b>Not out yet</b>
                <p>{drop ? `This is part of ${drop.tag}, ${drop.name}.` : 'This one opens soon.'} You can buy it here once it opens.</p>
                {drop && <Link className="add linkbtn" to={`/drops/${drop.slug}`}>See the drop</Link>}
              </div>
            ) : (
              <>
                <ProductPicker product={product} sel={sel} nudge={nudge} />
                <AddToBag product={product} sel={sel} onMissing={ask} withPrice />
              </>
            )}
          </div>

          <div className="pd-more">
            {product.descriptionHtml && (
              <details className="faq" open>
                <summary>Details</summary>
                <div className="pd-desc" dangerouslySetInnerHTML={{__html: product.descriptionHtml}} />
              </details>
            )}
            <FaqList items={FAQ.filter((f) => f.product && (!f.only || f.only === product.handle))} />
          </div>
          <div className="pdp-tools">
            <CopyButton text={() => `${location.origin}/products/${product.handle}`} label="Copy link" done="Link copied" />
            <Link className="pill" to="/contact">Ask about this</Link>
          </div>
        </div>
      </div>
    </section>
    {!held && <BuyBar product={product} sel={sel} price={price} watch={buy} onMissing={ask} />}
    </>
  );
}

/** On phones, the price and the button stay in reach once the real ones scroll away. */
function BuyBar({product, sel, price, watch, onMissing}) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const button = watch.current?.querySelector('.add');
    if (!button) return undefined;
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top < innerHeight));
    io.observe(button);
    return () => io.disconnect();
    // The button is swapped for another when a size is picked, so look for it again then.
  }, [watch, sel.chosen]);
  return (
    <div className={`buybar ${show ? 'show' : ''}`} inert={show ? undefined : ''}>
      <div><b>{product.title}</b><span>{price}{sel.label && ` · ${sel.label}`}</span></div>
      <AddToBag product={product} sel={sel} onMissing={onMissing} />
    </div>
  );
}

const PRODUCT_QUERY = `#graphql
  query HevzioProductPage($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) { ...HevzioProduct }
    products(first: 8, sortKey: CREATED_AT, reverse: true) { nodes { ...HevzioProduct } }
  }
  ${PRODUCT_FIELDS}
`;
