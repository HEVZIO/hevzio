import {Link, useLoaderData} from 'react-router';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import {ProductCard} from '~/components/ProductCard.jsx';
import {PRODUCT_FIELDS} from '~/components/ProductBuy.jsx';
import {DropArt} from '~/components/DropCard.jsx';
import {AlarmScene, StaticScene} from '~/components/live/DropScenes.jsx';
import {DROPS, OPEN_DROP, isOut} from '~/lib/drops.js';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = ({data}) => [{title: data?.drop ? `${data.drop.name} | Starfault` : 'Starfault'}];

/**
 * One drop, e.g. /drops/3-am. Its products come from the handles in app/lib/drops.js.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({params, context}) {
  const index = DROPS.findIndex((d) => d.slug === params.slug);
  if (index < 0) throw new Response('Not found', {status: 404});
  const drop = DROPS[index];
  const found = await Promise.all(
    (isOut(drop) ? drop.products : []).map((handle) =>
      context.storefront
        .query(DROP_PRODUCT_QUERY, {variables: {handle}, cache: context.storefront.CacheShort()})
        .then(({product}) => product)
        .catch((error) => {
          console.error(error);
          return null;
        }),
    ),
  );
  return {drop, products: found.filter(Boolean), next: drop.last ? null : DROPS[(index + 1) % DROPS.length]};
}

export default function DropPage() {
  const {drop, products, next} = useLoaderData();
  return (
    <Shell>
      <article className="drop-page" key={drop.slug} style={{'--glow': drop.glow}}>
        <div className="backed drop-top">
        <Backdrop kind="caustic" />
        <header className="wrap drop-head">
          <Link to="/#chapters" className="back">← All drops</Link>
          <p className="ch-tag">{drop.tag}</p>
          <h1>{drop.name}</h1>
          <p className="drop-body">{drop.body}</p>
          <span className="ch-status">{drop.status}</span>
        </header>
        </div>

        {drop.art === 'clock' && <AlarmScene />}
        {drop.art === 'signal' && <StaticScene />}

        <section className="backed">
        <Backdrop kind="shards" />
        <div className="wrap drop-goods">
          {products.length > 0 ? (
            <>
              <h2>In this drop</h2>
              <div className="grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            </>
          ) : (
            <>
              <h2>{isOut(drop) ? 'Find it in the shop.' : 'Not out yet.'}</h2>
              <p className="note">{!isOut(drop) && 'Nothing to buy here yet. '}{OPEN_DROP && <><Link to="/shop">See what is out now</Link>.</>}</p>
            </>
          )}
        </div>
        </section>

        {next && <Link to={`/drops/${next.slug}`} prefetch="intent" className="next-drop backed" style={{'--glow': next.glow}}>
          <Backdrop kind="pulse" />
          <span className="wrap">
            <span className="next-label">Next: {next.tag}</span>
            <strong>{next.name}</strong>
            <DropArt kind={next.art} />
          </span>
        </Link>}
      </article>
    </Shell>
  );
}

const DROP_PRODUCT_QUERY = `#graphql
  query HevzioDropProduct($handle: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: $handle) { ...HevzioProduct }
  }
  ${PRODUCT_FIELDS}
`;
