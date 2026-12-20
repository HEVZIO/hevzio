import {CartForm} from '@shopify/hydrogen';
import {data, redirect} from 'react-router';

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
  switch (action) {
    case CartForm.ACTIONS.LinesAdd:
      result = await cart.addLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesUpdate:
      result = await cart.updateLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesRemove:
      result = await cart.removeLines(inputs.lineIds);
      break;
    default:
      throw new Error(`${action} cart action is not supported`);
  }

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(cartId) : new Headers();

  return data(
    {cart: result?.cart, errors: result?.errors},
    {status: 200, headers},
  );
}
