import {Link, useLoaderData} from 'react-router';
import {Money} from '@shopify/hydrogen';
import TiltedCard from '~/components/rb/TiltedCard.jsx';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import {Shell} from '~/components/Shell.jsx';
import {BuyControls, PRODUCT_FIELDS, useProductSelection} from '~/components/ProductBuy.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Shop | HEVZIO'}];

/**
 * Every product published to this storefront shows here, newest first.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({context}) {
  try {
    const {products} = await context.storefront.query(PRODUCTS_QUERY, {
      cache: context.storefront.CacheShort(),
    });
    return {products: products?.nodes ?? []};
  } catch (error) {
    console.error(error);
    return {products: []};
  }
}

export default function Shop() {
  const {products} = useLoaderData();
  return (
    <Shell>
      <section className="shop shop-page">
        <div className="wrap">
          <div className="head">
            <h1>The shop</h1>
            <p className="note">Everything that is out right now. Pick a color, pick a size.</p>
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
        <ScrollVelocity texts={['FREE YOUR NIGHT ✦ HEVZIO ✦ OFFLINE ON PURPOSE ✦ ']} velocity={50} className="mq" />
      </div>
    </Shell>
  );
}

function ProductCard({product}) {
  const sel = useProductSelection(product);
  const to = `/products/${product.handle}`;

  return (
    <article className="card">
      <Link to={to} className="card-link" aria-label={`View ${product.title}`} prefetch="intent">
        <TiltedCard imageSrc={sel.image} altText={[sel.color, product.title].filter(Boolean).join(' ')} containerHeight="auto" imageHeight="100%" imageWidth="100%" rotateAmplitude={9} scaleOnHover={1.03} showTooltip={false} flipOnClick={false} radius={16} glareColor="#c9b8ff" />
      </Link>
      <div className="meta">
        <div>
          <h3><Link to={to} prefetch="intent">{product.title}</Link></h3>
          {sel.color && <p>{sel.color}</p>}
        </div>
        <strong><Money data={sel.price} /></strong>
      </div>
      <BuyControls product={product} sel={sel} />
    </article>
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
