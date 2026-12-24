/**
 * Every drop on the site. The home page cards and the /drops/<slug> pages both read this list.
 * `last` leaves out the strip at the bottom of the drop's page that leads to the next one.
 * `products` holds Shopify product handles. They stay out of the shop, the search and the drop's page, with no way
 * to buy them on this site, until the drop's status is 'Out now'. Changing that one word opens the drop everywhere.
 */
export const DROPS = [
  {
    slug: 'after-hours',
    last: true,
    tag: 'Drop 01',
    name: 'After Hours',
    status: 'Coming soon',
    art: 'moon',
    glow: '201, 184, 255',
    products: ['after-hours-set'],
    body: 'Hoodies, zip-ups, sweats and other pieces built around the After Hours script. Some are loud, some are plain, and they all go together.',
  },
  {
    slug: '3-am',
    tag: 'Drop 02',
    name: '3:00 AM',
    status: 'Coming soon',
    art: 'clock',
    glow: '255, 59, 71',
    products: [],
    body: 'Black with alarm-clock red. I’m still working on this one.',
  },
  {
    slug: 'no-signal',
    tag: 'Drop 03',
    name: 'No Signal',
    status: 'Coming soon',
    art: 'signal',
    glow: '195, 204, 216',
    products: [],
    body: 'Silver and grey, like an old flip phone. Still drawing it.',
  },
];

export const isOut = (drop) => drop.status === 'Out now';
const HELD = new Set(DROPS.filter((d) => !isOut(d)).flatMap((d) => d.products));
/** True for clothes that belong to a drop that isn't out yet. */
export const isHeld = (handle) => HELD.has(handle);
/** The newest drop people can buy, if there is one. */
export const OPEN_DROP = DROPS.findLast(isOut);
