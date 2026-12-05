// Builds the demo catalogue from the Mitti React site's data (src/data/products.ts):
//   data/products.json  used by the local preview renderer
//   data/products.csv   Shopify product import (Products > Import)
//   product-images/*.jpg  photos referenced by the CSV (served from GitHub raw)
import { build } from 'esbuild'
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const BRANCH = process.env.IMAGE_BRANCH || 'shopify-kiln-theme'
const RAW = `https://raw.githubusercontent.com/AKlRA/e-commerce-webapp2/${BRANCH}/shopify-theme/product-images/`

await build({ entryPoints: ['../src/data/products.ts'], bundle: true, format: 'esm', outfile: '.cache/products.mjs', logLevel: 'error' })
const { products, CATEGORIES } = await import(pathToFileURL('.cache/products.mjs').href + '?' + Date.now())

const TYPE = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.name]))
const SHAPE = {
  'brushstroke-mug': 'mug', 'moss-tumbler': 'tumbler', 'kulhad-trio': 'kulhad', 'ink-mug': 'mug', 'milk-jar-mug': 'mug',
  'stacking-cups': 'tumbler', 'round-teapot': 'teapot', 'sunday-bowls': 'bowl', 'celadon-cup-bowl': 'bowl', 'lowland-bowl': 'shallow',
  'dimple-bowl': 'bowl', 'market-stack': 'bowl', 'crackle-bud-vase': 'bottle', 'matka-vase': 'matka', 'ribbed-planter': 'planter', 'terracotta-pot': 'planter',
}
const GRAMS = { 'tea-and-coffee': 450, 'bowls-and-plates': 700, vases: 1100, planters: 1600 }

mkdirSync('product-images', { recursive: true })
mkdirSync('data', { recursive: true })

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const out = products.map((p) => {
  const src = `../public/${p.image}`
  const jpg = p.image.split('/').pop().replace('.webp', '.jpg')
  execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(src)}).convert('RGB').save(${JSON.stringify('product-images/' + jpg)}, quality=88, optimize=True)`])
  const body = `<p>${esc(p.description)}</p><table><tbody>${p.details.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`
  const tags = [p.line.includes('Set') || p.line.includes('Pair') ? 'set' : null, SHAPE[p.slug] ? `shape:${SHAPE[p.slug]}` : null, p.stamp ? `stamp:${p.stamp}` : null, TYPE[p.category].toLowerCase()].filter(Boolean)
  return {
    handle: p.slug,
    title: p.name,
    line: p.line,
    body,
    type: TYPE[p.category],
    tags,
    image: jpg,
    image_url: RAW + jpg,
    grams: GRAMS[p.category],
    variants: p.glazes.map((g, i) => ({
      option: g.label,
      sku: `MT-${p.slug.split('-').map((w) => w[0]).join('').toUpperCase()}-${g.label.slice(0, 3).toUpperCase()}`,
      price: p.price + (g.delta || 0),
      qty: Math.max(1, Math.round(p.stock / p.glazes.length) + (i === 0 ? p.stock % p.glazes.length : 0)),
      swatch: g.swatch,
    })),
  }
})
writeFileSync('data/products.json', JSON.stringify(out, null, 2))

const cols = ['Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Grams',
  'Variant Inventory Tracker', 'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price', 'Variant Compare At Price',
  'Variant Requires Shipping', 'Variant Taxable', 'Image Src', 'Image Position', 'Image Alt Text', 'SEO Title', 'SEO Description', 'Variant Weight Unit', 'Status']
const q = (v) => (v === undefined || v === null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
const rows = [cols.join(',')]
for (const p of out) {
  p.variants.forEach((v, i) => {
    const first = i === 0
    const desc = p.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 155)
    const r = {
      Handle: p.handle,
      Title: first ? p.title : '',
      'Body (HTML)': first ? p.body : '',
      Vendor: first ? 'Mitti' : '',
      Type: first ? p.type : '',
      Tags: first ? p.tags.join(', ') : '',
      Published: first ? 'TRUE' : '',
      'Option1 Name': first ? 'Glaze' : '',
      'Option1 Value': v.option,
      'Variant SKU': v.sku,
      'Variant Grams': p.grams,
      'Variant Inventory Tracker': 'shopify',
      'Variant Inventory Qty': v.qty,
      'Variant Inventory Policy': 'deny',
      'Variant Fulfillment Service': 'manual',
      'Variant Price': v.price,
      'Variant Compare At Price': '',
      'Variant Requires Shipping': 'TRUE',
      'Variant Taxable': 'TRUE',
      'Image Src': first ? p.image_url : '',
      'Image Position': first ? 1 : '',
      'Image Alt Text': first ? `${p.title}, ${p.line}` : '',
      'SEO Title': first ? `${p.title} – handmade stoneware` : '',
      'SEO Description': first ? desc : '',
      'Variant Weight Unit': 'g',
      Status: first ? 'active' : '',
    }
    rows.push(cols.map((c) => q(r[c])).join(','))
  })
}
writeFileSync('data/products.csv', rows.join('\n') + '\n')
console.log(`${out.length} products, ${rows.length - 1} variant rows`)
