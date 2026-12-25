import {useCallback, useEffect, useRef, useState} from 'react';

const KEY = 'stunna-notify';
const PICTURE = {icon: '/img/notify.png', badge: '/img/notify.png'};
const wanted = () => {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};
const remember = (value) => {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Private windows may refuse. The choice then lasts for this visit only.
  }
};

/** Phones only show notifications through the saved script, so everything goes through it. */
async function show(title, body, tag) {
  const worker = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  await worker.showNotification(title, {body, tag, ...PICTURE});
  return worker;
}

/**
 * Watches the line while someone waits. `line` is how many people are in it, or null while that isn't known.
 * When `active`, it also watches the site's switch: `open` turns true the moment it opens, and if they turned
 * notifications on they get one, even while they are in another tab or app.
 */
export function useOpening(active) {
  const [open, setOpen] = useState(false);
  const [line, setLine] = useState(null);
  useEffect(() => {
    if (open) return undefined;
    let gone = false;
    const ask = async () => {
      try {
        const {open: now, line: count} = await (await fetch('/status')).json();
        if (gone) return;
        if (Number.isInteger(count)) setLine(count);
        if (!now || !active) return;
        setOpen(true);
        document.title = '★ Starfault is open';
        if (wanted() && Notification?.permission === 'granted') await show('Starfault is open', 'The line is moving. Get in before it sells out.', 'stunna-open');
      } catch {
        // Offline for a moment. The next check tries again.
      }
    };
    ask();
    const id = setInterval(ask, 20000);
    const back = () => !document.hidden && ask();
    document.addEventListener('visibilitychange', back);
    return () => {
      gone = true;
      clearInterval(id);
      document.removeEventListener('visibilitychange', back);
    };
  }, [active, open]);
  return {open, line};
}

/** The on and off switch for notifications. Turning it on sends one straight away, so people see that it works. */
export function NotifySwitch() {
  // checking, none (this browser can't), off, on, blocked, failed
  const [state, setState] = useState('checking');
  const [busy, setBusy] = useState(false);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) setState('none');
    else if (Notification.permission === 'denied') setState('blocked');
    else setState(wanted() && Notification.permission === 'granted' ? 'on' : 'off');
    return () => {
      live.current = false;
    };
  }, []);

  const flip = useCallback(async () => {
    if (state === 'on') {
      remember('off');
      setState('off');
      try {
        const worker = await navigator.serviceWorker.getRegistration('/sw.js');
        await worker?.periodicSync?.unregister('stunna-drop');
      } catch {
        // Nothing was scheduled.
      }
      return;
    }
    setBusy(true);
    let next = 'failed';
    try {
      const answer = await Notification.requestPermission();
      if (answer === 'granted') {
        const worker = await show('You’re on the list', 'This is what it looks like when the line opens.', 'stunna-test');
        remember('on');
        next = 'on';
        // Only some browsers allow checks while the tab is closed. The rest rely on the open tab and the email.
        worker.periodicSync?.register('stunna-drop', {minInterval: 3600000}).catch(() => {});
      } else next = answer === 'denied' ? 'blocked' : 'off';
    } catch (error) {
      console.error(error);
    }
    if (live.current) {
      setState(next);
      setBusy(false);
    }
  }, [state]);

  const words = {
    checking: 'Get a ping the second the line opens.',
    off: 'Get a ping the second the line opens.',
    on: 'On. Keep this tab open in the background and we’ll ping you when the line opens.',
    blocked: 'Your browser is blocking them. Allow notifications for this site in its settings, then reload.',
    none: 'This browser can’t show them. Join the line with your email instead.',
    failed: 'That didn’t work. Try again in a moment.',
  }[state];

  return (
    <div className="ntf">
      <div>
        <b id="ntf-name">Notifications</b>
        <p id="ntf-words" role="status">{words}</p>
      </div>
      {state !== 'none' && state !== 'blocked' && (
        <button type="button" className="ntf-switch" role="switch" aria-checked={state === 'on'} aria-labelledby="ntf-name" aria-describedby="ntf-words" disabled={busy || state === 'checking'} onClick={flip}><i /></button>
      )}
    </div>
  );
}
