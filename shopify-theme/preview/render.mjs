/**
 * Local preview: renders the real theme Liquid with LiquidJS and mock store
 * data (data/products.json), so pages can be checked without a Shopify store.
 * It covers the tags and filters this theme uses; it is not a full Shopify
 * runtime. Output: preview/dist/*.html (open index.html, or serve the folder).
 *
 *   node preview/render.mjs            render every page
 *   node preview/render.mjs --single   also build one self-contained file (dist-single/index.html)
 */
import { Liquid, Tag, Hash } from 'liquidjs'
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const THEME = join(ROOT, 'theme')
const OUT = join(ROOT, 'preview', 'dist')
const read = (p) => readFileSync(join(THEME, p), 'utf8')
const readJSON = (p) => JSON.parse(read(p).replace(/\/\*[\s\S]*?\*\//g, ''))

/* ------------------------------------------------------------------ */
/* Mock store                                                          */
/* ------------------------------------------------------------------ */
const locale = readJSON('locales/en.default.json')
const schema = readJSON('config/settings_schema.json')

class LColor {
  constructor(hex) { this.hex = hex; const n = parseInt(hex.slice(1), 16); this.red = (n >> 16) & 255; this.green = (n >> 8) & 255; this.blue = n & 255 }
  toString() { return this.hex }
  valueOf() { return this.hex }
}
const settings = {}
// PREVIEW_EMPTY_SETTINGS=1 renders as if the store had no theme settings at all (tests the fallbacks)
if (!process.env.PREVIEW_EMPTY_SETTINGS) for (const group of schema) for (const s of group.settings || []) {
  if (!('id' in s)) continue
  settings[s.id] = s.type === 'color' ? new LColor(s.default) : s.default ?? (s.type === 'checkbox' ? false : '')
}

const catalog = JSON.parse(readFileSync(join(ROOT, 'data/products.json'), 'utf8'))
let mediaId = 1000
let variantId = 40000
const img = (file, alt = '', w = 1400, h = 1400) => ({ src: `images/${file}`, width: w, height: h, alt, aspect_ratio: w / h, media_type: 'image', id: mediaId++, toString() { return this.src } })
const products = catalog.map((p, pi) => {
  const media = [img(p.image, `${p.title}, ${p.line}`)]
  const variants = p.variants.map((v) => ({
    id: variantId++, title: v.option, option1: v.option, options: [v.option], price: v.price * 100, compare_at_price: null,
    available: true, inventory_management: 'shopify', inventory_quantity: v.qty, sku: v.sku, url: `/products/${p.handle}?variant=${variantId}`,
    featured_media: null,
  }))
  const prices = variants.map((v) => v.price)
  const product = {
    id: 7000 + pi, handle: p.handle, title: p.title, type: p.type, vendor: 'Mitti', tags: p.tags,
    url: `/products/${p.handle}`, description: p.body, media, featured_media: media[0], images: media,
    price: Math.min(...prices), price_min: Math.min(...prices), price_max: Math.max(...prices), price_varies: Math.min(...prices) !== Math.max(...prices),
    available: true, variants, options: ['Glaze'], has_only_default_variant: false,
    options_with_values: [{ name: 'Glaze', position: 1, values: p.variants.map((v) => v.option), selected_value: p.variants[0].option }],
  }
  product.selected_or_first_available_variant = variants[0]
  return product
})

const types = [...new Set(products.map((p) => p.type))]
const sortOptions = [
  { value: 'manual', name: 'Featured' }, { value: 'best-selling', name: 'Best selling' },
  { value: 'price-ascending', name: 'Price, low to high' }, { value: 'price-descending', name: 'Price, high to low' }, { value: 'created-descending', name: 'Newest' },
]
const allCollection = {
  id: 1, handle: 'all', title: 'All pieces', url: '/collections/all', products, products_count: products.length, all_products_count: products.length,
  description: '', sort_options: sortOptions, sort_by: 'manual', default_sort_by: 'manual',
  filters: [
    { label: 'Availability', type: 'list', values: [{ label: 'In stock', value: '1', param_name: 'filter.v.availability', count: 18, active: false }] },
    { label: 'Price', type: 'price_range', range_max: 420000, min_value: { param_name: 'filter.v.price.gte' }, max_value: { param_name: 'filter.v.price.lte' } },
  ],
}

const linklists = {
  'main-menu': { links: [
    { title: 'Shop', url: '/collections/all' }, { title: 'Studio', url: '/pages/studio' }, { title: 'Journal', url: '/blogs/journal' }, { title: 'Contact', url: '/pages/contact' },
  ] },
  footer: { links: [ { title: 'Delivery & returns', url: '/policies/shipping-policy' }, { title: 'Care', url: '/pages/care' }, { title: 'Contact', url: '/pages/contact' }, { title: 'Privacy', url: '/policies/privacy-policy' } ] },
}

const cartItems = [products[0], products[13]].map((p, i) => ({
  key: `k${i}`, product: p, url: p.url, title: p.title, image: p.featured_media, quantity: i + 1,
  options_with_values: [{ name: 'Glaze', value: p.variants[0].option }], properties: {},
  original_line_price: p.price * (i + 1), final_line_price: p.price * (i + 1),
}))
const cart = (filled) => ({
  item_count: filled ? 3 : 0, items: filled ? cartItems : [], total_price: filled ? cartItems.reduce((t, i) => t + i.final_line_price, 0) : 0,
  note: '', currency: { iso_code: 'INR' }, cart_level_discount_applications: [],
})

const routes = {
  root_url: '/', cart_url: '/cart', cart_add_url: '/cart/add', cart_change_url: '/cart/change', search_url: '/search',
  predictive_search_url: '/search/suggest', all_products_collection_url: '/collections/all', account_url: '/account',
  account_login_url: '/account/login', account_register_url: '/account/register', account_logout_url: '/account/logout',
  account_addresses_url: '/account/addresses', product_recommendations_url: '/recommendations/products',
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */
const engine = new Liquid({
  root: [join(THEME, 'snippets')],
  extname: '.liquid',
  strictFilters: true,
  jsTruthy: false,
  dynamicPartials: true,
  relativeReference: false,
})

const tr = (key, vars = {}) => {
  let v = key.split('.').reduce((o, k) => (o ? o[k] : undefined), locale)
  if (v && typeof v === 'object') v = vars.count === 1 ? v.one : v.other
  if (typeof v !== 'string') return `[missing: ${key}]`
  return v.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] ?? ''))
}
const money = (c) => '₹' + Math.round(Number(c || 0) / 100).toLocaleString('en-IN')
const escAttr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const filters = {
  t: (key, ...args) => tr(key, Object.fromEntries(args.filter(Array.isArray))),
  asset_url: (name) => `assets/${name}`,
  shopify_asset_url: (name) => `assets/${name}`,
  stylesheet_tag: (url) => `<link rel="stylesheet" href="${url}">`,
  preload_tag: (url, ...args) => `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`,
  image_url: (image, ...args) => (image && typeof image === 'object' ? image.src : image) || '',
  image_tag: (src, ...args) => {
    const o = Object.fromEntries(args.filter(Array.isArray))
    const attrs = Object.entries(o).filter(([k]) => !['widths', 'sizes'].includes(k) || k === 'sizes').map(([k, v]) => `${k}="${escAttr(v)}"`).join(' ')
    return `<img src="${src}" width="1400" height="1400" ${attrs}>`
  },
  placeholder_svg_tag: (name, cls) => `<svg class="${cls || ''}" viewBox="0 0 100 100"><rect width="100" height="100"/></svg>`,
  money, money_with_currency: (c) => money(c) + ' INR', money_without_currency: (c) => (Number(c || 0) / 100).toFixed(2), money_without_trailing_zeros: money,
  url_for_type: (t) => `/collections/types?q=${encodeURIComponent(t)}`,
  payment_type_svg_tag: () => '',
  payment_button: () => '',
  default_errors: () => '',
  format_address: () => '<p>12 Potters Lane<br>Khurja 203131<br>India</p>',
  model_viewer_tag: () => '', video_tag: () => '', external_video_tag: () => '',
  format_code: (c) => c, link_to: (t, u) => `<a href="${u}">${t}</a>`,
}
for (const [k, fn] of Object.entries(filters)) engine.registerFilter(k, fn)

