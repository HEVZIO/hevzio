# HEVZIO Hydrogen site: how to put it online

This folder is your HEVZIO website as a Shopify Hydrogen project. It has the same React Bits animations as the preview, and it uses your real Shopify store for the hoodie, the bag and checkout.

## Before you start (in Shopify admin)

1. **Show the hoodie on the Hydrogen storefront.** Go to Products → After Hours Hoodie → Sales channels (or "Publishing") and turn on your Hydrogen storefront. If you skip this, the site loads but shows no products.
2. **Add the hoodie photos** (optional but recommended). On the same product page, upload the photos under Media, then click each color variant and choose its photo. Until you do, the site uses the photos bundled in `public/img`.

## Option A: put it online from your computer

1. Install Node.js (the "LTS" version) from https://nodejs.org
2. Unzip this folder, open a terminal in it, and run these one at a time:

```
npm install
npx shopify hydrogen link
npx shopify hydrogen deploy
```

- `link` opens a browser so you can log in to Shopify. Pick the HEVZIO store, then your Hydrogen storefront.
- `deploy` uploads the site and prints its web address.

To test it on your computer first, run `npx shopify hydrogen dev` after `link` and open the address it prints.

## Option B: put it online from GitHub (no terminal)

1. Create a GitHub account at https://github.com/signup and a new repository.
2. Upload everything in this folder to that repository ("Add file" → "Upload files").
3. In Shopify admin, open the Hydrogen channel, open your storefront, and connect it to that repository.
4. Shopify builds and publishes the site. Every time you change a file on GitHub, it publishes again.

## Good to know

- On a Shopify trial, only you can see the site, while logged in. Pick a paid plan to make it public.
- The product the page sells is set at the top of `app/routes/_index.jsx` (`PRODUCT_HANDLE`).
- Prices, colors, sizes, stock and photos all come from Shopify, so change them in Shopify admin, not in the code.
- The animations are React Bits components in `app/components/rb`.
