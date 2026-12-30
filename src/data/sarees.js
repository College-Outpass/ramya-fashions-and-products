import autoData from './autoCollections.generated.json'

export const STORE_CONFIG = {
  brandName: 'Ramya Fashions and Products',
  shortName: 'Ramya',
  tagline: 'Draped in Grand Zari. Priced Direct from Manufacturer.',
  collectionName: 'Kubera Soft Silk Sarees',
  collectionTag: 'Soft Silk · Party Wear',
  mrp: 1500,
  offerPrice: 999,
  shippingNote: 'Incl. of all taxes · + Shipping',
  gstin: '29BMXPM7862A1ZE',
  // Default HSN for unstitched woven art silk / viscose sarees (5408). Use 5007 for pure silk, 5407 for synthetic filament.
  hsnCode: '5408',
  // Replace with your 12-digit WhatsApp number (country code + number, no + or spaces)
  whatsappNumber: '919515189060',
  whatsappDisplay: '+91 95151 89060',
  instagramHandle: '@ramya_fashions_boutique60',
  instagramUrl: 'https://www.instagram.com/ramya_fashions_boutique60',
  domain: 'https://www.ramyafashionsandproducts.in',
  email: 'ramyafashionsboutique@gmail.com',
  // Direct UPI config (0% fee — replace with your real UPI ID, e.g. '9515189060@ybl' or 'ramyafashions@okaxis')
  upiId: '',
  upiPayeeName: 'Ramya Fashions and Products',
  // Flat shipping rule: ₹100 for 1–2 sarees, ₹150 for 3+ sarees
  shippingFeeUpTo2: 100,
  shippingFeeAbove2: 150,
  address: 'Site No 181, Sarjapur, Chikkanagamangala, Bengaluru, Karnataka 560099, India',
  streetAddress: 'Site No 181, Sarjapur, Chikkanagamangala',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560099',
  supportHours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
  location: 'Site No 181, Sarjapur, Chikkanagamangala, Bengaluru, Karnataka 560099, India',
}

const SOFT_SILK_DIR = '/sarees/Kubera Silk Soft Sarees'
const FANCY_SILK_DIR = '/sarees/Kubera Silk Fancy Sarees'

export const CURATED_COLLECTIONS = [
  {
    id: 'kubera-soft',
    name: 'Kubera Soft Silk Sarees',
    shortName: 'Kubera Soft Silk',
    tag: 'Soft Silk · Party Wear',
    mrp: 1500,
    offerPrice: 999,
    description:
      'Special trending party wear Kubera Soft Silk Sarees with grand zari work putta, contrasting rich pallu & matching contrast blouse piece.',
    highlights: [
      'Grand zari work putta across the saree',
      'Contrasting rich woven pallu & contrast blouse piece',
      'Ideal for single orders & uniform bulk bookings',
    ],
  },
  {
    id: 'kubera-fancy',
    name: 'Kubera Silk Fancy Sarees',
    shortName: 'Kubera Silk Fancy',
    tag: 'Kubera Silk · Fancy Wear',
    mrp: 2500,
    offerPrice: 1099,
    description:
      'Saree with contrast border, contrasting rich pallu with contrast blouse, gold zari woven with matching 110 charisma finish.',
    highlights: [
      'Gold zari woven with matching 110 charisma finish',
      'Contrast border & contrasting rich woven pallu',
      'Includes matching contrast blouse piece',
    ],
  },
]

// Ordered newest → oldest so newly added collections always appear FIRST everywhere
export const COLLECTIONS = [
  ...CURATED_COLLECTIONS,
  ...(Array.isArray(autoData?.collections) ? autoData.collections : []),
].reverse()

const SOFT_META = {
  collectionId: 'kubera-soft',
  collectionName: 'Kubera Soft Silk Sarees',
  category: 'Soft Silk - Kubera',
  mrp: 1500,
  offerPrice: 999,
}

