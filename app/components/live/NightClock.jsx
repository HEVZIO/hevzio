import {useEffect, useState} from 'react';

/** The visitor's own time in the nav. It lights up between 10 PM and 5 AM. */
export function NightClock() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return <span className="nclock" aria-hidden="true" />;
  const h = now.getHours();
  const after = h >= 22 || h < 5;
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return (
    <span className={`nclock ${after ? 'after' : ''}`} title={after ? 'It is after hours' : 'After hours starts at 10 PM'}>
      <i aria-hidden="true" />
      {h % 12 || 12}
      <b className={now.getSeconds() % 2 ? 'off' : ''}>:</b>
      {minutes} {h < 12 ? 'AM' : 'PM'}
    </span>
  );
}