const stripSchema = (src) => src.replace(/\{%-?\s*schema\s*-?%\}[\s\S]*?\{%-?\s*endschema\s*-?%\}/, '')
const schemaOf = (src) => {
  const m = src.match(/\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/)
  return m ? JSON.parse(m[1]) : {}
}

// resolve shopify:// links used in JSON templates
const link = (v) => (typeof v === 'string' ? v.replace('shopify://collections/', '/collections/').replace('shopify://pages/', '/pages/') : v)

async function renderSection(type, id, data = {}, scope) {
  const src = read(`sections/${type}.liquid`)
  const sch = schemaOf(src)
  const s = {}
  for (const def of sch.settings || []) if (def.id) s[def.id] = def.default ?? (def.type === 'checkbox' ? false : '')
  Object.assign(s, data.settings || {})
  for (const k of Object.keys(s)) s[k] = link(s[k])
  let blocks = []
  const blockDefs = Object.fromEntries((sch.blocks || []).map((b) => [b.type, b]))
  const order = data.block_order || Object.keys(data.blocks || {})
  if (data.blocks) {
    blocks = order.map((bid) => {
      const b = data.blocks[bid]
      const bs = {}
      for (const def of blockDefs[b.type]?.settings || []) if (def.id) bs[def.id] = def.default ?? ''
      Object.assign(bs, b.settings || {})
      return { id: bid, type: b.type, settings: bs, shopify_attributes: '' }
    })
  } else if (!data.blocks && sch.presets?.[0]?.blocks && data.usePreset) {
    blocks = sch.presets[0].blocks.map((b, i) => ({ id: `b${i}`, type: b.type, settings: { ...b.settings }, shopify_attributes: '' }))
  }
  const section = { id, settings: s, blocks, shopify_attributes: '' }
  const html = await engine.parseAndRender(stripSchema(src), { ...scope, section }, { globals: scope })
  const tag = sch.tag || 'div'
  return `<${tag} id="shopify-section-${id}" class="shopify-section ${sch.class || ''}">${html}</${tag}>`
}

