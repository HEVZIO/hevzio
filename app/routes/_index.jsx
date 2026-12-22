import {Link} from 'react-router';
import Galaxy from '~/components/rb/Galaxy.jsx';
import ShinyText from '~/components/rb/ShinyText.jsx';
import ScrollVelocity from '~/components/rb/ScrollVelocity.jsx';
import StarBorder from '~/components/rb/StarBorder.jsx';
import CircularText from '~/components/rb/CircularText.jsx';
import DecryptedText from '~/components/rb/DecryptedText.jsx';
import Magnet from '~/components/rb/Magnet.jsx';
import {StoneWord} from '~/components/live/StoneWord.jsx';
import {HiddenSky} from '~/components/live/HiddenSky.jsx';
import {NightCity} from '~/components/live/NightCity.jsx';
import {Shell} from '~/components/Shell.jsx';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];

export const meta = () => [
  {title: 'HEVZIO | Offline on purpose'},
  {
    name: 'description',
    content:
      'HEVZIO is a streetwear label for the hours after midnight. Cloud-wash dyes, quiet star prints and pieces made for the night.',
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

const CHAPTERS = [
  {
    tag: 'Drop 01',
    name: 'After Hours',
    status: 'Out now',
    art: 'moon',
    body: 'Six cloud-wash colorways, one flip phone, and a sky full of stars. A love letter to the nights when the phone goes quiet.',
  },
  {
    tag: 'Drop 02',
    name: '3:00 AM',
    status: 'Coming soon',
    art: 'clock',
    body: 'Alarm-clock red on pitch black. For the hour when the whole street is dark and yours is the only window still lit.',
  },
  {
    tag: 'Drop 03',
    name: 'No Signal',
    status: 'Coming soon',
    art: 'signal',
    body: 'Zero bars, zero notifications. Flip-phone silver and static grey, for the nights nobody can reach you and you like it that way.',
  },
];

export default function Home() {
  return (
    <Shell>
      <section className="hero hero-full" id="top">
        <div className="sky" aria-hidden="true">
          <Galaxy hueShift={250} saturation={0.35} density={1.2} glowIntensity={0.35} twinkleIntensity={0.5} starSpeed={0.3} rotationSpeed={0.04} mouseRepulsion repulsionStrength={1.5} />
        </div>
        <div className="hero-center">
          <p className="kicker"><ShinyText text="Est. 2026 · Offline on purpose" color="#a49dbd" shineColor="#ffffff" speed={3} /></p>
          <h1 className="word">
            <DecryptedText text="HEVZIO" animateOn="view" sequential revealDirection="start" speed={60} characters="HEVZIO✦★☆*+#" />
          </h1>
          <p className="lede">A clothing label for the hours after midnight. For late drives, empty parking lots and the people who come alive when everyone else is asleep.</p>
          <div className="ctas center">
            <Magnet padding={60} magnetStrength={3}>
              <StarBorder as={Link} to="/shop" color="#c9b8ff" stars={2} sparkle radius={999} className="cta">Enter the shop</StarBorder>
            </Magnet>
            <a className="ghost" href="#story">Read the story</a>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <ScrollVelocity texts={['OFFLINE ON PURPOSE ✦ HEVZIO ✦ AFTER HOURS ✦ ', 'NIGHT-SKY DYED ✦ QUIET STARS ✦ EST 2026 ✦ ']} velocity={60} className="mq" />
      </div>

      <StoneWord />

      <section className="story" id="story">
        <div className="wrap story-grid">
          <div>
            <h2>Born at 2:47 AM.</h2>
          </div>
          <div className="story-body">
            <p>HEVZIO started the way most good ideas do: way too late at night, with a phone face-down on the table and nothing but a sketchbook and a half-finished playlist.</p>
            <p>We grew up on flip phones, burned CDs and long rides home under orange streetlights. Those nights felt bigger than the days. Nobody was watching, nobody was posting, and everything felt possible.</p>
            <p>So we started making clothes that feel like that. Pieces dyed like a cloudy sky, printed with stars you only catch up close, and cut heavy enough to live in. Clothes for being somewhere, not for being seen.</p>
            <p className="sign">Offline on purpose.</p>
          </div>
        </div>
      </section>

      <HiddenSky />

      <section className="beliefs">
        <div className="wrap">
          <h2>What we stand for</h2>
          <div className="belief-grid">
            {BELIEFS.map((b) => (
              <article key={b.title} className="belief">
                <span className="star" aria-hidden="true">✦</span>
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="chapters" id="chapters">
        <div className="wrap">
          <h2>The drops</h2>
          <p className="note">Every HEVZIO collection is a chapter, named after a feeling from the night.</p>
          <div className="chapter-list">
            {CHAPTERS.map((c) => (
              <article key={c.tag} className={`chapter ${c.status === 'Out now' ? 'live' : ''}`}>
                <div className="ch-tag">
                  {c.tag}
                  <DropArt kind={c.art} />
                </div>
                <div className="ch-main">
                  <h3>{c.name}</h3>
                  <p>{c.body}</p>
                </div>
                <div className="ch-status">{c.status}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <NightCity />

      <section className="enter">
        <div className="wrap enter-in">
          <div className="enter-badge" aria-hidden="true">
            <CircularText text="AFTER ✦ HOURS ✦ DROP ✦ 01 ✦ " size={170} fontSize={14} spinDuration={20} onHover="speedUp" color="#efeaff" />
          </div>
          <div>
            <h2>The sky is open.</h2>
            <p>Drop 01 is live. Pick your colorway before the night ends.</p>
            <Magnet padding={50} magnetStrength={3}>
              <StarBorder as={Link} to="/shop" color="#c9b8ff" stars={2} sparkle radius={999} className="cta">Shop After Hours</StarBorder>
            </Magnet>
          </div>
        </div>
      </section>
    </Shell>
  );
}

/** Small moving picture for each drop. */
function DropArt({kind}) {
  if (kind === 'clock') return <span className="art art-clock" aria-hidden="true">3<b>:</b>00</span>;
  if (kind === 'signal') return <span className="art art-signal" aria-hidden="true"><i /><i /><i /><i /></span>;
  return <span className="art art-moon" aria-hidden="true" />;
}
