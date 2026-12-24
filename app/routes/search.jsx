import {Form, useLoaderData, useNavigation} from 'react-router';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import {SearchResults} from '~/components/site/Search.jsx';
import {DROPS, isHeld} from '~/lib/drops.js';
import {FAQ} from '~/lib/siteInfo.js';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = ({data}) => [{title: data?.q ? `Search: ${data.q} | Starfault` : 'Search | Starfault'}, {name: 'robots', content: 'noindex'}];

const PLACES = [
  ...DROPS.map((d) => ({kind: `${d.tag} · ${d.status}`, title: d.name, to: `/drops/${d.slug}`, text: `${d.tag} ${d.name} ${d.body} drop`})),
  ...FAQ.map((f) => ({kind: 'Question', title: f.q, to: `/faq#${f.id}`, text: `${f.q} ${f.a} ${f.also ?? ''}`})),
  {kind: 'Page', title: 'Our story', to: '/#story', text: 'story about brand starfault born night'},
  {kind: 'Page', title: 'Games', to: '/arcade', text: 'games arcade play night drive code breaker lights out'},
  {kind: 'Page', title: 'Contact us', to: '/contact', text: 'contact email help support message returns refund exchange'},
  {kind: 'Page', title: 'Privacy policy', to: '/policies/privacy-policy', text: 'privacy policy cookies data'},
];

/** @param {import('react-router').LoaderFunctionArgs & {context: any}} args */
export async function loader({request, context}) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 80);
  if (!q) return {q, products: [], places: []};
  const words = q.toLowerCase().split(/\s+/);
  const places = PLACES.filter((p) => words.every((w) => p.text.toLowerCase().includes(w))).map(({kind, title, to}) => ({kind, title, to}));
  // Search symbols are dropped so the words are always taken as plain words.
  const plain = q.replace(/[^\p{L}\p{N}\s-]/gu, ' ').trim();
  try {
    const result = plain ? await context.storefront.query(SEARCH_QUERY, {variables: {q: plain}, cache: context.storefront.CacheShort()}) : null;
    return {q, places, products: result?.search?.nodes?.filter((n) => n.id && !isHeld(n.handle)) ?? []};
  } catch (error) {
    console.error(error);
    return {q, places, products: [], failed: true};
  }
}

export default function SearchPage() {
  const found = useLoaderData();
  const busy = useNavigation().state !== 'idle';
  return (
    <Shell>
      <section className="shop-page plain backed">
        <Backdrop kind="moire" />
        <div className="wrap">
          <h1>Search</h1>
          <Form className="search-form" role="search">
            <input key={found.q} type="search" name="q" defaultValue={found.q} placeholder="Search clothes, drops, questions" aria-label="Search" maxLength={80} />
            <button type="submit" className="add" aria-busy={busy}>{busy ? 'Searching…' : 'Search'}</button>
          </Form>
          {found.failed && <p className="state error" role="alert">The shop didn’t answer, so clothes may be missing below. Try again in a moment.</p>}
          {found.q && <SearchResults found={found} />}
        </div>
      </section>
    </Shell>
  );
}

const SEARCH_QUERY = `#graphql
  query HevzioSearch($q: String!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    search(query: $q, first: 12, types: [PRODUCT], prefix: LAST) {
      nodes {
        ... on Product {
          id
          title
          handle
          featuredImage { url altText }
          priceRange { minVariantPrice { amount currencyCode } }
        }
      }
    }
  }
`;
