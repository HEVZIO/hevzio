import {useMemo, useState} from 'react';
import {useLoaderData} from 'react-router';
import {CartForm, Money} from '@shopify/hydrogen';
import TiltedCard from '~/components/rb/TiltedCard.jsx';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import {Shell, LOCAL_IMAGES, useBag} from '~/components/Shell.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Shop | HEVZIO'}];

const SWATCHES = {
  'Midnight Navy': '#2c3a66',
  'Deep Purple': '#5b3f8a',
  'Washed Black': '#1e1e22',
  'Storm Charcoal': '#4a4a4e',
  Burgundy: '#6e2a33',
  'Forest Sage': '#3c5540',
};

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

const opt = (v, name) => v.selectedOptions.find((o) => o.name === name)?.value;

function ProductCard({product}) {
  const {openBag} = useBag();
  const variants = product.variants.nodes;
  const options = product.options.filter(
    (o) => !(o.optionValues.length === 1 && o.optionValues[0].name === 'Default Title'),
  );
  const colorOpt = options.find((o) => o.name === 'Color');
  const otherOpts = options.filter((o) => o.name !== 'Color');

  const [color, setColor] = useState(colorOpt?.optionValues[0]?.name);
  const [picks, setPicks] = useState({});

  const chosen = useMemo(() => {
    const need = {...picks, ...(colorOpt ? {Color: color} : {})};
    if (options.some((o) => !need[o.name])) return null;
    return variants.find((v) => options.every((o) => opt(v, o.name) === need[o.name])) ?? null;
  }, [picks, color, options, variants, colorOpt]);

  const image =
    (colorOpt && variants.find((v) => opt(v, 'Color') === color && v.image)?.image?.url) ||
    (colorOpt && LOCAL_IMAGES[color]) ||
    product.featuredImage?.url ||
    '';
  const price = chosen?.price ?? product.priceRange.minVariantPrice;
  const missing = otherOpts.find((o) => !picks[o.name]);

  return (
    <article className="card">
      <TiltedCard imageSrc={image} altText={[color, product.title].filter(Boolean).join(' ')} containerHeight="auto" imageHeight="100%" imageWidth="100%" rotateAmplitude={9} scaleOnHover={1.03} showTooltip={false} flipOnClick={false} radius={16} glareColor="#c9b8ff" />
      <div className="meta">
        <div>
          <h3>{product.title}</h3>
          {color && <p>{color}</p>}
        </div>
        <strong><Money data={price} /></strong>
      </div>

      {colorOpt && colorOpt.optionValues.length > 1 && (
        <div className="swatches small" role="radiogroup" aria-label={`Color for ${product.title}`}>
          {colorOpt.optionValues.map(({name}) => (
            <button key={name} role="radio" aria-checked={color === name} aria-label={name} title={name} className={color === name ? 'on' : ''} style={{'--sw': SWATCHES[name] ?? '#555'}} onClick={() => setColor(name)} />
          ))}
        </div>
      )}

      {otherOpts.map((o) => (
        <div key={o.name} className="sizes" role="group" aria-label={`${o.name} for ${product.title}`}>
          {o.optionValues.map(({name}) => {
            const match = variants.find(
              (v) => opt(v, o.name) === name && (!colorOpt || opt(v, 'Color') === color),
            );
            const off = !match || !match.availableForSale;
            return (
              <button key={name} disabled={off} className={picks[o.name] === name ? 'on' : ''} aria-pressed={picks[o.name] === name} onClick={() => setPicks((x) => ({...x, [o.name]: name}))}>{name}</button>
            );
          })}
        </div>
      ))}

      {chosen && chosen.availableForSale ? (
        <CartForm route="/cart" action={CartForm.ACTIONS.LinesAdd} inputs={{lines: [{merchandiseId: chosen.id, quantity: 1}]}}>
          {(fetcher) => (
            <button type="submit" className="add" disabled={fetcher.state !== 'idle'} onClick={openBag}>
              {fetcher.state !== 'idle' ? 'Adding…' : 'Add to bag'}
            </button>
          )}
        </CartForm>
      ) : (
        <button className="add" disabled>
          {chosen ? 'Sold out' : missing ? `Choose a ${missing.name.toLowerCase()}` : 'Unavailable'}
        </button>
      )}
    </article>
  );
}

const PRODUCTS_QUERY = `#graphql
  query HevzioShop($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 50, sortKey: CREATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        featuredImage { url altText }
        priceRange { minVariantPrice { amount currencyCode } }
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
  }
`;
