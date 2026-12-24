import {Link} from 'react-router';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import CircularText from '~/components/rb/CircularText.jsx';
import Magnet from '~/components/rb/Magnet.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {HiddenSky} from '~/components/live/HiddenSky.jsx';
import {NightCity} from '~/components/live/NightCity.jsx';
import {DropCard} from '~/components/DropCard.jsx';
import {DROPS, OPEN_DROP} from '~/lib/drops.js';
import {Shell} from '~/components/Shell.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];

export const meta = () => [
  {title: 'Starfault | Offline on purpose'},
  {
    name: 'description',
    content:
      'Starfault is a streetwear label for the hours after midnight. Cloud-wash dyes, quiet star prints and pieces made for the night.',
  },
];

// Brand copy for the home page. Edit the words here; the layout follows.
const BELIEFS = [
  {
    title: 'The night is the main character',
    body: 'Every color we dye starts with the sky at 3 AM: navy that turns purple at the edges, black that is never quite black, clouds that drift through the fabric.',
  },
  {
    title: 'Quiet beats loud',
    body: 'Our stars are printed faint on purpose. You notice them under a streetlight, in the back of a car, when someone leans in close. Not from across the room.',
  },
  {
    title: 'Made to be lived in',
    body: 'Boxy, heavy, a little oversized. Pieces you fall asleep in on the couch, wear to the gas station at midnight, and keep for years.',
  },
];


export default function Home() {
  return (
    <Shell>
      <section className="hero front backed" id="top">
        <Backdrop kind="storm" />
        <div className="wrap front-in">
          <h1 className="front-mark">
            <span className="sr">Starfault</span>
            <span className="fm-letters" aria-hidden="true" />
            <span className="fm-star" aria-hidden="true" />
          </h1>
          <div className="front-row">
            <p className="lede">A clothing label for the hours after midnight. For late drives, empty parking lots and the people who come alive when everyone else is asleep.</p>
            <div className="ctas">
              <Magnet padding={50} magnetStrength={4}>
                <Link to="/shop" className="cta">Enter the shop</Link>
              </Magnet>
              <a className="ghost" href="#story">Read the story</a>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={['OFFLINE ON PURPOSE ★ STARFAULT ★ AFTER HOURS ★ ', 'NIGHT-SKY DYED ★ QUIET STARS ★ EST 2026 ★ ']} velocity={60} className="mq" />
      </div>

      <section className="story backed" id="story">
        <Backdrop kind="blinds" />
        <div className="wrap story-grid">
          <div>
            <h2>Born at 2:47 AM.</h2>
          </div>
          <div className="story-body">
            <p>Starfault started the way most good ideas do: way too late at night, with a phone face-down on the table and nothing but a sketchbook and a half-finished playlist.</p>
            <p>We grew up on flip phones, burned CDs and long rides home under orange streetlights. Those nights felt bigger than the days. Nobody was watching, nobody was posting, and everything felt possible.</p>
            <p>So we started making clothes that feel like that. Pieces dyed like a cloudy sky, printed with stars you only catch up close, and cut heavy enough to live in. Clothes for being somewhere, not for being seen.</p>
            <p className="sign">Offline on purpose.</p>
          </div>
        </div>
      </section>

      <HiddenSky />

      <section className="beliefs backed">
        <Backdrop kind="halftone" />
        <div className="wrap">
          <h2>What we stand for</h2>
          <div className="belief-grid">
            {BELIEFS.map((b) => (
              <article key={b.title} className="belief">
                <span className="star" aria-hidden="true" />
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="chapters backed" id="chapters">
        <Backdrop kind="contour" />
        <div className="wrap">
          <h2>The drops</h2>
          <p className="note">Every Starfault collection is a chapter, named after a feeling from the night.</p>
          <div className="chapter-list">
            {DROPS.map((d) => <DropCard key={d.slug} drop={d} />)}
          </div>
        </div>
      </section>

      <NightCity />

      <section className="enter backed">
        <Backdrop kind="trails" />
        <div className="wrap enter-in">
          <div className="enter-badge" aria-hidden="true">
            <CircularText text="AFTER ★ HOURS ★ DROP ★ 01 ★ " size={170} fontSize={14} spinDuration={20} onHover="speedUp" color="currentColor" />
          </div>
          <div>
            <h2>{OPEN_DROP ? 'The sky is open.' : 'The sky opens soon.'}</h2>
            <p>Drop 01 is the After Hours set: the zip-up and the sweats, together.{!OPEN_DROP && ' It isn’t out yet.'}</p>
            <Magnet padding={50} magnetStrength={3}>
              <Link to={OPEN_DROP ? '/shop' : '/drops/after-hours'} className="cta">{OPEN_DROP ? 'Shop After Hours' : 'See the drop'}</Link>
            </Magnet>
          </div>
        </div>
      </section>
    </Shell>
  );
}
