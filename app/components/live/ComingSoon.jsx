import {useRef, useState} from 'react';
import {Mark} from '~/components/site/Mark.jsx';
import {Arcade} from '~/components/games/Arcade.jsx';
import {LightString} from '~/components/christmas/LightString.jsx';
import {SnowCap} from '~/components/christmas/SnowCap.jsx';
import {TreeLine} from '~/components/christmas/TreeLine.jsx';
import {isChristmas} from '~/lib/christmas.js';
import {DropLock} from './DropLock.jsx';
import {GlyphRain} from './GlyphRain.jsx';
import {LineCount} from './LineCount.jsx';
import {useOpening} from './notify.jsx';

/**
 * What visitors see while the site is closed: a terminal that lets them into the line, and games for the wait.
 * `watch` is off on the preview page, since the site is usually open while someone looks at that.
 */
export function ComingSoon({watch = true}) {
  const surge = useRef(0);
  const [step, setStep] = useState('locked');
  const {open, line} = useOpening(watch);
  const christmas = isChristmas();
  const heard = (next) => {
    surge.current = next === 'cracking' ? 1 : next === 'typing' ? 0.45 : 0;
    setStep(next);
  };
  return (
    <main className="soon">
      <div className="soon-top">
        <GlyphRain surge={surge} />
        {christmas && <TreeLine />}
        {christmas && <LightString />}
        <Mark className="soon-mark" />
        <section className={`tm ${step}`} aria-label="The line">
          {christmas && <SnowCap />}
          <div className="tm-bar" aria-hidden="true"><span>starfault://line</span><span>{open ? 'open' : step === 'in' ? 'in line' : step === 'open' ? 'unlocked' : 'locked'}</span></div>
          <div className="tm-body">
            {open ? (
              <>
                <h1>We’re open</h1>
                <p>The line is moving.</p>
                <a className="tm-btn tm-start" href="/">Enter the site</a>
              </>
            ) : <DropLock onStep={heard} />}
          </div>
          {!open && <LineCount count={line} />}
        </section>
        <a className="soon-down" href="#games">Play while you wait</a>
      </div>
      <section className="soon-games" id="games">
        <h2>Play while you wait</h2>
        <Arcade />
      </section>
    </main>
  );
}
