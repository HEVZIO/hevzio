import {useEffect, useMemo, useRef, useState} from 'react';
import {CartForm, Money} from '@shopify/hydrogen';
import {LOCAL_IMAGES, useBag} from '~/components/Shell.jsx';
import {isHeld} from '~/lib/drops.js';
import {useToast} from '~/components/site/ui.jsx';

export const SWATCHES = {
  'Midnight Navy': '#2c3a66',
  'Deep Purple': '#5b3f8a',
  'Washed Black': '#1e1e22',
  'Storm Charcoal': '#4a4a4e',
  Burgundy: '#6e2a33',
  'Forest Sage': '#3c5540',
  'Heather Gray': '#a9adb6',
};

const opt = (v, name) => v.selectedOptions.find((o) => o.name === name)?.value;

/** Color, size and variant picking shared by the shop cards and the product page. */
export function useProductSelection(product) {
  const variants = product.variants.nodes;
  const options = product.options.filter(
    (o) => !(o.optionValues.length === 1 && o.optionValues[0].name === 'Default Title'),
  );
  const colorOpt = options.find((o) => o.name === 'Color');
  const otherOpts = options.filter((o) => o.name !== 'Color');

  const [color, setColor] = useState(colorOpt?.optionValues[0]?.name);
  // Something with only one choice is already chosen.
  const [picks, setPicks] = useState(() => Object.fromEntries(otherOpts.filter((o) => o.optionValues.length === 1).map((o) => [o.name, o.optionValues[0].name])));
  const [quantity, setQuantity] = useState(1);

  const chosen = useMemo(() => {
    const need = {...picks, ...(colorOpt ? {Color: color} : {})};
    if (options.some((o) => !need[o.name])) return null;
    return variants.find((v) => options.every((o) => opt(v, o.name) === need[o.name])) ?? null;
  }, [picks, color, options, variants, colorOpt]);

  const image =
    (colorOpt && variants.find((v) => opt(v, 'Color') === color && v.image)?.image?.url) ||
    (colorOpt && LOCAL_IMAGES[color]) ||
    product.featuredImage?.url ||
    '';
  const price = chosen?.price ?? product.priceRange.minVariantPrice;
  const missing = otherOpts.find((o) => !picks[o.name]);
  const before = (chosen ?? variants.find((v) => v.price.amount === price.amount))?.compareAtPrice;
  const was = before && Number(before.amount) > Number(price.amount) ? before : null;
  const label = otherOpts.map((o) => picks[o.name]).filter(Boolean).join(' · ');

  return {variants, colorOpt, otherOpts, color, setColor, picks, setPicks, chosen, image, price, missing, was, label, quantity, setQuantity};
}

/** Shows a spinner while adding, then says whether it worked. */
function AddButton({fetcher, title, children = 'Add to bag'}) {
  const {openBag, stopBag} = useBag();
  const toast = useToast();
  const busy = fetcher.state !== 'idle';
  const told = useRef(fetcher.data);
  useEffect(() => {
    if (busy || !fetcher.data || told.current === fetcher.data) return;
    told.current = fetcher.data;
    if (fetcher.data.errors?.length) {
      stopBag();
      toast('That didn’t go in your bag. Check your connection and try again.', 'error');
    } else toast(`${title} is in your bag`);
  }, [busy, fetcher.data, stopBag, toast, title]);
  return (
    <button type="submit" className="add" disabled={busy} aria-busy={busy} onClick={openBag}>
      {busy && <span className="spin" aria-hidden="true" />}
      {busy ? 'Adding…' : children}
    </button>
  );
}

/** Swatches, size buttons and the add-to-bag button. */
export function BuyControls({product, sel}) {
  const {variants, colorOpt, otherOpts, color, setColor, picks, setPicks, chosen, missing} = sel;
  if (isHeld(product.handle)) return <button type="button" className="add" disabled>Coming soon</button>;

  return (
    <>
      {colorOpt && colorOpt.optionValues.length > 1 && (
        <div className="swatches small" role="radiogroup" aria-label={`Color for ${product.title}`}>
          {colorOpt.optionValues.map(({name}) => (
            <button key={name} role="radio" aria-checked={color === name} aria-label={name} title={name} className={color === name ? 'on' : ''} style={{'--sw': SWATCHES[name] ?? '#555'}} onClick={() => setColor(name)} />
          ))}
        </div>
      )}

      {otherOpts.map((o) => (
        <div key={o.name} className="sizes" role="group" aria-label={`${o.name} for ${product.title}`}>
          {o.optionValues.map(({name}) => {
            const match = variants.find(
              (v) => opt(v, o.name) === name && (!colorOpt || opt(v, 'Color') === color),
            );
            const off = !match || !match.availableForSale;
            return (
              <button key={name} disabled={off} className={picks[o.name] === name ? 'on' : ''} aria-pressed={picks[o.name] === name} onClick={() => setPicks((x) => ({...x, [o.name]: name}))}>{name}</button>
            );
          })}
        </div>
      ))}

      {chosen && chosen.availableForSale ? (
        <CartForm route="/cart" action={CartForm.ACTIONS.LinesAdd} inputs={{lines: [{merchandiseId: chosen.id, quantity: 1}]}}>
          {(fetcher) => <AddButton fetcher={fetcher} title={product.title} />}
        </CartForm>
      ) : (
        <button className="add" disabled>
          {chosen ? 'Sold out' : missing ? `Choose a ${missing.name.toLowerCase()}` : 'Unavailable'}
        </button>
      )}
    </>
  );
}

