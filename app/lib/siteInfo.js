// Facts about the shop used across the site. Change them here and every page follows.
export const CONTACT_EMAIL = 'akinjack52@gmail.com';

// Change this date whenever you edit the questions below.
export const FAQ_UPDATED = '2026-12-23';

// `product` shows a question on product pages, and `only` keeps it to one product's page.
// `also` holds other words people might search for.
export const FAQ = [
  {
    id: 'sizes',
    q: 'What sizes do you have?',
    also: 'size fit sizing',
    a: 'XS to XXL. The After Hours set is sold together, and the size you pick covers both the zip-up and the sweats.',
    product: true,
    only: 'after-hours-set',
  },
  {
    id: 'separate',
    q: 'Can I buy the zip-up or the sweats on their own?',
    a: 'Not right now. Drop 01 is sold as a set.',
    product: true,
    only: 'after-hours-set',
  },
  {
    id: 'shipping',
    q: 'Where do you ship, and what does it cost?',
    also: 'shipping delivery price',
    a: 'We ship within the United States. Pick Standard or Express at checkout. You see the exact price there before you pay.',
    product: true,
  },
  {
    id: 'track',
    q: 'How do I track my order?',
    also: 'tracking where',
    a: 'You get an email when your order is confirmed and another when it ships. Look for the tracking link in the shipping email.',
  },
  {
    id: 'help',
    q: 'Something is wrong with my order. What do I do?',
    also: 'returns refund exchange damaged',
    a: 'Email us with your order number and a photo if something looks off, and we will sort it out with you.',
  },
  {
    id: 'drops',
    q: 'When do the next drops come out?',
    a: 'Drop 02 (3:00 AM) and Drop 03 (No Signal) are still being made. They show up on the drops page first.',
  },
];

/** "December 23, 2026", the same on the server and in the browser. */
export const longDate = (date) =>
  new Date(date.length === 10 ? `${date}T12:00:00Z` : date).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago'});
