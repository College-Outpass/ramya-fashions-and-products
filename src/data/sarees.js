export const STORE_CONFIG = {
  brandName: 'Ramya Fashions and Products',
  shortName: 'Ramya',
  tagline: 'Draped in Grand Zari. Priced Direct from Manufacturer.',
  collectionName: 'Kubera Soft Silk Sarees',
  collectionTag: 'Uniform Collection · Party Wear',
  mrp: 1500,
  offerPrice: 950,
  shippingNote: '+ Shipping',
  // Replace with your 12-digit WhatsApp number (country code + number, no + or spaces)
  whatsappNumber: '919515189060',
  whatsappDisplay: '+91 95151 89060',
  instagramHandle: '@ramya_fashions_boutique60',
  instagramUrl: 'https://www.instagram.com/ramya_fashions_boutique60',
  domain: 'https://ramyafashionsandproducts.in',
  email: 'ramyafashionsboutique@gmail.com',
  // Direct UPI config (0% fee — replace with your real UPI ID, e.g. '9515189060@ybl' or 'ramyafashions@okaxis')
  upiId: '',
  upiPayeeName: 'Ramya Fashions and Products',
  // Flat shipping rule: ₹100 for 1–2 sarees, ₹150 for 3+ sarees
  shippingFeeUpTo2: 100,
  shippingFeeAbove2: 150,
  location: 'India · Pan-India Shipping Available',
}

export const SAREE_SHADES = [
  {
    id: 'lotus-rose-green',
    code: 'KBR-01',
    name: 'Lotus Rose & Bottle Green',
    bodyColor: '#C94D63',
    borderColor: '#164633',
    borderFamily: 'Green Border',
    image: '/sarees/1.jpeg',
    openPalluImage: '/sarees/2.jpeg',
    altPalluImage: '/sarees/7.jpeg',
    modelImage: '/sarees/8.jpeg',
    featured: true,
    badge: 'Signature Look',
    stock: 10,
    description:
      'Rich lotus-rose soft silk body woven with intricate woven putta motifs, paired with an antique copper-zari bottle green border, grand pallu & matching contrast blouse.',
  },
  {
    id: 'mustard-forest',
    code: 'KBR-02',
    name: 'Antique Mustard & Forest Green',
    bodyColor: '#A67B1B',
    borderColor: '#1B4D3E',
    borderFamily: 'Green Border',
    image: '/sarees/3.jpeg',
    badge: 'Festive Hit',
    stock: 10,
    description:
      'Warm festive mustard soft silk adorned with delicate gold zari putta, framed by a classic temple-edge forest green zari border & rich contrast pallu.',
  },
  {
    id: 'peacock-magenta',
    code: 'KBR-03',
    name: 'Peacock Teal & Rani Magenta',
    bodyColor: '#1F6E75',
    borderColor: '#8F1265',
    borderFamily: 'Purple & Magenta',
    image: '/sarees/4.jpeg',
    badge: 'Trending',
    stock: 10,
    description:
      'Striking peacock teal silk contrasted with vibrant rani magenta temple border, grand zari putta all over & matching woven blouse piece.',
  },
  {
    id: 'royal-plum-olive',
    code: 'KBR-04',
    name: 'Royal Plum & Olive Green',
    bodyColor: '#683878',
    borderColor: '#4D6D2D',
    borderFamily: 'Green Border',
    image: '/sarees/5.jpeg',
    badge: 'Party Wear',
    stock: 10,
    description:
      'Regal plum body glowing with shimmering gold zari buttas, finished with an earthy olive green temple border and richly woven pallu.',
  },
  {
    id: 'slate-midnight',
    code: 'KBR-05',
    name: 'Slate Grey & Midnight Navy',
    bodyColor: '#787C82',
    borderColor: '#1C2A63',
    borderFamily: 'Blue & Navy',
    image: '/sarees/6.jpeg',
    badge: 'Elegant Choice',
    stock: 10,
    description:
      'Contemporary slate grey soft silk highlighted by copper-gold zari motifs and a deep midnight navy zari temple border.',
  },
  {
    id: 'jamun-marigold',
    code: 'KBR-06',
    name: 'Deep Jamun & Marigold Gold',
    bodyColor: '#572A5E',
    borderColor: '#9E6E0B',
    borderFamily: 'Gold & Warm',
    image: '/sarees/9.jpeg',
    badge: 'Best Seller',
    stock: 10,
    description:
      'Deep jamun wine silk paired with lustrous marigold gold temple border, classic zari putta across the pleats & contrast blouse.',
  },
  {
    id: 'seafoam-violet',
    code: 'KBR-07',
    name: 'Seafoam Mint & Violet Purple',
    bodyColor: '#5FA39B',
    borderColor: '#6E1878',
    borderFamily: 'Purple & Magenta',
    image: '/sarees/10.jpeg',
    badge: 'Fresh Shade',
    stock: 10,
    description:
      'Breezy seafoam mint soft silk elevated by a jewel-toned violet purple zari border and ornate temple edging.',
  },
  {
    id: 'misty-steel-peacock',
    code: 'KBR-08',
    name: 'Misty Steel & Peacock Blue',
    bodyColor: '#6F8791',
    borderColor: '#13445E',
    borderFamily: 'Blue & Navy',
    image: '/sarees/11.jpeg',
    stock: 10,
    description:
      'Subtle steel-blue body woven with warm copper-gold putta motifs and paired with a deep peacock blue contrast zari border.',
  },
  {
    id: 'mehendi-pine',
    code: 'KBR-09',
    name: 'Mehendi Lime & Pine Green',
    bodyColor: '#8C911D',
    borderColor: '#1D4B3B',
    borderFamily: 'Green Border',
    image: '/sarees/12.jpeg',
    badge: 'Wedding Pick',
    stock: 10,
    description:
      'Radiant mehendi lime silk designed for haldi & daytime celebrations, anchored with a rich pine green temple zari border.',
  },
  {
    id: 'sage-ocean',
    code: 'KBR-10',
    name: 'Sage Olive & Ocean Teal',
    bodyColor: '#6C6F45',
    borderColor: '#0F6A85',
    borderFamily: 'Blue & Navy',
    image: '/sarees/13.jpeg',
    stock: 10,
    description:
      'Understated sage olive silk accented by luminous gold zari puttas and a vivid ocean teal contrasting border & pallu.',
  },
  {
    id: 'lavender-violet',
    code: 'KBR-11',
    name: 'Dusty Lavender & Royal Violet',
    bodyColor: '#7E648F',
    borderColor: '#5E1278',
    borderFamily: 'Purple & Magenta',
    image: '/sarees/14.jpeg',
    badge: 'New Arrival',
    stock: 10,
    description:
      'Graceful dusty lavender soft silk paired with a rich royal violet temple border, grand zari weave & contrast blouse.',
  },
  {
    id: 'lilac-indigo',
    code: 'KBR-12',
    name: 'Smoky Lilac & Indigo Blue',
    bodyColor: '#746C80',
    borderColor: '#2E2785',
    borderFamily: 'Blue & Navy',
    image: '/sarees/15.jpeg',
    stock: 10,
    description:
      'Refined smoky lilac silk illuminated by antique gold putta motifs and framed with a bold indigo blue zari border.',
  },
]

