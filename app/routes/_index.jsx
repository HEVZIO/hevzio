import {Link} from 'react-router';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import CircularText from '~/components/rb/CircularText.jsx';
import Magnet from '~/components/rb/Magnet.jsx';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {HiddenSky} from '~/components/live/HiddenSky.jsx';
import {BreakTheStar} from '~/components/fault/BreakTheStar.jsx';
import {DropCard} from '~/components/DropCard.jsx';
import {DROPS, OPEN_DROP} from '~/lib/drops.js';
import {Shell} from '~/components/Shell.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];

export const meta = () => [
  {title: 'Starfault | Streetwear'},
  {
    name: 'description',
    content:
      'Starfault is a new streetwear label. First up is Drop 01, After Hours: a zip-up and sweats sold as a set.',
  },
];

// Brand copy for the home page. Edit the words here; the layout follows. Keep it to things that are true.
const HOW = [
  {
    title: 'Small drops',
    body: 'A few pieces at a time with one idea behind them. I’d rather finish one thing than put up twenty.',
  },
  {
    title: 'One big graphic',
    body: 'Then the rest stays plain. The zip-up has the script and the cross. The sweats have script down one leg, and that’s it.',
  },
  {
    title: 'You get me',
    body: 'Question about a size, or something wrong with your order? Send a message. It comes to my email, not a call center.',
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
            <p className="lede">Streetwear I design myself and put out in small drops. The first one is a zip-up and sweats called After Hours.</p>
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
        <ScrollVelocity texts={['STARFAULT ★ DROP 01 ★ AFTER HOURS ★ ', 'ZIP-UP AND SWEATS ★ SOLD AS A SET ★ EST 2026 ★ ']} velocity={60} className="mq" />
      </div>

      <section className="story backed" id="story">
        <Backdrop kind="blinds" />
        <div className="wrap story-grid">
          <div>
            <h2>The first version wasn’t it.</h2>
          </div>
          <div className="story-body">
            <p>When I started this brand it had a different name and a completely different look. Quiet, earthy, minimal. It was fine. It also looked like everybody else, and nothing like what I wear.</p>
            <p>So I scrapped it and went back to what I actually like: script lettering, crosses, stars, graphics you can see from across the street.</p>
            <p>The first piece was going to be a hoodie with a skeleton hand holding a cracked disco ball. I still like that one. But I kept coming back to a zip-up with a cross on the chest, and once I drew the sweats to go with it, that became the drop.</p>
            <p>I’m new at this and starting from zero. If you’re reading this now, you’re early.</p>
          </div>
        </div>
      </section>

      <HiddenSky />

      <section className="beliefs backed">
        <Backdrop kind="halftone" />
        <div className="wrap">
          <h2>How I do this</h2>
          <div className="belief-grid">
            {HOW.map((b) => (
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
          <p className="note">Three so far. Tap one to see where it’s at.</p>
          <div className="chapter-list">
            {DROPS.map((d) => <DropCard key={d.slug} drop={d} />)}
          </div>
        </div>
      </section>

      <BreakTheStar />

      <section className="enter backed">
        <Backdrop kind="trails" />
        <div className="wrap enter-in">
          <div className="enter-badge" aria-hidden="true">
            <CircularText text="AFTER ★ HOURS ★ DROP ★ 01 ★ " size={170} fontSize={14} spinDuration={20} onHover="speedUp" color="currentColor" />
          </div>
          <div>
            <h2>{OPEN_DROP ? 'Drop 01 is out.' : 'Drop 01 is next.'}</h2>
            <p>The After Hours zip-up and sweats, sold together.{!OPEN_DROP && ' You can’t buy it yet, but you can look at it.'}</p>
            <Magnet padding={50} magnetStrength={3}>
              <Link to={OPEN_DROP ? '/shop' : '/drops/after-hours'} className="cta">{OPEN_DROP ? 'Shop After Hours' : 'See the drop'}</Link>
            </Magnet>
          </div>
        </div>
      </section>
    </Shell>
  );
}
