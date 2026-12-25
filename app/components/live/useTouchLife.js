import {useEffect} from 'react';

/**
 * Keeps the visuals alive under a finger.
 * Once a phone starts scrolling, the browser stops sending pointer events, so the scenes go quiet.
 * Touch events keep coming, so those are passed on as pointer moves. Scrolling also wakes
 * whichever card is nearest the middle of the screen, since phones have no hover.
 */
export function useTouchLife() {
  useEffect(() => {
    if (!matchMedia('(any-pointer: coarse)').matches) return undefined;
    let scrolling = false;
    let raf = 0;
    let awake = null;

    const pass = (type, touch) =>
      touch.target.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: touch.clientX, clientY: touch.clientY, pointerType: 'touch', isPrimary: true}));
    const taken = (e) => {
      if (e.isTrusted && e.pointerType === 'touch') scrolling = true;
    };
    const start = () => (scrolling = false);
    const move = (e) => {
      if (scrolling && e.touches.length === 1) pass('pointermove', e.touches[0]);
    };
    const end = (e) => {
      if (scrolling && e.changedTouches[0]) pass('pointercancel', e.changedTouches[0]);
      scrolling = false;
    };

    const wake = () => {
      raf = 0;
      let best = null;
      let bestGap = innerHeight * 0.3;
      if (matchMedia('(hover: none)').matches) {
        for (const card of document.querySelectorAll('a.chapter, .belief')) {
          const box = card.getBoundingClientRect();
          const gap = Math.abs(box.top + box.height / 2 - innerHeight / 2);
          if (gap < bestGap) [best, bestGap] = [card, gap];
        }
      }
      if (awake !== best) {
        awake?.classList.remove('awake');
        best?.classList.add('awake');
        awake = best;
      }
      if (best) {
        // The light slides through the card as it passes the middle of the screen.
        const box = best.getBoundingClientRect();
        const along = Math.min(1, Math.max(0, 0.5 + (innerHeight / 2 - box.top - box.height / 2) / (box.height * 1.4)));
        best.style.setProperty('--px', `${along * 100}%`);
        best.style.setProperty('--py', '40%');
      }
    };
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(wake);
    };

    const quiet = {passive: true};
    addEventListener('pointercancel', taken, quiet);
    addEventListener('touchstart', start, quiet);
    addEventListener('touchmove', move, quiet);
    addEventListener('touchend', end, quiet);
    addEventListener('touchcancel', end, quiet);
    addEventListener('scroll', scroll, quiet);
    scroll();
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointercancel', taken);
      removeEventListener('touchstart', start);
      removeEventListener('touchmove', move);
      removeEventListener('touchend', end);
      removeEventListener('touchcancel', end);
      removeEventListener('scroll', scroll);
    };
  }, []);
}
