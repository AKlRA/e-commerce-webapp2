# Mitti — Handmade Ceramics E-commerce Template

A frontend store template for a ceramics studio, branded **Mitti** (Hindi for clay/earth). The shape language, layout and typography are modelled on [toyto.de](https://toyto.de): giant geometric wordmark, sharp square tiles, one grotesk family with italic letters mixed into headlines, clean outline illustrations of vessels. Colours, photos, illustrations and copy are Mitti's own. See [`design-system/mitti/MASTER.md`](design-system/mitti/MASTER.md).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAKlRA%2Fe-commerce-webapp2)

## Shopify theme

`shopify-theme/` holds **Mitti Kiln**, a Shopify Online Store 2.0 version of this store with real-time 3D (live-rendered vessels, a scroll-driven kiln scene and an interactive potter's wheel). See [`shopify-theme/README.md`](shopify-theme/README.md) for the upload zip, the product CSV and setup steps.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build to dist/
npm run preview  # serve the production build
```

## Deploy to Vercel

The repo includes `vercel.json` (Vite framework, `dist` output, SPA rewrites so deep links like `/product/ring-vase` work).

1. On vercel.com choose **Add New → Project** and import `AKlRA/e-commerce-webapp2` (or use the button above).
2. Keep the detected settings and press **Deploy**.

Every push to the production branch redeploys automatically.

## Features

| Area | What's there |
| --- | --- |
| **Home** | Wordmark hero, mission, terracotta split panel, scattered "What will you fill?", 4 category tiles, latest firing, "How we do it" collage |
| **Shop** (`/shop`, `/shop/:category`) | Sticky category list with counts, sort, 18 products, stock flags and stamps |
| **Product** (`/product/:slug`) | Glaze swatches (with price differences), quantity limited by stock, details table, related pieces |
| **Basket drawer** | Quantity editing, free-delivery meter, focus trap + Escape to close |
| **Checkout** | Contact, Standard / Express / Studio pickup, Indian address (PIN, state), UPI / card / COD, inline validation, discount codes, GST line |
| **Other pages** | Order confirmation, Studio (about), Delivery & returns, Care, Contact form, Terms, Privacy, 404 |

Basket, discount code and last order are saved in `localStorage`.

**Demo codes:** `FIRSTFIRE` (10% off) and `KILN15` (15% off). Free delivery over ₹3,000.

## Structure

```
src/
  brand.ts                  name, email, studio town, welcome code
  data/products.ts          categories, products, glazes, prices, codes
  context/StoreContext.tsx  basket, discounts, drawer and toast state
  components/
    Art.tsx                 wordmark, outline vessel illustrations, <Wob> italic-letter helper, <Reveal>
    Layout.tsx              announcement bar, header, mobile menu, footer, basket drawer, toast
    ProductCard.tsx, Photo.tsx
  pages/                    Home, Shop, Product, Checkout, Info (about/delivery/care/contact/legal/confirmation), NotFound
  index.css                 tokens and all styles
```

### Rebranding
Change `src/brand.ts`. The wordmark is drawn as SVG shapes for the word "mitti", so a new name needs a new `Wordmark` in `Art.tsx` (or swap in your logo SVG).

### Photos
`public/images/` holds CC0 stand-ins from the WordPress Photo Directory (sources in `public/images/CREDITS.md`), lightly colour-graded. Replace them with the studio's own photography and update `image` in `data/products.ts`.

## Design skill
The `ui-ux-pro-max` skill is vendored in `.claude/skills/ui-ux-pro-max`.

## Next steps for production
- Swap `data/products.ts` for a headless backend (Shopify Storefront API, Medusa, Saleor).
- Add a payment gateway (Razorpay or Stripe) at the place-order step in `Checkout.tsx`.
- Accounts and order history.
