/**
 * How many people are in line. Everyone who joins is saved as a customer in Shopify admin, so the count is the real one.
 * Only the Admin API can count them, so this needs LINE_CLIENT_ID and LINE_CLIENT_SECRET (an app with read_customers).
 * Without them the count is null and the page shows no counter.
 */
const FRESH = 10_000;
const RETRY = 60_000;
let token = null;
let last = {count: null, until: 0};
let asking = null;

export async function lineCount(env) {
  if (!env.LINE_CLIENT_ID || !env.LINE_CLIENT_SECRET) return null;
  if (Date.now() < last.until) return last.count;
  asking ??= count(env)
    .then((n) => {
      last = {count: n, until: Date.now() + FRESH};
    })
    .catch((error) => {
      console.error('Line count:', error);
      // Keep showing the last real number, and leave Shopify alone for a minute.
      last = {count: last.count, until: Date.now() + RETRY};
    })
    .finally(() => {
      asking = null;
    });
  await asking;
  return last.count;
}

async function getToken(env) {
  if (token && Date.now() < token.until) return token.value;
  const res = await fetch(`https://${env.PUBLIC_STORE_DOMAIN}/admin/oauth/access_token`, {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'client_credentials', client_id: env.LINE_CLIENT_ID, client_secret: env.LINE_CLIENT_SECRET}),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`token request answered ${res.status}`);
  const {access_token: value, expires_in: seconds} = await res.json();
  token = {value, until: Date.now() + (seconds - 300) * 1000};
  return value;
}

async function count(env) {
  const res = await fetch(`https://${env.PUBLIC_STORE_DOMAIN}/admin/api/2026-04/graphql.json`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-Shopify-Access-Token': await getToken(env)},
    body: JSON.stringify({query: '{ customersCount(limit: null) { count } }'}),
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 401) token = null;
  if (!res.ok) throw new Error(`count request answered ${res.status}`);
  const {data, errors} = await res.json();
  const n = data?.customersCount?.count;
  if (!Number.isInteger(n)) throw new Error(JSON.stringify(errors ?? 'no count'));
  return n;
}
