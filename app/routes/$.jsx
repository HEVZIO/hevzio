/** Any address that doesn't exist. Having a route here lets the root check the "Coming soon" switch first. */
export async function loader({request}) {
  throw new Response(`${new URL(request.url).pathname} not found`, {status: 404});
}

export default function CatchAll() {
  return null;
}
