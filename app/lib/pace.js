/**
 * Says when the next frame is due, so drawing keeps an even `fps` on any screen.
 * Phones run at 30, 60 or 120 frames a second depending on model and battery mode, and simply waiting
 * "at least so long" between frames drops to half speed on some of them.
 */
export function pacer(fps) {
  const gap = 1000 / fps;
  let next = 0;
  return (now) => {
    if (now < next - 2) return false;
    next = Math.max(next + gap, now);
    return true;
  };
}

/**
 * Watches how often the screen really refreshes and calls `slower` when it can't keep up.
 * 30 a second is fine (that is what an iPhone does in Low Power Mode), so only less than that counts.
 */
export function watchSpeed(slower) {
  let last = 0;
  let sum = 0;
  let n = 0;
  return (now) => {
    const gap = now - last;
    last = now;
    if (gap > 250) return void (sum = n = 0);
    sum += gap;
    if (++n < 40) return undefined;
    if (sum / n > 38) slower();
    sum = n = 0;
    return undefined;
  };
}

/** Gives a page's graphics memory back once its canvas is gone. Phones only allow a few of these at a time. */
export function freeGraphics(canvas, gl) {
  setTimeout(() => {
    if (!canvas.isConnected) gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }, 0);
}
