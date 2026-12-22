/**
 * Every drop on the site. The home page cards and the /drops/<slug> pages both read this list.
 * `products` holds Shopify product handles; they show on the drop's page once the drop is out.
 */
export const DROPS = [
  {
    slug: 'after-hours',
    tag: 'Drop 01',
    name: 'After Hours',
    status: 'Out now',
    art: 'moon',
    glow: '201, 184, 255',
    products: ['after-dark-hoodie'],
    body: 'Six cloud-wash colorways, one flip phone, and a sky full of stars. A love letter to the nights when the phone goes quiet.',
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