const FANCY_META = {
  collectionId: 'kubera-fancy',
  collectionName: 'Kubera Silk Fancy Sarees',
  category: 'Kubera Silk Fancy',
  mrp: 2500,
  offerPrice: 1099,
}

export const SOFT_SILK_SHADES = [
  {
    ...SOFT_META,
    id: 'lotus-rose-green',
    code: 'KBR-01',
    name: 'Lotus Rose & Bottle Green',
    bodyColor: '#C94D63',
    borderColor: '#164633',
    borderFamily: 'Green Border',
    image: `${SOFT_SILK_DIR}/1.jpeg`,
    openPalluImage: `${SOFT_SILK_DIR}/2.jpeg`,
    altPalluImage: `${SOFT_SILK_DIR}/7.jpeg`,
    modelImage: `${SOFT_SILK_DIR}/8.jpeg`,
    featured: true,
    badge: 'Signature Look',
    stock: 10,
    description:
      'Rich lotus-rose soft silk body woven with intricate woven putta motifs, paired with an antique copper-zari bottle green border, grand pallu & matching contrast blouse.',
  },
  {
    ...SOFT_META,
    id: 'mustard-forest',
    code: 'KBR-02',
    name: 'Antique Mustard & Forest Green',
    bodyColor: '#A67B1B',
    borderColor: '#1B4D3E',
    borderFamily: 'Green Border',
    image: `${SOFT_SILK_DIR}/3.jpeg`,
    badge: 'Festive Hit',
    stock: 10,
    description:
      'Warm festive mustard soft silk adorned with delicate gold zari putta, framed by a classic temple-edge forest green zari border & rich contrast pallu.',
  },
  {
    ...SOFT_META,
    id: 'peacock-magenta',
    code: 'KBR-03',
    name: 'Peacock Teal & Rani Magenta',
    bodyColor: '#1F6E75',
    borderColor: '#8F1265',
    borderFamily: 'Purple & Magenta',
    image: `${SOFT_SILK_DIR}/4.jpeg`,
    badge: 'Trending',
    stock: 10,
    description:
      'Striking peacock teal silk contrasted with vibrant rani magenta temple border, grand zari putta all over & matching woven blouse piece.',
  },
  {
    ...SOFT_META,
    id: 'royal-plum-olive',
    code: 'KBR-04',
    name: 'Royal Plum & Olive Green',
    bodyColor: '#683878',
    borderColor: '#4D6D2D',
    borderFamily: 'Green Border',
    image: `${SOFT_SILK_DIR}/5.jpeg`,
    badge: 'Party Wear',
    stock: 10,
    description:
      'Regal plum body glowing with shimmering gold zari buttas, finished with an earthy olive green temple border and richly woven pallu.',
  },
  {
    ...SOFT_META,
    id: 'slate-midnight',
    code: 'KBR-05',
    name: 'Slate Grey & Midnight Navy',
    bodyColor: '#787C82',
    borderColor: '#1C2A63',
    borderFamily: 'Blue & Navy',
    image: `${SOFT_SILK_DIR}/6.jpeg`,
    badge: 'Elegant Choice',
    stock: 10,
    description:
      'Contemporary slate grey soft silk highlighted by copper-gold zari motifs and a deep midnight navy zari temple border.',
  },
  {
    ...SOFT_META,
    id: 'jamun-marigold',
    code: 'KBR-06',
    name: 'Deep Jamun & Marigold Gold',
    bodyColor: '#572A5E',
    borderColor: '#9E6E0B',
    borderFamily: 'Gold & Warm',
    image: `${SOFT_SILK_DIR}/9.jpeg`,
    badge: 'Best Seller',
    stock: 10,
    description:
      'Deep jamun wine silk paired with lustrous marigold gold temple border, classic zari putta across the pleats & contrast blouse.',
  },
  {
    ...SOFT_META,
    id: 'seafoam-violet',
    code: 'KBR-07',
    name: 'Seafoam Mint & Violet Purple',
    bodyColor: '#5FA39B',
    borderColor: '#6E1878',
    borderFamily: 'Purple & Magenta',
    image: `${SOFT_SILK_DIR}/10.jpeg`,
    badge: 'Fresh Shade',
    stock: 10,
    description:
      'Breezy seafoam mint soft silk elevated by a jewel-toned violet purple zari border and ornate temple edging.',
  },
  {
    ...SOFT_META,
    id: 'misty-steel-peacock',
    code: 'KBR-08',
    name: 'Misty Steel & Peacock Blue',
    bodyColor: '#6F8791',
    borderColor: '#13445E',
    borderFamily: 'Blue & Navy',
    image: `${SOFT_SILK_DIR}/11.jpeg`,
    stock: 10,
    description:
      'Subtle steel-blue body woven with warm copper-gold putta motifs and paired with a deep peacock blue contrast zari border.',
  },
  {
    ...SOFT_META,
    id: 'mehendi-pine',
    code: 'KBR-09',
    name: 'Mehendi Lime & Pine Green',
    bodyColor: '#8C911D',
    borderColor: '#1D4B3B',
    borderFamily: 'Green Border',
    image: `${SOFT_SILK_DIR}/12.jpeg`,
    badge: 'Wedding Pick',
    stock: 10,
    description:
      'Radiant mehendi lime silk designed for haldi & daytime celebrations, anchored with a rich pine green temple zari border.',
  },
  {
    ...SOFT_META,
    id: 'sage-ocean',
    code: 'KBR-10',
    name: 'Sage Olive & Ocean Teal',
    bodyColor: '#6C6F45',
    borderColor: '#0F6A85',
    borderFamily: 'Blue & Navy',
    image: `${SOFT_SILK_DIR}/13.jpeg`,
    stock: 10,
    description:
      'Understated sage olive silk accented by luminous gold zari puttas and a vivid ocean teal contrasting border & pallu.',
  },
  {
    ...SOFT_META,
    id: 'lavender-violet',
    code: 'KBR-11',
    name: 'Dusty Lavender & Royal Violet',
    bodyColor: '#7E648F',
    borderColor: '#5E1278',
    borderFamily: 'Purple & Magenta',
    image: `${SOFT_SILK_DIR}/14.jpeg`,
    badge: 'New Arrival',
    stock: 10,
    description:
      'Graceful dusty lavender soft silk paired with a rich royal violet temple border, grand zari weave & contrast blouse.',
  },
  {
    ...SOFT_META,
    id: 'lilac-indigo',
    code: 'KBR-12',
    name: 'Smoky Lilac & Indigo Blue',
    bodyColor: '#746C80',
    borderColor: '#2E2785',
    borderFamily: 'Blue & Navy',
    image: `${SOFT_SILK_DIR}/15.jpeg`,
    stock: 10,
    description:
      'Refined smoky lilac silk illuminated by antique gold putta motifs and framed with a bold indigo blue zari border.',
  },
]

