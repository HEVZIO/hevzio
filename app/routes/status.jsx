import {isClosed} from '~/lib/siteSwitch.js';
import {lineCount} from '~/lib/lineCount.js';

/** Is the site open, and how many people are in line? People waiting in line ask this every few seconds, so the answer is shared for a moment. */
export async function loader({context: {storefront, env}}) {
  let open = null;
  const counting = lineCount(env);
  try {
    open = !(await isClosed(storefront, storefront.CacheCustom({mode: 'public', maxAge: 10, staleWhileRevalidate: 10})));
  } catch (error) {
    // Unknown is not the same as open, so nobody is told to come back too early.
    console.error(error);
  }
  return Response.json({open, line: await counting}, {headers: {'Cache-Control': 'no-store'}});
}
