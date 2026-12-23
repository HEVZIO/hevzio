import {CartForm} from '@shopify/hydrogen';
import {data, redirect} from 'react-router';
import {utmAttributes} from '~/lib/utm.js';

// The bag lives in a drawer on the home page, so /cart only handles cart changes.
export async function loader() {
  return redirect('/#bag');
}

/**
 * @param {import('react-router').ActionFunctionArgs & {context: any}} args
 */
export async function action({request, context}) {
  const {cart} = context;
  const formData = await request.formData();
  const {action, inputs} = CartForm.getFormInput(formData);

  let result;
  try {
    result = await change(action, inputs, cart);
    // Note on the order which ad or link the visitor came from.
    const utm = action === CartForm.ACTIONS.LinesAdd ? utmAttributes(request) : [];
    if (utm.length && result?.cart?.id) {
      await cart.updateAttributes(utm, {cartId: result.cart.id}).catch((error) => console.error(error));
    }
  } catch (error) {
    if (error instanceof Response) throw error;
    console.error(error);
    return data({cart: null, errors: [{message: 'The bag could not be reached.'}]}, {status: 200});
  }

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(cartId) : new Headers();

  return data(
    {cart: result?.cart, errors: result?.errors?.length ? result.errors : result?.userErrors},
    {status: 200, headers},
  );
}

function change(action, inputs, cart) {
  switch (action) {
    case CartForm.ACTIONS.LinesAdd:
      return cart.addLines(inputs.lines);
    case CartForm.ACTIONS.LinesUpdate:
      return cart.updateLines(inputs.lines);
    case CartForm.ACTIONS.LinesRemove:
      return cart.removeLines(inputs.lineIds);
    default:
      throw new Error(`${action} cart action is not supported`);
  }
}
