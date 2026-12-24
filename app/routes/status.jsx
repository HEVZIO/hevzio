import {isClosed} from '~/lib/siteSwitch.js';

/** Is the site open? People waiting in line ask this every few seconds, so the answer is shared for a moment. */
export async function loader({context: {storefront}}) {
  let open = null;
  try {
    open = !(await isClosed(storefront, storefront.CacheCustom({mode: 'public', maxAge: 10, staleWhileRevalidate: 10})));
  } catch (error) {
    // Unknown is not the same as open, so nobody is told to come back too early.
    console.error(error);
  }
  return Response.json({open}, {headers: {'Cache-Control': 'no-store'}});
}
