import {Shell} from '~/components/Shell.jsx';
import {Arcade} from '~/components/games/Arcade.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Games | Starfault'}, {name: 'description', content: 'Three small games for the hours after midnight: Night Drive, Code Breaker and Lights Out.'}];

/** The games from the closed screen, here for when the site is open. */
export default function ArcadePage() {
  return (
    <Shell>
      <section className="arcade-page">
        <div className="wrap">
          <h1>Games</h1>
          <Arcade />
        </div>
      </section>
    </Shell>
  );
}
