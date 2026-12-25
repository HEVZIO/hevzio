import {useLoaderData} from 'react-router';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {isChristmas} from '~/lib/christmas.js';
import {Shell} from '~/components/Shell.jsx';
import {ProductCard} from '~/components/ProductCard.jsx';
import {PRODUCT_FIELDS} from '~/components/ProductBuy.jsx';
import {isHeld} from '~/lib/drops.js';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Shop | Starfault'}];

/**
 * Every product published to this storefront shows here, newest first.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({context}) {
  try {
    const {products} = await context.storefront.query(PRODUCTS_QUERY, {
      cache: context.storefront.CacheShort(),
    });
    return {products: (products?.nodes ?? []).filter((p) => !isHeld(p.handle))};
  } catch (error) {
    console.error(error);
    return {products: []};
  }
}

export default function Shop() {
  const {products} = useLoaderData();
  return (
    <Shell>
      <section className="shop shop-page backed">
        <Backdrop kind="chrome" />
        <div className="wrap">
          <div className="head">
            <h1>The shop</h1>
            {products.length > 0 && <p className="note">Everything that is out right now. Pick your size.</p>}
          </div>
          {products.length === 0 ? (
            <p className="note">Nothing in the shop right now. The next drop is on its way.</p>
          ) : (
            <div className="grid">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>
      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={[isChristmas() ? 'MERRY CHRISTMAS ★ STARFAULT ★ ' : 'STARFAULT ★ AFTER HOURS ★ EST 2026 ★ ']} velocity={50} className="mq" />
      </div>
    </Shell>
  );
}

const PRODUCTS_QUERY = `#graphql
  query HevzioShop($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 50, sortKey: CREATED_AT, reverse: true) {
      nodes { ...HevzioProduct }
    }
  }
  ${PRODUCT_FIELDS}
`;