export const CATEGORIES = [
  {
    id: 'kubera-silk',
    name: 'Kubera Soft Silk',
    subtitle: '12 Shades · ₹950',
    image: '/sarees/1.jpeg',
    status: 'live',
    target: '#collection',
    badge: 'Live Now',
  },
  {
    id: 'uniform-bulk',
    name: 'Uniform Collection',
    subtitle: 'Bulk Group Orders',
    image: '/sarees/3.jpeg',
    status: 'live',
    target: '#craft',
    badge: 'Bulk Ready',
  },
  {
    id: 'kanchipuram',
    name: 'Kanchipuram Silk',
    subtitle: 'Bridal Weaves',
    image: '/sarees/4.jpeg',
    status: 'soon',
    badge: 'Coming Soon',
  },
  {
    id: 'banarasi',
    name: 'Banarasi Silk',
    subtitle: 'Royal Brocade',
    image: '/sarees/5.jpeg',
    status: 'soon',
    badge: 'Coming Soon',
  },
  {
    id: 'cotton-daily',
    name: 'Cotton Sarees',
    subtitle: 'Everyday Grace',
    image: '/sarees/10.jpeg',
    status: 'soon',
    badge: 'Coming Soon',
  },
  {
    id: '3d-products',
    name: '3D Products',
    subtitle: 'Phase 2 Launch',
    image: '/sarees/9.jpeg',
    status: 'soon',
    badge: 'Soon',
  },
]

export const BORDER_FILTERS = [
  'All',
  'Green Border',
  'Purple & Magenta',
  'Blue & Navy',
  'Gold & Warm',
]

export function formatINR(amount) {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function calculateShipping(totalQty) {
  if (totalQty <= 0) return 0
  return totalQty > 2 ? STORE_CONFIG.shippingFeeAbove2 : STORE_CONFIG.shippingFeeUpTo2
}

export function buildWhatsAppUrl(message) {
  const encoded = encodeURIComponent(message)
  if (STORE_CONFIG.whatsappNumber) {
    return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encoded}`
  }
  return `https://wa.me/?text=${encoded}`
}
