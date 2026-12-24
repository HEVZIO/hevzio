import {useLoaderData} from 'react-router';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = ({data}) => [{title: data?.policy ? `${data.policy.title} | Starfault` : 'Starfault'}];

/**
 * The store policies written in Shopify admin (Settings, Policies), e.g. /policies/privacy-policy.
 * @param {import('react-router').LoaderFunctionArgs & {context: any}} args
 */
export async function loader({params, context}) {
  const {shop} = await context.storefront.query(POLICIES_QUERY, {cache: context.storefront.CacheShort()});
  const policy = Object.values(shop).find((p) => p?.handle === params.handle);
  if (!policy) throw new Response('Not found', {status: 404});
  return {policy};
}

export default function PolicyPage() {
  const {policy} = useLoaderData();
  return (
    <Shell>
      <section className="shop-page plain backed">
        <Backdrop kind="drizzle" />
        <div className="wrap narrow">
          <h1>{policy.title}</h1>
          <div className="policy" dangerouslySetInnerHTML={{__html: policy.body}} />
        </div>
      </section>
    </Shell>
  );
}

const POLICIES_QUERY = `#graphql
  query HevzioPolicies($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    shop {
      privacyPolicy { title handle body }
      refundPolicy { title handle body }
      shippingPolicy { title handle body }
      termsOfService { title handle body }
    }
  }
`;
