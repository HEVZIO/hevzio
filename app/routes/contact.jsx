import {useState} from 'react';
import {Link} from 'react-router';
import {Backdrop} from '~/components/live/Backdrop.jsx';
import {Shell} from '~/components/Shell.jsx';
import {CopyButton} from '~/components/site/ui.jsx';
import {CONTACT_EMAIL} from '~/lib/siteInfo.js';
import siteStyles from '~/styles/site.css?url';

export const links = () => [{rel: 'stylesheet', href: siteStyles}];
export const meta = () => [{title: 'Contact | Starfault'}, {name: 'description', content: 'Get in touch with Starfault about an order, a size or anything else.'}];

/** Writes the email for the visitor and opens it in their own email app, where they press send. */
export default function Contact() {
  const [form, setForm] = useState({order: '', message: ''});
  const [problem, setProblem] = useState('');
  const [opened, setOpened] = useState(false);
  const set = (e) => {
    setForm((f) => ({...f, [e.target.name]: e.target.value}));
    setProblem('');
    setOpened(false);
  };
  const send = (e) => {
    e.preventDefault();
    if (form.message.trim().length < 5) {
      setProblem('Tell us a little more first, so we can help.');
      e.currentTarget.message.focus();
      return;
    }
    const subject = form.order.trim() ? `Order ${form.order.trim()}` : 'Message from the Starfault site';
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(form.message.trim())}`;
    setOpened(true);
  };
  return (
    <Shell>
      <section className="shop-page plain backed">
        <Backdrop kind="ripples" />
        <div className="wrap narrow">
          <h1>Contact</h1>
          <p className="note">Question about a size or an order? Check the <Link to="/faq">common questions</Link>, or write to us.</p>
          <div className="mail-row">
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <CopyButton text={CONTACT_EMAIL} label="Copy email" done="Email address copied" />
          </div>
          <form className="contact-form" onSubmit={send} noValidate>
            <label>Order number <small>(if you have one)</small><input name="order" value={form.order} onChange={set} autoComplete="off" maxLength={40} /></label>
            <label>Your message<textarea name="message" rows={6} value={form.message} onChange={set} aria-invalid={Boolean(problem)} aria-describedby="contact-problem" maxLength={1500} /></label>
            <p id="contact-problem" className="field-error" role="alert">{problem}</p>
            <button type="submit" className="add">Open in my email app</button>
          </form>
          {opened && (
            <div className="state success" role="status">
              <b>Your email is ready.</b>
              <p>Press send in your email app to finish. Nothing opened? Copy our address above and write from any email account.</p>
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}
