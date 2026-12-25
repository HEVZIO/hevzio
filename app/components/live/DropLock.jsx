import {useEffect, useRef, useState} from 'react';
import {Link, useFetcher} from 'react-router';
import {Icon} from '~/components/site/Icons.jsx';
import {NotifySwitch} from './notify.jsx';
import {isChristmas} from '~/lib/christmas.js';
import {CONTACT_EMAIL} from '~/lib/siteInfo.js';

const WORD = 'AFTERHOURS';
const GLYPHS = '#%&$@*+=?!<>/\\{}[]01X7ΔΞΛ§¥';
const KEY = 'hevzio-line';
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
const cipher = (n) => Array.from({length: n}, glyph).join('');

const readPass = () => {
  try {
    const pass = JSON.parse(localStorage.getItem(KEY));
    return pass?.at && pass?.email ? pass : null;
  } catch {
    return null;
  }
};
const mask = (email) => email.replace(/^(.)[^@]*/, '$1•••');
const PROBLEMS = {
  email: 'That email doesn’t look right. Check it and try again.',
  busy: 'The line isn’t answering right now, so you’re not in yet. Try again in a moment.',
};

/** The lines the terminal has printed so far. */
function Log({lines}) {
  return (
    <div className="tm-log" aria-hidden="true">
      {lines.map((l) => <p key={l}>{l}</p>)}
    </div>
  );
}

/**
 * The way into the line. One tap types an encrypted password by itself, cracks it, and opens the line,
 * where an email saves the visitor's place. `onStep` hears about every stage.
 */
export function DropLock({onStep}) {
  // locked, typing, cracking, open, in
  const [step, setStep] = useState('locked');
  const [code, setCode] = useState('');
  const [solved, setSolved] = useState(0);
  const [seen, setSeen] = useState(true);
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState(null);
  const fetcher = useFetcher();
  const input = useRef(null);
  const tell = useRef(onStep);
  tell.current = onStep;
  const busy = fetcher.state !== 'idle';

  // Someone who already joined comes back to their pass.
  useEffect(() => {
    const saved = readPass();
    if (!saved) return;
    setPass(saved);
    setStep('in');
  }, []);

  useEffect(() => tell.current?.(step), [step]);

  useEffect(() => {
    if (step !== 'typing' && step !== 'cracking') return undefined;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let id = 0;
    let n = 0;
    if (step === 'typing') {
      const key = () => {
        n += 1;
        setCode(cipher(calm ? WORD.length : n));
        if (calm || n >= WORD.length) id = setTimeout(() => setStep('cracking'), 420);
        // Uneven, the way fingers type.
        else id = setTimeout(key, 70 + Math.random() * 110);
      };
      id = setTimeout(key, 260);
    } else {
      const turn = () => {
        n += 1;
        const done = calm ? WORD.length : Math.floor(n / 4);
        setSolved(done);
        setCode(WORD.slice(0, done) + cipher(Math.max(0, WORD.length - done)));
        if (done >= WORD.length) {
          id = setTimeout(() => setStep('open'), 900);
        } else id = setTimeout(turn, 42);
      };
      turn();
    }
    return () => clearTimeout(id);
  }, [step]);

  useEffect(() => {
    if (step === 'open') input.current?.focus({preventScroll: true});
  }, [step]);

  useEffect(() => {
    if (busy || !fetcher.data?.ok || step !== 'open') return;
    const next = {at: fetcher.data.at, email: mask(email.trim())};
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Private windows may refuse. The place in line is saved in the store either way.
    }
    setPass(next);
    setStep('in');
  }, [busy, fetcher.data, email, step]);

  const start = () => {
    setCode('');
    setSolved(0);
    setStep('typing');
  };
  const problem = !busy && fetcher.data && !fetcher.data.ok ? PROBLEMS[fetcher.data.problem] ?? PROBLEMS.busy : '';
  const running = step === 'typing' || step === 'cracking';
  const cracked = solved >= WORD.length;

  if (step === 'in' && pass) {
    const at = new Date(pass.at);
    return (
      <>
        <Log lines={['> join --line starfault', 'saved. position locked.']} />
        <h1>You’re in line</h1>
        <div className="tm-pass" role="status">
          <div><small>pass</small><b>{pass.email}</b></div>
          <div><small>joined</small><b>{at.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}, {at.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit', second: '2-digit'})}</b></div>
        </div>
        <p>We’ll email you when the drop opens.</p>
        <NotifySwitch />
        <button type="button" className="tm-link" onClick={() => { setEmail(''); fetcher.reset?.(); setStep('open'); setPass(null); try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ } }}>Use a different email</button>
      </>
    );
  }
  if (step === 'open') {
    return (
      <>
        <Log lines={['> unlock --key **********', 'password accepted.']} />
        <h1>Access granted</h1>
        <fetcher.Form method="post" action="/line" className="tm-form" noValidate>
          <label htmlFor="line-email">Your email saves your place in line.</label>
          <div className="tm-row">
            <span aria-hidden="true">&gt;</span>
            <input ref={input} id="line-email" type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email" inputMode="email" maxLength={200} aria-invalid={Boolean(problem)} aria-describedby="line-problem" />
            <input className="line-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button type="submit" className="tm-btn" disabled={busy || !email.trim()} aria-busy={busy}>{busy ? 'Joining…' : 'Join the line'}</button>
          </div>
          <p id="line-problem" className="line-problem" role="alert">
            {problem}
            {problem === PROBLEMS.busy && <> Or <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Put me in line for the drop')}`}>email us</a> to be added.</>}
          </p>
          <small>By joining you agree to get emails from Starfault. Unsubscribe any time. <Link to="/policies/privacy-policy">Privacy policy</Link></small>
        </fetcher.Form>
      </>
    );
  }
  return (
    <>
      <Log lines={running ? ['> connect starfault.line', 'secure channel open.', '> unlock --key'] : ['> connect starfault.line', isChristmas() ? 'site offline. merry christmas.' : 'site offline. line is open.']} />
      <h1>Get in line</h1>
      {running ? (
        <div className={`lock-box ${cracked ? 'cracked' : ''}`}>
          <span className="lock-code" aria-hidden="true">
            {Array.from({length: WORD.length}, (_, i) => (
              <span key={i} className={i < solved ? 'on' : ''}>{i < code.length ? (seen || i < solved ? code[i] : '•') : i === code.length ? '_' : ''}</span>
            ))}
          </span>
          <button type="button" className="lock-eye" onClick={() => setSeen((s) => !s)} aria-pressed={seen} aria-label="Show password"><Icon name={seen ? 'eyeOff' : 'eye'} /></button>
          <span className="lock-status" role="status">{cracked ? 'Password accepted' : step === 'cracking' ? 'Decrypting…' : 'Typing encrypted password…'}</span>
          <span className="lock-meter" aria-hidden="true"><i style={{transform: `scaleX(${step === 'cracking' ? solved / WORD.length : 0})`}} /></span>
        </div>
      ) : (
        <>
          <p>The site is down until the next drop. Crack the password to get in line.</p>
          <button type="button" className="tm-btn tm-start" onClick={start}><Icon name="lock" />Enter password</button>
        </>
      )}
    </>
  );
}
