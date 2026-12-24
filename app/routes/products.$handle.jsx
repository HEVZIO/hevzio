import {useState} from 'react';
import {Link, useLoaderData} from 'react-router';
import {Money} from '@shopify/hydrogen';
import TiltedCard from '~/components/rb/TiltedCard.jsx';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import {CopyButton, FaqList} from '~/components/site/ui.jsx';
import {FAQ, longDate} from '~/lib/siteInfo.js';
import {BuyControls, PRODUCT_FIELDS, useProductSelection} from '~/components/ProductBuy.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = ({data}) => [
  {title: data?.product ? `${data.product.title} | Starfault` : 'Starfault'},
];

/**
 * One product, found by its handle, e.g. /products/after-dark-hoodie.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({params, context}) {
  const {product} = await context.storefront.query(PRODUCT_QUERY, {
    variables: {handle: params.handle},
    cache: context.storefront.CacheShort(),
  });
  if (!product) throw new Response('Not found', {status: 404});
  return {product};
}

export default function ProductPage() {
  const {product} = useLoaderData();
  const sel = useProductSelection(product);
  const extra = product.images.nodes.filter((i) => i.url !== product.featuredImage?.url);
  const [shown, setShown] = useState(null);
  const image = shown ?? sel.image;

  return (
    <Shell>
      <section className="pdp backed">
        <Backdrop kind="smoke" />
        <div className="wrap">
          <Link to="/shop" className="back">← Back to shop</Link>
          <div className="pdp-grid">
            <div className="pdp-media">
              <TiltedCard key={image} imageSrc={image} altText={product.featuredImage?.altText ?? product.title} containerHeight="auto" imageHeight="100%" imageWidth="100%" rotateAmplitude={6} scaleOnHover={1.02} showTooltip={false} flipOnClick={false} radius={22} glareColor="#c9b8ff" />
              {extra.length > 0 && (
                <div className="thumbs">
                  {[product.featuredImage, ...extra].filter(Boolean).map((img) => (
                    <button key={img.url} className={image === img.url ? 'on' : ''} onClick={() => setShown(img.url)} aria-label="Show this photo">
                      <img src={img.url} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="pdp-info">
              <h1>{product.title}</h1>
              <p className="pdp-price"><Money as="span" data={sel.price} /></p>
              {sel.color && <p className="note">{sel.color}</p>}
              <div className="pdp-buy">
                <BuyControls product={product} sel={sel} />
              </div>
              <div className="pdp-tools">
                <CopyButton text={() => `${location.origin}/products/${product.handle}`} label="Copy link" done="Link copied" />
                <Link className="pill" to="/contact">Ask about this</Link>
              </div>
              {product.descriptionHtml && (
                <div className="pdp-desc" dangerouslySetInnerHTML={{__html: product.descriptionHtml}} />
              )}
              <h2 className="pdp-faq">Good to know</h2>
              <FaqList items={FAQ.filter((f) => f.product)} />
              {product.updatedAt && <p className="updated">Details updated <time dateTime={product.updatedAt}>{longDate(product.updatedAt)}</time></p>}
            </div>
          </div>
        </div>
      </section>
      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={['FREE YOUR NIGHT ★ STARFAULT ★ OFFLINE ON PURPOSE ★ ']} velocity={50} className="mq" />
      </div>
    </Shell>
  );
}

const PRODUCT_QUERY = `#graphql
  query HevzioProductPage($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) { ...HevzioProduct }
  }
  ${PRODUCT_FIELDS}
`;
