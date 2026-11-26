import { WELCOME_CODE } from '../brand'

export const CATEGORIES = [
  { slug: 'tea-and-coffee', name: 'Tea & coffee', cover: 'images/brushstroke-mug.webp', focus: '50% 55%' },
  { slug: 'bowls-and-plates', name: 'Bowls & plates', cover: 'images/sunday-bowls.webp', focus: '50% 60%' },
  { slug: 'vases', name: 'Vases', cover: 'images/ring-vase.webp', focus: '50% 50%' },
  { slug: 'planters', name: 'Planters', cover: 'images/ribbed-planters.webp', focus: '50% 40%' },
] as const

export type CategorySlug = (typeof CATEGORIES)[number]['slug']

export interface Glaze {
  label: string
  /** swatch colour shown on the chip */
  swatch: string
  /** price difference in INR */
  delta?: number
}

export interface Product {
  slug: string
  name: string
  category: CategorySlug
  price: number
  /** short line under the name */
  line: string
  description: string
  details: [string, string][]
  glazes: Glaze[]
  /** units in the current firing */
  stock: number
  image: string
  focus?: string
  /** small round sticker on the card, like a kiln stamp */
  stamp?: string
}

const SPECKLE = '#e6dccb'
const MOSS = '#9aae86'
const INK = '#36433f'
const RUST = '#b4592f'
const BUTTER = '#e7c45c'
const CELADON = '#bcd3c1'
const SKY = '#8ea7c9'
const RAW = '#b86b45'
const CHARCOAL = '#4a4642'

