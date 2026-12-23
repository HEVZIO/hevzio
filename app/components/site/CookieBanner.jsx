import {useEffect, useState} from 'react';
import {Link} from 'react-router';
import {forgetUtm, rememberUtm} from '~/lib/utm.js';

const KEY = 'hevzio-cookies';
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Hands the choice to Shopify, which then switches its own tracking on or off. */
function tellShopify(ok) {
  const send = () =>
    window.Shopify?.customerPrivacy?.setTrackingConsent?.({analytics: ok, marketing: ok, preferences: ok, sale_of_data: ok}, (result) => {
      if (result?.error) console.error(result.error);
    });
  if (window.Shopify?.customerPrivacy?.setTrackingConsent) send();
  else document.addEventListener('shopifyCustomerPrivacyApiLoaded', send, {once: true});
}

export const openCookieSettings = () => dispatchEvent(new Event('hevzio:cookies'));

export function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const choice = read();
    if (choice === 'no') forgetUtm();
    else rememberUtm(location.search);
    // A saved "no" is repeated in case Shopify's own record has expired.
    if (choice === 'no') tellShopify(false);
    const show = () => setOpen(true);
    const id = choice ? 0 : setTimeout(show, 1500);
    addEventListener('hevzio:cookies', show);
    return () => {
      clearTimeout(id);
      removeEventListener('hevzio:cookies', show);
    };
  }, []);

  const choose = (ok) => {
    try {
      localStorage.setItem(KEY, ok ? 'yes' : 'no');
    } catch {
      // Without storage the banner simply asks again next time.
    }
    if (!ok) forgetUtm();
    tellShopify(ok);
    setOpen(false);
  };

  if (!open) return null;
  return (
    <section className="cookies" aria-label="Cookies">
      <p>
        <b>Cookies.</b> We use them to keep your bag working and to see how the site is used. Say no and we keep only the ones the shop needs. <Link to="/policies/privacy-policy">Privacy policy</Link>
      </p>
      <div>
        <button type="button" className="pill" onClick={() => choose(false)}>No thanks</button>
        <button type="button" className="pill solid" onClick={() => choose(true)}>That’s fine</button>
      </div>
    </section>
  );
}
