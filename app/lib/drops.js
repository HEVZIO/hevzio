/**
 * Every drop on the site. The home page cards and the /drops/<slug> pages both read this list.
 * `products` holds Shopify product handles. They stay out of the shop, the search and the drop's page, with no way
 * to buy them on this site, until the drop's status is 'Out now'. Changing that one word opens the drop everywhere.
 */
export const DROPS = [
  {
    slug: 'after-hours',
    tag: 'Drop 01',
    name: 'After Hours',
    status: 'Coming soon',
    art: 'moon',
    glow: '201, 184, 255',
    products: ['after-hours-set'],
    body: 'A zip-up and matching sweats, sold together. One cross, one script, and everything you need for the nights when the phone goes quiet.',
  },
  {
    slug: '3-am',
    tag: 'Drop 02',
    name: '3:00 AM',
    status: 'Coming soon',
    art: 'clock',
    glow: '255, 59, 71',
    products: [],
    body: 'Alarm-clock red on pitch black. For the hour when the whole street is dark and yours is the only window still lit.',
  },
  {
    slug: 'no-signal',
    tag: 'Drop 03',
    name: 'No Signal',
    status: 'Coming soon',
    art: 'signal',
    glow: '195, 204, 216',
    products: [],
    body: 'Zero bars, zero notifications. Flip-phone silver and static grey, for the nights nobody can reach you and you like it that way.',
  },
];

export const isOut = (drop) => drop.status === 'Out now';
const HELD = new Set(DROPS.filter((d) => !isOut(d)).flatMap((d) => d.products));
/** True for clothes that belong to a drop that isn't out yet. */
export const isHeld = (handle) => HELD.has(handle);
/** The newest drop people can buy, if there is one. */
export const OPEN_DROP = DROPS.findLast(isOut);
