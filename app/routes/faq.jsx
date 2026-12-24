import {useEffect} from 'react';
import {Link, useLocation} from 'react-router';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import {FaqList} from '~/components/site/ui.jsx';
import {FAQ, FAQ_UPDATED, longDate} from '~/lib/siteInfo.js';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Questions | Starfault'}, {name: 'description', content: 'Sizes, shipping, tracking and drops: answers to the questions Starfault gets most.'}];

export default function Faq() {
  const {hash} = useLocation();
  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1));
    if (el?.tagName !== 'DETAILS') return;
    el.open = true;
    el.scrollIntoView({block: 'center'});
  }, [hash]);
  return (
    <Shell>
      <section className="shop-page plain backed">
        <Backdrop kind="rays" />
        <div className="wrap narrow">
          <h1>Questions</h1>
          <p className="updated">Last updated <time dateTime={FAQ_UPDATED}>{longDate(FAQ_UPDATED)}</time></p>
          <FaqList items={FAQ} />
          <div className="state">
            <b>Still stuck?</b>
            <p><Link to="/contact">Send us a message</Link>.</p>
          </div>
        </div>
      </section>
    </Shell>
  );
}
