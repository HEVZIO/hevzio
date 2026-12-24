import {Link} from 'react-router';
import {Mark} from './Mark.jsx';

/** What visitors see when a page is missing or won't open. */
export function NotHere({status}) {
  const missing = status === 404;
  return (
    <main className="not-here">
      <img src="/img/scene/stars.webp" alt="" />
      <Link to="/" className="logo"><Mark /></Link>
      <div>
        <p className="nh-code">{status}</p>
        <h1>{missing ? 'Nothing out here.' : 'This page didn’t open.'}</h1>
        <p>{missing ? 'That page doesn’t exist, or it moved.' : 'Try again in a moment.'}</p>
        <p className="nh-links"><Link to="/shop" className="pill solid">Go to the shop</Link><Link to="/" className="pill">Home</Link><Link to="/contact" className="pill">Contact</Link></p>
      </div>
    </main>
  );
}
