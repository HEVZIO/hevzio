import {data, redirect} from 'react-router';

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:.]{2,}$/;

export const loader = () => redirect('/');

/**
 * Puts someone in line for the next drop. The line lives in Shopify admin under Customers:
 * everyone who joins is saved there as an email subscriber, and the date they were added is their place in line.
 * @param {import('react-router').ActionFunctionArgs & {context: any}} args
 */
export async function action({request, context}) {
  const form = await request.formData();
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const joined = {ok: true, at: new Date().toISOString()};
  // People never see this field, so only bots fill it in.
  if (form.get('website')) return joined;
  if (email.length > 200 || !EMAIL.test(email)) return data({ok: false, problem: 'email'}, {status: 200});
  try {
    const {customerCreate} = await context.storefront.mutate(JOIN_MUTATION, {
      // Shopify asks for a password here. Nobody ever uses this one: customers sign in with an emailed code.
      variables: {input: {email, password: `${crypto.randomUUID()}`.slice(0, 36), acceptsMarketing: true}},
    });
    const errors = customerCreate?.customerUserErrors ?? [];
    // Already saved means already in line. Saying so would tell strangers who has signed up.
    if (customerCreate?.customer || errors.some((e) => e.code === 'TAKEN' || e.code === 'CUSTOMER_DISABLED')) return joined;
    console.error('Line:', JSON.stringify(errors));
    const badEmail = errors.some((e) => e.field?.includes('email'));
    return data({ok: false, problem: badEmail ? 'email' : 'busy'}, {status: 200});
  } catch (error) {
    console.error(error);
    return data({ok: false, problem: 'busy'}, {status: 200});
  }
}

const JOIN_MUTATION = `#graphql
  mutation JoinLine($input: CustomerCreateInput!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    customerCreate(input: $input) {
      customer { id }
      customerUserErrors { code field message }
    }
  }
`;