/** Color, size and how many, laid out large for the product page. `nudge` goes up when someone tries to add too early. */
export function ProductPicker({product, sel, nudge = 0}) {
  const {variants, colorOpt, otherOpts, color, setColor, picks, setPicks, missing, quantity, setQuantity} = sel;
  return (
    <>
      {colorOpt && (
        <div className="pick">
          <p className="pick-name">Color <b>{color}</b></p>
          {colorOpt.optionValues.length > 1 && (
            <div className="swatches" role="group" aria-label={`Color for ${product.title}`}>
              {colorOpt.optionValues.map(({name}) => (
                <button key={name} type="button" aria-pressed={color === name} aria-label={name} title={name} className={color === name ? 'on' : ''} style={{'--sw': SWATCHES[name] ?? '#77777c'}} onClick={() => setColor(name)} />
              ))}
            </div>
          )}
        </div>
      )}
      {otherOpts.filter((o) => o.optionValues.length > 1).map((o) => {
        const need = missing?.name === o.name;
        return (
          <div key={`${o.name}${need ? nudge : ''}`} className={`pick ${need ? 'need' : ''} ${need && nudge ? 'nudge' : ''}`}>
            <p className="pick-name" role={need && nudge ? 'alert' : undefined}>{o.name} <b>{picks[o.name] ?? (nudge && need ? `Pick a ${o.name.toLowerCase()} first` : '')}</b></p>
            <div className="picks" role="group" aria-label={`${o.name} for ${product.title}`}>
              {o.optionValues.map(({name}) => {
                const off = !variants.some((v) => v.availableForSale && opt(v, o.name) === name && (!colorOpt || opt(v, 'Color') === color));
                return <button key={name} type="button" disabled={off} aria-label={off ? `${name}, sold out` : name} aria-pressed={picks[o.name] === name} onClick={() => setPicks((x) => ({...x, [o.name]: name}))}>{name}</button>;
              })}
            </div>
          </div>
        );
      })}
      <div className="pick pick-many">
        <p className="pick-name" id="many">Quantity</p>
        <div className="many" role="group" aria-labelledby="many">
          <button type="button" onClick={() => setQuantity((n) => Math.max(1, n - 1))} disabled={quantity === 1} aria-label="One less">−</button>
          <span aria-live="polite">{quantity}</span>
          <button type="button" onClick={() => setQuantity((n) => Math.min(10, n + 1))} disabled={quantity === 10} aria-label="One more">+</button>
        </div>
      </div>
    </>
  );
}

/** The button itself. Without a size it says so and calls `onMissing` instead of sitting there greyed out. */
export function AddToBag({product, sel, onMissing, withPrice = false}) {
  const {chosen, missing, variants, quantity} = sel;
  if (!variants.some((v) => v.availableForSale)) return <button type="button" className="add" disabled>Sold out</button>;
  if (missing) return <button type="button" className="add" onClick={onMissing}>Choose a {missing.name.toLowerCase()}</button>;
  if (!chosen?.availableForSale) return <button type="button" className="add" disabled>{chosen ? 'Sold out' : 'Unavailable'}</button>;
  const total = {...chosen.price, amount: String(Number(chosen.price.amount) * quantity)};
  return (
    <CartForm route="/cart" action={CartForm.ACTIONS.LinesAdd} inputs={{lines: [{merchandiseId: chosen.id, quantity}]}}>
      {(fetcher) => <AddButton fetcher={fetcher} title={product.title}>Add to bag{withPrice && <> <Money as="span" data={total} /></>}</AddButton>}
    </CartForm>
  );
}

export const PRODUCT_FIELDS = `#graphql
  fragment HevzioProduct on Product {
    id
    title
    handle
    updatedAt
    description
    descriptionHtml
    featuredImage { url altText }
    images(first: 10) { nodes { url altText } }
    priceRange { minVariantPrice { amount currencyCode } }
    options { name optionValues { name } }
    variants(first: 100) {
      nodes {
        id
        availableForSale
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
        image { url altText }
        selectedOptions { name value }
      }
    }
  }
`;
