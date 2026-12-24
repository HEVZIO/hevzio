import {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {useNavigation} from 'react-router';
import {Icon} from './Icons.jsx';

const ToastContext = createContext(() => {});
/** toast('Added', 'success') or toast('That did not work', 'error') */
export const useToast = () => useContext(ToastContext);

/** Short messages that confirm something worked, or say plainly that it didn't. */
export function ToastProvider({children}) {
  const [note, setNote] = useState(null);
  const timer = useRef(0);
  const show = useCallback((text, kind = 'success') => {
    clearTimeout(timer.current);
    setNote({text, kind, id: Date.now()});
    timer.current = setTimeout(() => setNote(null), kind === 'error' ? 8000 : 3600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" role={note?.kind === 'error' ? 'alert' : 'status'}>
        {note && (
          <div key={note.id} className={`toast ${note.kind}`}>
            <Icon name={note.kind === 'error' ? 'alert' : 'check'} />
            <span>{note.text}</span>
            <button type="button" onClick={() => setNote(null)} aria-label="Dismiss"><Icon name="close" /></button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function CopyButton({text, label, done = 'Copied', className = ''}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const id = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(id);
  }, [copied]);
  const copy = async () => {
    const value = typeof text === 'function' ? text() : text;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast(done);
    } catch {
      toast(`Your browser blocked copying. Here it is: ${value}`, 'error');
    }
  };
  return (
    <button type="button" className={`pill copy ${copied ? 'done' : ''} ${className}`} onClick={copy}>
      <Icon name={copied ? 'check' : 'copy'} />
      {copied ? 'Copied' : label}
    </button>
  );
}

/** Asks before doing something that can't be undone with one tap. */
export function ConfirmModal({open, title, body, yes, no = 'Keep it', onYes, onNo}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} className="confirm" aria-labelledby="confirm-title" onCancel={(e) => { e.preventDefault(); onNo(); }}>
      <h2 id="confirm-title">{title}</h2>
      <p>{body}</p>
      <div className="confirm-row">
        <button type="button" className="pill" onClick={onNo}>{no}</button>
        <button type="button" className="add" onClick={onYes}>{yes}</button>
      </div>
    </dialog>
  );
}

/** Two thin bars at the very top: how far down the page you are, and a moving one while the next page loads. */
export function ProgressBars() {
  const ref = useRef(null);
  const loading = useNavigation().state !== 'idle';
  useEffect(() => {
    let raf = 0;
    const paint = () => {
      raf = 0;
      const room = document.documentElement.scrollHeight - innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${room > 0 ? Math.min(1, scrollY / room) : 0})`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    on();
    addEventListener('scroll', on, {passive: true});
    addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
    };
  }, []);
  return (
    <div className="bars-top">
      <div ref={ref} className="read-bar" aria-hidden="true" />
      {loading && <div className="load-bar" role="progressbar" aria-label="Loading the next page" />}
    </div>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(scrollY > innerHeight * 1.2);
    on();
    addEventListener('scroll', on, {passive: true});
    return () => removeEventListener('scroll', on);
  }, []);
  const go = () => {
    scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    document.querySelector('.nav .logo')?.focus({preventScroll: true});
  };
  return <button type="button" className={`to-top ${show ? 'show' : ''}`} onClick={go} aria-label="Back to top" tabIndex={show ? 0 : -1}><Icon name="up" /></button>;
}

/** Black ink on white is the default look. Dark mode is the same print reversed. */
export function ThemeToggle({withLabel = false}) {
  const [light, setLight] = useState(true);
  useEffect(() => {
    const read = () => setLight(document.documentElement.dataset.theme === 'light');
    read();
    addEventListener('hevzio:theme', read);
    return () => removeEventListener('hevzio:theme', read);
  }, []);
  const flip = () => {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('stunna-theme', next);
    } catch {
      // Private windows may refuse. The choice then lasts for this visit only.
    }
    dispatchEvent(new Event('hevzio:theme'));
  };
  return (
    <button type="button" className={withLabel ? 'pill' : 'icon-btn theme-btn'} role="switch" aria-checked={!light} aria-label="Dark mode" onClick={flip}>
      <Icon name={light ? 'moon' : 'sun'} />
      {withLabel && (light ? 'Dark mode' : 'Light mode')}
    </button>
  );
}

export function FaqList({items}) {
  return (
    <div className="faq-list">
      {items.map((f) => (
        <details key={f.id} id={f.id} className="faq">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