// {% section 'x' %}
engine.registerTag('section', class extends Tag {
  constructor(token, rest, liquid) { super(token, rest, liquid); this.name = token.args.trim().replace(/['"]/g, '') }
  * render(ctx) { return yield renderSection(this.name, this.name, {}, ctx.getAll()) }
})
// {% sections 'group' %}
engine.registerTag('sections', class extends Tag {
  constructor(token, rest, liquid) { super(token, rest, liquid); this.name = token.args.trim().replace(/['"]/g, '') }
  * render(ctx) {
    const g = readJSON(`sections/${this.name}.json`)
    let html = ''
    for (const id of g.order) html += yield renderSection(g.sections[id].type, `${this.name}-${id}`, g.sections[id], ctx.getAll())
    return html
  }
})
// {% form 'type', obj, attr: value %} ... {% endform %}
engine.registerTag('form', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid)
    const m = token.args.match(/^\s*['"]([\w_]+)['"]\s*(?:,\s*([\w.]+))?\s*,?\s*(.*)$/s)
    this.type = m[1]
    this.hash = new Hash(m[3] || '')
    this.tpls = []
    const stream = liquid.parser.parseStream(remain).on('tag:endform', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('form not closed') })
    stream.start()
  }
  * render(ctx, emitter) {
    const attrs = yield this.hash.render(ctx)
    const action = { product: '/cart/add', customer: '/contact#newsletter', contact: '/contact' }[this.type] || '/'
    const a = Object.entries(attrs).map(([k, v]) => `${k.replace(/_/g, '-')}="${escAttr(v)}"`).join(' ')
    ctx.push({ form: { errors: null, posted_successfully: false, password_needed: true } })
    emitter.write(`<form method="post" action="${action}" ${a}>`)
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter)
    emitter.write('</form>')
    ctx.pop()
  }
})
// {% paginate x by n %}
engine.registerTag('paginate', class extends Tag {
  constructor(token, remain, liquid) {
    super(token, remain, liquid)
    this.tpls = []
    const stream = liquid.parser.parseStream(remain).on('tag:endpaginate', () => stream.stop()).on('template', (t) => this.tpls.push(t)).on('end', () => { throw new Error('paginate not closed') })
    stream.start()
  }
  * render(ctx, emitter) {
    ctx.push({ paginate: { pages: 1, current_page: 1, parts: [] } })
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter)
    ctx.pop()
  }
})
for (const t of ['schema', 'style', 'javascript', 'stylesheet']) {
  engine.registerTag(t, class extends Tag {
    constructor(token, remain, liquid) {
      super(token, remain, liquid)
      this.tpls = []
      const stream = liquid.parser.parseStream(remain).on(`tag:end${t}`, () => stream.stop()).on('template', (x) => this.tpls.push(x)).on('end', () => { throw new Error(`${t} not closed`) })
      stream.start()
    }
    * render(ctx, emitter) {
      if (t !== 'style') return
      emitter.write('<style>')
      yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter)
      emitter.write('</style>')
    }
  })
}
engine.registerTag('layout', class extends Tag { render() { return '' } })

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */
const baseScope = (extra = {}) => ({
  settings, routes, linklists, cart: cart(false),
  shop: { name: 'Mitti', money_format: '₹{{amount_no_decimals}}', customer_accounts_enabled: true, types, enabled_payment_types: [], description: 'Handmade stoneware from Khurja.', url: '/' },
  collections: { all: allCollection },
  request: { locale: { iso_code: 'en' }, page_type: extra.page_type || 'index', origin: 'https://mitti.example', design_mode: false },
  canonical_url: 'https://mitti.example/', page_title: 'Mitti — handmade ceramics', page_description: 'Wheel-thrown stoneware, fired at 1,280°C.',
  content_for_header: '', template: { name: extra.page_type || 'index', suffix: extra.suffix || null },
  current_page: 1, recommendations: { performed: true, products_count: 4, products: products.slice(1, 5) },
  ...extra,
})

async function renderTemplate(name, scope) {
  const tpl = readJSON(`templates/${name}.json`)
  let body = ''
  for (const id of tpl.order) body += await renderSection(tpl.sections[id].type, `template--${id}`, tpl.sections[id], scope)
  const layout = read(`layout/${tpl.layout || 'theme'}.liquid`)
  return engine.parseAndRender(layout, { ...scope, content_for_layout: body }, { globals: scope })
}

// rewrite store URLs to preview files
function relink(html) {
  return html
    .replace(/href="\/products\/([\w-]+)(\?[^"]*)?"/g, 'href="product-$1.html"')
    .replace(/href="\/collections\/[^"]*"/g, 'href="collection.html"')
    .replace(/href="\/pages\/studio"/g, 'href="studio.html"')
    .replace(/href="\/cart"/g, 'href="cart.html"')
    .replace(/href="\/"/g, 'href="index.html"')
    .replace(/href="\/(pages|blogs|policies|account|search)[^"]*"/g, 'href="404.html"')
}

