# Mitti Kiln: Shopify theme

An Online Store 2.0 theme for a ceramics studio. It grows out of the Mitti React demo in this repo (same wordmark, palette and type), rebuilt for Shopify, with real-time 3D added.

**Upload:** `release/mitti-kiln-theme.zip` · **Products:** `data/products.csv` (18 pieces, 28 glaze variants)

## What's in it

| | |
| --- | --- |
| **Hero** | A full-bleed photograph of a terracotta bottle standing *in front of* the giant wordmark (the photo is layered with a cut-out of the bottle, the wordmark sits between them). As you scroll, the wordmark sinks behind the bottle; on desktop the layers shift apart slightly with the pointer. |
| **Kiln process** | A pinned, scroll-scrubbed scene. As you scroll, the piece is wedged, thrown on the wheel (wet clay), dried, dipped in raw glaze and fired. It glows in the kiln, and the readout climbs to 1,280°C and cools again. |
| **Wheel studio** | Interactive. Drag on the spinning clay to push and pull the wall (or use the sliders), dip it in a glaze, then press **Fire it**. Afterwards it links to the products closest to the shape you made. |
| **Product 3D** | Products tagged `shape:mug`, `shape:bowl` and so on get a "Turn in 3D" view whose glaze follows the selected variant. Shopify's own 3D model media (GLB) is supported as well. |
| **Motion** | Headlines whose words rise out of a mask, photographs that wipe open, cut-out pieces that float with the scroll, count-up numbers, a marquee that leans with scroll speed, a draggable product rail, scattered words that drift into place, parallax, and cross-fades between pages (View Transitions). |
| **Commerce** | AJAX basket drawer with a free-delivery meter and gift note, predictive search (⌘/Ctrl + K), glaze swatches mapped to variants, low-stock note, collection filters and sort without reloads, recommendations, and JSON-LD product data. |
| **Pages** | Home, product, collection, collections list, cart, search, page, contact, Studio page, blog, article, 404, password, gift card, and every customer account template. |

All 3D comes from one procedural engine (`src/kiln3d.js`). Pots are turned from a profile curve on a lathe, and a shader adds iron speckle, throwing rings, a dipped glaze line and kiln glow. No model files need hosting.

Accessibility and performance:
- `prefers-reduced-motion` turns off auto-rotation, morphing, scrubbing and reveals.
- Without WebGL, the 3D falls back to photographs.
- The 3D engine (≈130 KB gzipped) loads only on pages that use it, and only renders while it is on screen.
- Fonts are self-hosted on the Shopify CDN.
- Every control has a 44px touch target, a visible focus state and a label.
- Theme Check: 0 offenses.

## Install on a development store (about 10 minutes)

1. **Currency.** The demo prices are in rupees. In **Settings → General → Store defaults → Currency**, choose Indian Rupee (INR) before importing (a dev store with no orders can still change it).
2. **Theme.** **Online Store → Themes → Add theme → Upload zip file**, then choose `release/mitti-kiln-theme.zip`. When it has uploaded, select **Publish**, or **Customize** to look around first.
3. **Products.** **Products → Import → Add file**, choose `data/products.csv`, then **Upload and preview → Import products**. Photos are fetched from this repo on GitHub, so the repo has to stay public (or replace `Image Src` with your own URLs).
4. **Pages.** **Online Store → Pages → Add page**:
   - **Studio:** set *Theme template* to `studio` (it fills itself with the studio sections).
   - **Contact:** set *Theme template* to `contact`.
5. **Menu.** **Online Store → Navigation → Main menu**: Shop → *Collections → All products*, Studio → the Studio page, Contact → the Contact page. The footer uses the default *Footer menu*.
6. **Look at it.** Dev stores are password-protected. The password is under **Online Store → Preferences**, or use the theme preview link.

Category tiles and the wheel studio's "find similar" links use Shopify's built-in product-type URLs (`/collections/types?q=Vases`), so they work without creating collections. To use real collections instead, create smart collections with **Product type equals …** and pick them on each tile in the theme editor.

## Editing

**Your own hero photo.** In the hero section pick a landscape *Photo*, plus a *Cut-out of the piece*: the same photo exported as a PNG with everything except the piece removed (any background-removal tool works; keep the same size and framing). Then adjust *Horizontal focus* and *Wordmark position* until the piece crosses the letters where you want it.

Everything is a section with settings and blocks in the theme editor: hero photo and wordmark position, kiln steps and photos, studio glazes, marquee words, testimonials and so on.

- **Glaze colours** live in **Theme settings → Glazes** as `Name:#hex` lines. Any variant option called Glaze, Colour or Finish whose value matches a name there gets a swatch and drives the 3D glaze.
- **3D shape** per product comes from a tag. Use one of: `shape:moon`, `shape:bottle`, `shape:matka`, `shape:bowl`, `shape:shallow`, `shape:mug`, `shape:tumbler`, `shape:kulhad`, `shape:planter`, `shape:teapot`.
- **Stamps** on product cards come from tags such as `stamp:New` or `stamp:Set`.

## Development

```bash
cd shopify-theme
npm install
npm run build        # bundles src/kiln3d.js (+ three.js) into theme/assets/kiln3d.js
npm run zip          # build + package release/mitti-kiln-theme.zip
node src/catalog.mjs # regenerate data/products.json, data/products.csv, product-images/
npm run preview      # render the Liquid locally into preview/dist with mock data
```

With store access, `shopify theme dev --path theme` serves it live.

`preview/render.mjs` renders the real Liquid templates with LiquidJS and mock data, so pages can be checked and screenshotted without a store. It covers what this theme uses; it is not a full Shopify runtime.

```
theme/
  layout/      theme.liquid, password.liquid
  sections/    hero-photo, kiln-process, wheel-studio, mission, featured-collection, category-tiles,
               split-panel, scatter-words, marquee, testimonials, newsletter, rich-text,
               main-* (product, collection, cart, search, page, contact, blog, article, 404, password, customers),
               header, footer, announcement-bar, cart-drawer, predictive-search, product-recommendations
  snippets/    product-card, price, cart-items, shipping-meter, wordmark, icon, fonts, …
  assets/      base.css, theme.js, kiln3d.js (built), fonts, fallback photos
  templates/   index, product, collection, list-collections, cart, search, page, page.studio, page.contact,
               blog, article, 404, password, gift_card, customers/*
src/           kiln3d.js (3D engine source), catalog.mjs
```

## Credits

- Product and process photos: CC0 stand-ins from the WordPress Photo Directory (see `../public/images/CREDITS.md`). Replace them with the studio's own photography.
- [three.js](https://threejs.org) (MIT).
- Schibsted Grotesk (SIL Open Font License).
