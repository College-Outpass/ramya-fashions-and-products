import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const PRODUCTS_DIR = path.join(ROOT, 'public', '3D Products')
const META_PATH = path.join(ROOT, 'src', 'data', 'products3d.json')
const OUT_PATH = path.join(ROOT, 'src', 'data', 'autoProducts3d.generated.json')

const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const VID_EXT = new Set(['.mp4', '.webm', '.mov'])

function naturalSort(a, b) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return {}
  }
}

function titleFromFolder(folderName) {
  return folderName
    .replace(/[_-]+/g, ' ')
    .replace(/\bLittel\b/gi, 'Little')
    .trim()
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const metaMap = readJson(META_PATH)
const products = []

if (fs.existsSync(PRODUCTS_DIR)) {
  const entries = fs
    .readdirSync(PRODUCTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => naturalSort(a.name, b.name))

  entries.forEach((dir, idx) => {
    const folderName = dir.name
    const folderPath = path.join(PRODUCTS_DIR, folderName)
    const files = fs
      .readdirSync(folderPath, { withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => f.name)
      .sort(naturalSort)

    const images = files
      .filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))
      .map((f) => `/3D Products/${folderName}/${f}`)

    const videos = files
      .filter((f) => VID_EXT.has(path.extname(f).toLowerCase()))
      .map((f) => `/3D Products/${folderName}/${f}`)

    if (images.length === 0 && videos.length === 0) return

    const meta = metaMap[folderName] || {}
    const displayName = meta.name || titleFromFolder(folderName)
    const code = meta.code || `3DP-${String(idx + 1).padStart(2, '0')}`
    const offerPrice = Number.isFinite(Number(meta.offerPrice)) ? Number(meta.offerPrice) : 199
    const mrp = Number.isFinite(Number(meta.mrp)) ? Number(meta.mrp) : Math.round(offerPrice * 1.6)
    const stock = Number.isFinite(Number(meta.stock)) ? Number(meta.stock) : 15

    products.push({
      id: meta.id || slugify(folderName),
      folderName,
      code,
      name: displayName,
      shortName: meta.shortName || displayName,
      collectionId: '3d-products',
      collectionName: '3D Printed Products',
      category: '3D Printed Products',
      borderFamily: meta.tag || '3D Printed',
      tag: meta.tag || '3D Printed · Decor',
      badge: meta.badge || '3D Crafted',
      mrp,
      offerPrice,
      stock,
      material: meta.material || 'Premium 3D Filament',
      dimensions: meta.dimensions || {
        height: 'Update via .bat',
        width: 'Update via .bat',
        depth: 'Update via .bat',
        weight: 'Update via .bat',
      },
      shortDescription:
        meta.shortDescription ||
        `Precision 3D-printed ${displayName} crafted for gifting and home decor.`,
      description:
        meta.description ||
        `Carefully crafted ${displayName} produced with precision 3D printing for crisp detail and lasting quality.`,
      highlights: Array.isArray(meta.highlights)
        ? meta.highlights
        : ['Precision 3D-printed detailing', 'Lightweight & durable build', 'Ready for gifting & pan-India shipping'],
      image: images[0] || '',
      images,
      videos,
      is3DProduct: true,
    })
  })
}

const payload = {
  generatedAt: new Date().toISOString(),
  products,
}

fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8')
console.log(`[sync-3d-products] Synced ${products.length} 3D product category(s).`)
