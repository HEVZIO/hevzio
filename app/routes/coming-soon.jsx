import {ComingSoon} from '~/components/live/ComingSoon.jsx';

export const meta = () => [{title: 'The drop is locked | Stunna'}, {name: 'robots', content: 'noindex'}];

/** Preview of the screen visitors see while the site is closed. */
export default function ComingSoonPreview() {
  return <ComingSoon />;
}
