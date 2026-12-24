/**
 * The switch that closes the site is the page called "Coming soon" in Shopify admin:
 * visible means every visitor gets the line, hidden means the site is open.
 */
export async function isClosed(storefront, cache = storefront.CacheNone()) {
  const {page} = await storefront.query(SWITCH_QUERY, {cache});
  return Boolean(page);
}

const SWITCH_QUERY = `#graphql
  query ComingSoonSwitch($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    page(handle: "coming-soon") {
      id
    }
  }
`;