// preview-only shim: answers the AJAX cart and search endpoints from the static files
const SHIM = `<script>
(() => {
  const real = window.fetch.bind(window)
  window.fetch = async (url, opts) => {
    const u = String(url)
    if (u.includes('/cart/add') || u.includes('/cart/change') || u.includes('/cart/update')) {
      const html = await (await real('cart-drawer.html')).text()
      return new Response(JSON.stringify({ sections: { 'cart-drawer': html } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    if (u.includes('/search/suggest')) {
      const q = new URL(u, location.href).searchParams.get('q') || ''
      const html = await (await real('search.html')).text()
      const doc = new DOMParser().parseFromString(html, 'text/html')
      let n = 0
      doc.querySelectorAll('.suggest li').forEach((li) => { if (!li.textContent.toLowerCase().includes(q.toLowerCase()) || n >= 6) li.remove(); else li.style.setProperty('--i', n++) })
      if (!n) return new Response('<p class="suggest__none">Nothing found for “' + q + '”.</p>', { status: 200 })
      return new Response(doc.body.innerHTML.replace('“”', '“' + q + '”'), { status: 200 })
    }
    if (u.includes('/recommendations/')) return new Response('', { status: 200 })
    return real(url, opts)
  }
})()
</script>`

async function main() {
  if (existsSync(OUT)) rmSync(OUT, { recursive: true })
  mkdirSync(OUT, { recursive: true })
  cpSync(join(THEME, 'assets'), join(OUT, 'assets'), { recursive: true })
  cpSync(join(ROOT, 'product-images'), join(OUT, 'images'), { recursive: true })

  const pages = []
  const BADGE = '<p style="position:fixed;left:12px;bottom:12px;z-index:90;margin:0;padding:6px 10px;background:#1c1915;color:#f4ece0;font:600 12px/1.3 system-ui,sans-serif;opacity:.82;pointer-events:none">Shopify theme preview · basket and search simulated</p>'
  const write = (file, html) => { writeFileSync(join(OUT, file), relink(html).replace('</head>', SHIM + '</head>').replace('</body>', BADGE + '</body>')); pages.push(file) }

  write('index.html', await renderTemplate('index', baseScope()))
  for (const p of products) {
    write(`product-${p.handle}.html`, await renderTemplate('product', baseScope({ page_type: 'product', product: p, page_title: p.title, page_image: p.featured_media })))
  }
  write('collection.html', await renderTemplate('collection', baseScope({ page_type: 'collection', collection: allCollection, page_title: 'All pieces' })))
  write('studio.html', await renderTemplate('page.studio', baseScope({ page_type: 'page', suffix: 'studio', page: { title: 'Studio', content: '' }, page_title: 'Studio' })))
  write('cart.html', await renderTemplate('cart', baseScope({ page_type: 'cart', cart: cart(true), page_title: 'Basket' })))
  write('404.html', await renderTemplate('404', baseScope({ page_type: '404', page_title: 'Not found' })))

  // fragments for the shim
  const drawer = await renderSection('cart-drawer', 'cart-drawer', {}, baseScope({ cart: cart(true) }))
  writeFileSync(join(OUT, 'cart-drawer.html'), relink(drawer))
  // the shim filters this list in the browser, so render it without the 6-item limit
  const searchSrc = read('sections/predictive-search.liquid').replace('limit: 6', '')
  const search = await engine.parseAndRender(stripSchema(searchSrc), baseScope({
    predictive_search: { performed: true, terms: '', resources: { products } },
  }), { globals: baseScope() })
  writeFileSync(join(OUT, 'search.html'), relink(search))
  console.log(`rendered ${pages.length} pages to preview/dist`)
}

main().catch((e) => { console.error(e); process.exit(1) })
