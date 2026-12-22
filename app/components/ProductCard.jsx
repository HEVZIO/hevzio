import {Link} from 'react-router';
import {Money} from '@shopify/hydrogen';
import TiltedCard from '~/components/rb/TiltedCard.jsx';
import {BuyControls, useProductSelection} from '~/components/ProductBuy.jsx';

export function ProductCard({product}) {
  const sel = useProductSelection(product);
  const to = `/products/${product.handle}`;

  return (
    <article className="card">
      <Link to={to} className="card-link" aria-label={`View ${product.title}`} prefetch="intent">
        <TiltedCard imageSrc={sel.image} altText={[sel.color, product.title].filter(Boolean).join(' ')} containerHeight="auto" imageHeight="100%" imageWidth="100%" rotateAmplitude={9} scaleOnHover={1.03} showTooltip={false} flipOnClick={false} radius={16} glareColor="#c9b8ff" />
      </Link>
      <div className="meta">
        <div>
          <h3><Link to={to} prefetch="intent">{product.title}</Link></h3>
          {sel.color && <p>{sel.color}</p>}
        </div>
        <strong><Money data={sel.price} /></strong>
      </div>
      <BuyControls product={product} sel={sel} />
    </article>
  );
}