export const FANCY_SILK_SHADES = [
  {
    ...FANCY_META,
    id: 'fancy-royal-purple-cyan',
    code: 'KBF-01',
    name: 'Royal Purple & Peacock Cyan',
    bodyColor: '#3A206E',
    borderColor: '#1B82B8',
    borderFamily: 'Blue & Navy',
    image: `${FANCY_SILK_DIR}/1.jpeg`,
    featured: true,
    badge: 'Signature Look',
    stock: 10,
    description:
      'Kubera Silk Fancy saree with contrast peacock cyan border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-pistachio-forest',
    code: 'KBF-02',
    name: 'Pistachio Sage & Forest Green',
    bodyColor: '#BFC8A4',
    borderColor: '#1F4A36',
    borderFamily: 'Green Border',
    image: `${FANCY_SILK_DIR}/2.jpeg`,
    badge: 'Festive Hit',
    stock: 10,
    description:
      'Pistachio sage floral saree with deep forest green contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-blush-magenta',
    code: 'KBF-03',
    name: 'Blush Pink & Rani Magenta',
    bodyColor: '#DEC3CB',
    borderColor: '#B82348',
    borderFamily: 'Red & Maroon',
    image: `${FANCY_SILK_DIR}/3.jpeg`,
    badge: 'Trending',
    stock: 10,
    description:
      'Blush pink floral saree paired with a vibrant rani magenta contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-marigold-maroon',
    code: 'KBF-04',
    name: 'Marigold Gold & Wine Maroon',
    bodyColor: '#D4AA1E',
    borderColor: '#7A243C',
    borderFamily: 'Red & Maroon',
    image: `${FANCY_SILK_DIR}/4.jpeg`,
    badge: 'Best Seller',
    stock: 10,
    description:
      'Marigold gold floral saree finished with a deep wine maroon contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-mint-teal',
    code: 'KBF-05',
    name: 'Mint Cream & Teal Blue',
    bodyColor: '#B7C49C',
    borderColor: '#1A6E8A',
    borderFamily: 'Blue & Navy',
    image: `${FANCY_SILK_DIR}/5.jpeg`,
    badge: 'Fresh Shade',
    stock: 10,
    description:
      'Mint cream floral saree paired with a rich teal blue contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-ivory-plum',
    code: 'KBF-06',
    name: 'Ivory Cream & Deep Wine',
    bodyColor: '#DFD4C2',
    borderColor: '#5A243D',
    borderFamily: 'Red & Maroon',
    image: `${FANCY_SILK_DIR}/6.jpeg`,
    badge: 'Elegant Choice',
    stock: 10,
    description:
      'Ivory cream floral saree framed by a deep plum-wine contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-mustard-lavender',
    code: 'KBF-07',
    name: 'Mustard Yellow & Lavender Purple',
    bodyColor: '#D4AE1B',
    borderColor: '#7E5E8A',
    borderFamily: 'Purple & Magenta',
    image: `${FANCY_SILK_DIR}/7.jpeg`,
    badge: 'New Arrival',
    stock: 10,
    description:
      'Mustard yellow floral saree complemented by a soft lavender purple contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-rani-indigo',
    code: 'KBF-08',
    name: 'Rani Pink & Royal Indigo',
    bodyColor: '#C81F5B',
    borderColor: '#22328C',
    borderFamily: 'Blue & Navy',
    image: `${FANCY_SILK_DIR}/8.jpeg`,
    badge: 'Party Wear',
    stock: 10,
    description:
      'Rani pink floral saree accented with a deep royal indigo contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-emerald-cobalt',
    code: 'KBF-09',
    name: 'Emerald Teal & Cobalt Blue',
    bodyColor: '#0E6E6B',
    borderColor: '#1E3A8F',
    borderFamily: 'Blue & Navy',
    image: `${FANCY_SILK_DIR}/9.jpeg`,
    badge: 'Wedding Pick',
    stock: 10,
    description:
      'Emerald teal floral saree paired with a rich cobalt blue contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-magenta-champagne',
    code: 'KBF-10',
    name: 'Hot Magenta & Champagne Gold',
    bodyColor: '#C41E68',
    borderColor: '#9E936D',
    borderFamily: 'Gold & Warm',
    image: `${FANCY_SILK_DIR}/10.jpeg`,
    badge: 'Unique Combo',
    stock: 10,
    description:
      'Hot magenta floral saree finished with an antique champagne beige-gold contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-pearl-coral',
    code: 'KBF-11',
    name: 'Pearl Ivory & Coral Red',
    bodyColor: '#E3CFC2',
    borderColor: '#C93228',
    borderFamily: 'Red & Maroon',
    image: `${FANCY_SILK_DIR}/11.jpeg`,
    stock: 10,
    description:
      'Pearl ivory floral saree framed with a bright coral red contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-blush-olive',
    code: 'KBF-12',
    name: 'Dusty Blush & Moss Olive',
    bodyColor: '#CFAAB0',
    borderColor: '#4D5E23',
    borderFamily: 'Green Border',
    image: `${FANCY_SILK_DIR}/12.jpeg`,
    stock: 10,
    description:
      'Dusty blush floral saree paired with an earthy moss olive contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-peacock-crimson',
    code: 'KBF-13',
    name: 'Peacock Blue & Crimson Maroon',
    bodyColor: '#1677A8',
    borderColor: '#6E1F2A',
    borderFamily: 'Red & Maroon',
    image: `${FANCY_SILK_DIR}/13.jpeg`,
    badge: 'Showstopper',
    stock: 10,
    description:
      'Peacock blue floral saree paired with a rich crimson maroon contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
  {
    ...FANCY_META,
    id: 'fancy-coral-pine',
    code: 'KBF-14',
    name: 'Coral Rose & Pine Green',
    bodyColor: '#E3466E',
    borderColor: '#244F3E',
    borderFamily: 'Green Border',
    image: `${FANCY_SILK_DIR}/14.jpeg`,
    badge: 'Trending',
    stock: 10,
    description:
      'Coral rose floral saree anchored with a deep pine green contrast border, contrasting rich pallu, contrast blouse piece, and gold zari woven with matching 110 charisma finish.',
  },
]

// Auto-discovered sarees from any extra folders placed inside public/sarees/
export const AUTO_SAREE_SHADES = Array.isArray(autoData?.shades) ? autoData.shades : []

// ID of the most recently posted saree collection (used by HeroSpotlightDeck)
export const LATEST_COLLECTION_ID = autoData?.latestCollectionId || null

// All live sarees across every active collection
export const SAREE_SHADES = [...SOFT_SILK_SHADES, ...FANCY_SILK_SHADES, ...AUTO_SAREE_SHADES]

const AUTO_LIVE_CATEGORIES = (Array.isArray(autoData?.collections) ? autoData.collections : [])
  .slice()
  .sort((a, b) => String(a.latestImageTime || '').localeCompare(String(b.latestImageTime || '')))
  .map((col) => ({
    id: col.id,
    collectionId: col.id,
    name: col.shortName || col.name,
    subtitle: `${col.count} Shades · ₹${col.offerPrice.toLocaleString('en-IN')}`,
    image: col.coverImage,
    status: 'live',
    target: '#collection',
    badge: col.id === LATEST_COLLECTION_ID ? 'Latest · Live' : 'New · Live',
  }))

export const CATEGORIES = [
  ...[...AUTO_LIVE_CATEGORIES].reverse(),
  {
    id: 'kubera-fancy',
    collectionId: 'kubera-fancy',
    name: 'Kubera Fancy',
    subtitle: 'Kubera Silk · 14 Shades · ₹1,099',
    image: `${FANCY_SILK_DIR}/1.jpeg`,
    status: 'live',
    target: '#collection',
    badge: 'Live Now',
  },
  {
    id: 'soft-silk',
    collectionId: 'kubera-soft',
    name: 'Soft Silk',
    subtitle: 'Kubera Soft · 12 Shades · ₹999',
    image: `${SOFT_SILK_DIR}/1.jpeg`,
    status: 'live',
    target: '#collection',
    badge: 'Live Now',
  },
  {
    id: 'kanchipuram',
    name: 'Kanchipuram Silk',
    subtitle: 'Bridal Weaves',
    image: `${SOFT_SILK_DIR}/4.jpeg`,
    status: 'soon',
    badge: 'Coming Soon',
  },
  {
    id: 'banarasi',
    name: 'Banarasi Silk',
    subtitle: 'Royal Brocade',
    image: `${SOFT_SILK_DIR}/5.jpeg`,
    status: 'soon',
    badge: 'Coming Soon',
  },
  {
    id: 'cotton-daily',
    name: 'Cotton Sarees',
    subtitle: 'Everyday Grace',
    image: `${SOFT_SILK_DIR}/10.jpeg`,
    status: 'soon',
    badge: 'Coming Soon',
  },
]

export const BORDER_FILTERS = [
  'All',
  'Green Border',
  'Purple & Magenta',
  'Blue & Navy',
  'Red & Maroon',
  'Gold & Warm',
]

export function getSareePrice(saree) {
  return Number.isFinite(saree?.offerPrice) ? saree.offerPrice : STORE_CONFIG.offerPrice
}

export function getSareeMrp(saree) {
  return Number.isFinite(saree?.mrp) ? saree.mrp : STORE_CONFIG.mrp
}

export function getSareeDiscountPercent(saree) {
  const mrp = getSareeMrp(saree)
  const offer = getSareePrice(saree)
  if (!mrp || mrp <= offer) return 0
  return Math.round(((mrp - offer) / mrp) * 100)
}

export function getCollectionById(collectionId) {
  return COLLECTIONS.find((c) => c.id === collectionId) || COLLECTIONS[0]
}

export function formatINR(amount) {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function calculateShipping(totalQty) {
  if (totalQty <= 0) return 0
  return totalQty > 2 ? STORE_CONFIG.shippingFeeAbove2 : STORE_CONFIG.shippingFeeUpTo2
}

export const MIN_3D_QTY = 4

/**
 * 3D Products shipping tiers:
 *   4–10 pieces  : ₹50 (minimum order 4 pieces)
 *   11–20 pieces : ₹100 (more than 10)
 *   21+ pieces   : ₹150 (more than 20)
 */
export function calculate3DShipping(qty3d) {
  if (qty3d <= 0) return 0
  if (qty3d > 20) return 150
  if (qty3d > 10) return 100
  return 50
}

/**
 * Category-aware bag shipping & wording helper.
 * Handles sarees only, 3D products only, or mixed bags.
 */
export function calculateBagShipping(items = []) {
  const sareeQty = items.reduce(
    (sum, item) => sum + (item?.saree?.is3DProduct ? 0 : Number(item.qty) || 0),
    0
  )
  const product3dQty = items.reduce(
    (sum, item) => sum + (item?.saree?.is3DProduct ? Number(item.qty) || 0 : 0),
    0
  )
  const sareeShipping = calculateShipping(sareeQty)
  const product3dShipping = calculate3DShipping(product3dQty)
  const total = sareeShipping + product3dShipping

  const isOnly3D = product3dQty > 0 && sareeQty === 0
  const isOnlySarees = sareeQty > 0 && product3dQty === 0

  let label = ''
  if (isOnly3D) {
    label =
      product3dQty > 20
        ? '21+ pieces'
        : product3dQty > 10
          ? '11–20 pieces'
          : '4–10 pieces'
  } else if (isOnlySarees) {
    label = sareeQty > 2 ? '3+ sarees' : '1–2 sarees'
  } else if (sareeQty > 0 && product3dQty > 0) {
    label = `${sareeQty} saree${sareeQty > 1 ? 's' : ''} + ${product3dQty} pc${product3dQty > 1 ? 's' : ''}`
  }

  const totalQty = sareeQty + product3dQty
  const itemWord = isOnly3D
    ? totalQty > 1
      ? 'Pieces'
      : 'Piece'
    : isOnlySarees
      ? totalQty > 1
        ? 'Sarees'
        : 'Saree'
      : totalQty > 1
        ? 'Items'
        : 'Item'

  const taxNote = isOnly3D
    ? 'Product prices are inclusive of all taxes (GST included).'
    : isOnlySarees
      ? 'Saree prices are inclusive of all taxes (GST included).'
      : 'All prices are inclusive of all taxes (GST included).'

  return { total, label, sareeQty, product3dQty, isOnly3D, isOnlySarees, itemWord, taxNote }
}

export function buildWhatsAppUrl(message) {
  const encoded = encodeURIComponent(message)
  if (STORE_CONFIG.whatsappNumber) {
    return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encoded}`
  }
  return `https://wa.me/?text=${encoded}`
}