export const products: Product[] = [
  {
    slug: 'brushstroke-mug',
    name: 'Brushstroke Mug',
    category: 'tea-and-coffee',
    price: 1150,
    line: '350 ml · stoneware',
    description:
      'A straight-walled mug with a wide, thumb-friendly handle. Each one gets four quick strokes of iron slip before glazing, so no two are painted the same.',
    details: [
      ['Capacity', '350 ml'],
      ['Size', '9 × 8.5 cm'],
      ['Clay', 'Grey stoneware'],
      ['Care', 'Dishwasher and microwave safe'],
    ],
    glazes: [
      { label: 'Speckle', swatch: SPECKLE },
      { label: 'Ink', swatch: INK },
    ],
    stock: 14,
    image: 'images/brushstroke-mug.webp',
    focus: '50% 55%',
    stamp: 'New',
  },
  {
    slug: 'moss-tumbler',
    name: 'Moss Tumbler',
    category: 'tea-and-coffee',
    price: 780,
    line: '220 ml · carved',
    description:
      'A handle-less cup for chai, water or a single flower. The criss-cross lines are carved into leather-hard clay, then the glaze pools in them and turns deep green.',
    details: [
      ['Capacity', '220 ml'],
      ['Size', '8 × 8 cm'],
      ['Clay', 'Grey stoneware'],
      ['Care', 'Dishwasher safe'],
    ],
    glazes: [
      { label: 'Moss', swatch: MOSS },
      { label: 'Celadon', swatch: CELADON },
    ],
    stock: 22,
    image: 'images/moss-tumbler.webp',
    focus: '45% 60%',
  },
  {
    slug: 'kulhad-trio',
    name: 'Kulhad Trio',
    category: 'tea-and-coffee',
    price: 990,
    line: 'Set of 3 · 180 ml',
    description:
      'The roadside chai cup, made to last. Unglazed outside so the clay stays warm and earthy in the hand, glazed inside so it washes clean.',
    details: [
      ['Capacity', '180 ml each'],
      ['Set', '3 cups'],
      ['Clay', 'Local red terracotta'],
      ['Care', 'Hand wash'],
    ],
    glazes: [{ label: 'Raw', swatch: RAW }],
    stock: 30,
    image: 'images/kulhad-trio.webp',
    stamp: 'Set',
  },
  {
    slug: 'ink-mug',
    name: 'Ink Mug',
    category: 'tea-and-coffee',
    price: 1250,
    line: '400 ml · tall',
    description:
      'A tall, slightly flared mug for long coffees. The handle is pulled, not moulded, so it has the soft, uneven line of a real thumb.',
    details: [
      ['Capacity', '400 ml'],
      ['Size', '11 × 8 cm'],
      ['Clay', 'White stoneware'],
      ['Care', 'Dishwasher and microwave safe'],
    ],
    glazes: [
      { label: 'Speckle', swatch: SPECKLE },
      { label: 'Sky', swatch: SKY },
    ],
    stock: 9,
    image: 'images/ink-mug.webp',
    focus: '50% 60%',
  },
  {
    slug: 'milk-jar-mug',
    name: 'Milk Jar Mug',
    category: 'tea-and-coffee',
    price: 1050,
    line: '380 ml · satin',
    description:
      'Shaped like an old dairy jar, with a lip that pours as well as it sips. Finished in a satin glaze that feels like a pebble.',
    details: [
      ['Capacity', '380 ml'],
      ['Size', '10 × 8 cm'],
      ['Clay', 'White stoneware'],
      ['Care', 'Dishwasher and microwave safe'],
    ],
    glazes: [
      { label: 'Sky', swatch: SKY },
      { label: 'Speckle', swatch: SPECKLE },
    ],
    stock: 12,
    image: 'images/milk-jar-mug.webp',
  },
  {
    slug: 'stacking-cups',
    name: 'Stacking Cups',
    category: 'tea-and-coffee',
    price: 2800,
    line: 'Set of 6 · 200 ml',
    description:
      'Six straight cups that stack into a tower when you are not using them. Thrown off the hump in one sitting, so they match like siblings, not twins.',
    details: [
      ['Capacity', '200 ml each'],
      ['Set', '6 cups'],
      ['Clay', 'Grey stoneware'],
      ['Care', 'Dishwasher safe'],
    ],
    glazes: [
      { label: 'Charcoal', swatch: CHARCOAL },
      { label: 'Moss', swatch: MOSS },
    ],
    stock: 5,
    image: 'images/stacking-cups.webp',
    stamp: 'Set',
  },
  {
    slug: 'round-teapot',
    name: 'Round Teapot',
    category: 'tea-and-coffee',
    price: 3400,
    line: '900 ml · with strainer',
    description:
      'A fat, fluted teapot that pours four cups. The lid has a locking tab, and the spout is cut sharp so it does not dribble.',
    details: [
      ['Capacity', '900 ml'],
      ['Size', '15 × 22 cm'],
      ['Clay', 'White stoneware'],
      ['Care', 'Hand wash'],
    ],
    glazes: [
      { label: 'Celadon', swatch: CELADON },
      { label: 'Butter', swatch: BUTTER, delta: 200 },
    ],
    stock: 4,
    image: 'images/teapot.webp',
    focus: '50% 55%',
  },
  {
    slug: 'sunday-bowls',
    name: 'Sunday Bowls',
    category: 'bowls-and-plates',
    price: 1600,
    line: 'Pair · 15 cm',
    description:
      'Deep, round bowls for dal, noodles or a lazy breakfast. Glazed in a yolk-yellow that looks good with almost anything you put in it.',
    details: [
      ['Size', '15 × 7 cm'],
      ['Set', '2 bowls'],
      ['Clay', 'White stoneware'],
      ['Care', 'Dishwasher and microwave safe'],
    ],
    glazes: [
      { label: 'Butter', swatch: BUTTER },
      { label: 'Sky', swatch: SKY },
    ],
    stock: 18,
    image: 'images/sunday-bowls.webp',
    focus: '50% 60%',
    stamp: 'Pair',
  },
  {
    slug: 'celadon-cup-bowl',
    name: 'Celadon Dip Bowl',
    category: 'bowls-and-plates',
    price: 520,
    line: '10 cm · small',
    description:
      'A small bowl for chutney, salt or rings by the sink. Pale jade outside, a little greener where the glaze runs thick inside.',
    details: [
      ['Size', '10 × 5 cm'],
      ['Clay', 'Porcelain'],
      ['Care', 'Dishwasher safe'],
    ],
    glazes: [{ label: 'Celadon', swatch: CELADON }],
    stock: 40,
    image: 'images/celadon-bowl.webp',
  },
  {
    slug: 'lowland-bowl',
    name: 'Lowland Bowl',
    category: 'bowls-and-plates',
    price: 1900,
    line: '24 cm · serving',
    description:
      'A wide serving bowl left almost bare. The throwing rings stay visible on the inside, under a thin smoky glaze.',
    details: [
      ['Size', '24 × 11 cm'],
      ['Clay', 'Dark stoneware'],
      ['Care', 'Hand wash'],
    ],
    glazes: [{ label: 'Charcoal', swatch: CHARCOAL }],
    stock: 7,
    image: 'images/lowland-bowl.webp',
    focus: '50% 55%',
  },
  {
    slug: 'dimple-bowl',
    name: 'Dimple Bowl',
    category: 'bowls-and-plates',
    price: 2400,
    line: '18 cm · textured',
    description:
      'Pressed all over with a wooden stamp while the clay is still soft, then dusted with bronze glaze that catches on every dimple.',
    details: [
      ['Size', '18 × 12 cm'],
      ['Clay', 'Dark stoneware'],
      ['Care', 'Decorative, wipe clean'],
    ],
    glazes: [{ label: 'Bronze', swatch: '#6d4a2f' }],
    stock: 3,
    image: 'images/dimple-bowl.webp',
  },
  {
    slug: 'market-stack',
    name: 'Market Stack',
    category: 'bowls-and-plates',
    price: 4200,
    line: 'Set of 8 · mixed',
    description:
      'Four plates and four bowls in raw red clay with a honey glaze. Built for a table that gets used every day, and for the mess that comes with it.',
    details: [
      ['Set', '4 plates (24 cm), 4 bowls (14 cm)'],
      ['Clay', 'Local red terracotta'],
      ['Care', 'Hand wash'],
    ],
    glazes: [{ label: 'Honey', swatch: '#c98b4b' }],
    stock: 6,
    image: 'images/market-stack.webp',
    stamp: 'Set',
  },
  {
    slug: 'ring-vase',
    name: 'Ring Vase',
    category: 'vases',
    price: 2200,
    line: '22 cm · hand-built',
    description:
      'A flat, round vase with a hole straight through the middle. Holds one stem, or nothing at all. Built from slabs, not thrown.',
    details: [
      ['Size', '22 × 18 × 7 cm'],
      ['Clay', 'Grey stoneware'],
      ['Care', 'Wipe clean'],
    ],
    glazes: [
      { label: 'Raw', swatch: '#8a7a6c' },
      { label: 'Speckle', swatch: SPECKLE },
    ],
    stock: 8,
    image: 'images/ring-vase.webp',
    stamp: 'New',
  },
  {
    slug: 'crackle-bud-vase',
    name: 'Crackle Bud Vase',
    category: 'vases',
    price: 1450,
    line: '20 cm · crackle',
    description:
      'A narrow-necked bottle covered in a fine web of crackle. The lines are made on purpose, by cooling the kiln faster than the glaze would like.',
    details: [
      ['Size', '20 × 9 cm'],
      ['Clay', 'Porcelain'],
      ['Care', 'Wipe clean, water-tight'],
    ],
    glazes: [{ label: 'Celadon', swatch: CELADON }],
    stock: 11,
    image: 'images/crackle-vase.webp',
    focus: '50% 45%',
  },
  {
    slug: 'matka-vase',
    name: 'Stacked Matka',
    category: 'vases',
    price: 3600,
    line: '34 cm · painted',
    description:
      'Two pot forms joined at the shoulder, after the water matkas of our town. The black bands are painted freehand while the pot turns on the wheel.',
    details: [
      ['Size', '34 × 22 cm'],
      ['Clay', 'Local red terracotta'],
      ['Care', 'Decorative, not water-tight'],
    ],
    glazes: [{ label: 'Raw', swatch: RAW }],
    stock: 2,
    image: 'images/matka-vase.webp',
  },
  {
    slug: 'ribbed-planter',
    name: 'Ribbed Planter',
    category: 'planters',
    price: 1700,
    line: '16 cm · with drainage',
    description:
      'A pumpkin-round pot with ribs pressed in by hand. Comes with a drainage hole and a cork plug, so it works indoors or out.',
    details: [
      ['Size', '16 × 15 cm'],
      ['Clay', 'White stoneware'],
      ['Care', 'Frost-safe'],
    ],
    glazes: [
      { label: 'Butter', swatch: BUTTER },
      { label: 'Sky', swatch: SKY },
    ],
    stock: 16,
    image: 'images/ribbed-planters.webp',
    focus: '50% 40%',
  },
  {
    slug: 'drop-planter',
    name: 'Drop Hanging Planter',
    category: 'planters',
    price: 1350,
    line: '18 cm · with cotton rope',
    description:
      'A teardrop that hangs from a hand-knotted cotton rope. Made for trailing plants, air plants, or a window that needs something in it.',
    details: [
      ['Size', '18 × 12 cm'],
      ['Rope', '90 cm cotton'],
      ['Clay', 'White stoneware'],
    ],
    glazes: [
      { label: 'Butter', swatch: BUTTER },
      { label: 'Blush', swatch: '#d9b8a8' },
    ],
    stock: 13,
    image: 'images/drop-planters.webp',
    focus: '50% 50%',
  },
  {
    slug: 'terracotta-pot',
    name: 'Big Red Pot',
    category: 'planters',
    price: 2100,
    line: '28 cm · terracotta',
    description:
      'A big, breathing terracotta pot that lets roots stay cool. Wheel-thrown in our town, where people have been throwing this shape for a few hundred years.',
    details: [
      ['Size', '28 × 26 cm'],
      ['Clay', 'Local red terracotta'],
      ['Care', 'Outdoor safe'],
    ],
    glazes: [{ label: 'Raw', swatch: RUST }],
    stock: 10,
    image: 'images/terracotta-pot.webp',
    focus: '50% 70%',
  },
]

export const getProduct = (slug: string) => products.find((p) => p.slug === slug)
export const byCategory = (c: CategorySlug) => products.filter((p) => p.category === c)
export const categoryName = (c: string) => CATEGORIES.find((x) => x.slug === c)?.name ?? c

export const FREE_SHIPPING_OVER = 3000
export const DISCOUNT_CODES: Record<string, number> = { [WELCOME_CODE]: 0.1, KILN15: 0.15 }

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
