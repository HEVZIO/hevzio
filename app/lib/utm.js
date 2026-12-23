// Remembers which ad or link brought someone here, so it can be written on their order.
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const COOKIE = 'hevzio_utm';
const DAYS = 30;

const clean = (v) => String(v).replace(/[^\p{L}\p{N} ._~+\-|]/gu, '').trim().slice(0, 100);

/** In the browser: keep the tags from the address, if there are any. */
export function rememberUtm(search) {
  const params = new URLSearchParams(search);
  const found = UTM_KEYS.map((k) => [k, clean(params.get(k) ?? '')]).filter(([, v]) => v);
  if (!found.length) return;
  const value = encodeURIComponent(new URLSearchParams(found).toString());
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${DAYS * 86400}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
}

export function forgetUtm() {
  document.cookie = `${COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/** On the server: the saved tags as cart notes, ready for Shopify. */
export function utmAttributes(request) {
  const raw = (request.headers.get('Cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return [];
  try {
    const params = new URLSearchParams(decodeURIComponent(raw.slice(COOKIE.length + 1)));
    return UTM_KEYS.map((key) => ({key, value: clean(params.get(key) ?? '')})).filter((a) => a.value);
  } catch {
    return [];
  }
}
