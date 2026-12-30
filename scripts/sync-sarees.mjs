/**
 * Auto-discovers saree collection folders in `public/sarees/` (beyond the two
 * hand-curated collections) and reads their `Details.txt` + unique image files.
 *
 * Outputs:
 *   - src/data/autoCollections.generated.json  (imported by src/data/sarees.js)
 *   - api/_autoPrices.js                       (imported by api/create-order.js)
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const ROOT = process.cwd()
const SAREES_ROOT = path.join(ROOT, 'public', 'sarees')
const CURATED_FOLDERS = new Set(['Kubera Silk Soft Sarees', 'Kubera Silk Fancy Sarees'])
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp'])

const DEFAULT_SWATCHES = [
  ['#8B2635', '#D4A84B'],
  ['#1B4D3E', '#9E6E0B'],
  ['#1F4E78', '#C94D63'],
  ['#5C2C6D', '#4D6D2D'],
  ['#8C5A1B', '#1C2A63'],
  ['#0F6A68', '#6E1878'],
]

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function makePrefix(folderName, usedPrefixes) {
  const words = folderName
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  let base = words
    .map((w) => w[0].toUpperCase())
    .join('')
    .slice(0, 4)
  if (base.length < 2) base = folderName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'SR'
  let candidate = base
  let counter = 2
  while (usedPrefixes.has(candidate)) {
    candidate = `${base}${counter}`
    counter += 1
  }
  usedPrefixes.add(candidate)
  return candidate
}

function parseDetailsTxt(filePath, folderName) {
  const defaults = {
    category: folderName,
    collectionName: folderName,
    description: `${folderName} — direct manufacturer price with rich zari finish.`,
    mrp: 1500,
    offerPrice: 950,
    stock: 10,
    tag: 'Direct Manufacturer · New Arrival',
    prefix: '',
  }
  if (!fs.existsSync(filePath)) return defaults

  const raw = fs.readFileSync(filePath, 'utf8')
  const map = {}
  for (const line of raw.split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim().toLowerCase()
    const value = line.slice(idx + 1).trim()
    if (key && value) map[key] = value
  }

  const num = (v, fallback) => {
    if (!v) return fallback
    const cleaned = Number(String(v).replace(/[^\d.]/g, ''))
    return Number.isFinite(cleaned) && cleaned > 0 ? Math.round(cleaned) : fallback
  }

  const rawOffer = num(map['offer price'] || map['offer'] || map['price'], defaults.offerPrice)
  const rawMrp = num(map['mrp'] || map['original price'], Math.max(defaults.mrp, rawOffer))

  return {
    category: map['category'] || defaults.category,
    collectionName: map['collection name'] || map['collection'] || map['category'] || defaults.collectionName,
    description: map['description'] || defaults.description,
    mrp: rawMrp,
    offerPrice: rawOffer,
    stock: num(map['stock per saree'] || map['stock'], defaults.stock),
    tag: map['tag'] || `${map['category'] || folderName} · Direct Price`,
    prefix: (map['code prefix'] || map['prefix'] || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
  }
}

function naturalSort(a, b) {
  const na = parseInt(path.parse(a).name, 10)
  const nb = parseInt(path.parse(b).name, 10)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
}

function loadCustomShadeMeta() {
  const metaPath = path.join(ROOT, 'src', 'data', 'customShadeMeta.json')
  if (!fs.existsSync(metaPath)) return {}
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf8'))
  } catch {
    return {}
  }
}

function main() {
  if (!fs.existsSync(SAREES_ROOT)) {
    console.warn('[sync-sarees] No public/sarees directory found.')
    return
  }

  const customMeta = loadCustomShadeMeta()

  const entries = fs
    .readdirSync(SAREES_ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !CURATED_FOLDERS.has(d.name))
    .sort((a, b) => a.name.localeCompare(b.name))

  const usedPrefixes = new Set(['KBR', 'KBF'])
  const collections = []
  const shades = []
  const priceByPrefix = {}

  for (const dir of entries) {
    const folderName = dir.name
    const folderPath = path.join(SAREES_ROOT, folderName)
    const files = fs
      .readdirSync(folderPath)
      .filter((f) => IMAGE_EXTS.has(path.extname(f).toLowerCase()))
      .sort(naturalSort)

    if (files.length === 0) continue

    // Deduplicate identical images via MD5
    const seenHashes = new Set()
    const uniqueFiles = []
    let latestImageMtimeMs = 0
    for (const file of files) {
      const fullPath = path.join(folderPath, file)
      const buf = fs.readFileSync(fullPath)
      const hash = crypto.createHash('md5').update(buf).digest('hex')
      if (seenHashes.has(hash)) {
        console.log(`[sync-sarees] Skipped duplicate image: ${folderName}/${file}`)
        continue
      }
      seenHashes.add(hash)
      uniqueFiles.push(file)
      const mtimeMs = fs.statSync(fullPath).mtimeMs
      if (mtimeMs > latestImageMtimeMs) latestImageMtimeMs = mtimeMs
    }

    const details = parseDetailsTxt(path.join(folderPath, 'Details.txt'), folderName)
    const collectionId = slugify(folderName)
    const prefix =
      details.prefix && !usedPrefixes.has(details.prefix)
        ? (usedPrefixes.add(details.prefix), details.prefix)
        : makePrefix(folderName, usedPrefixes)

    priceByPrefix[prefix] = details.offerPrice

    const shortName = details.category.replace(/\s+sarees?$/i, '').trim() || details.collectionName
    collections.push({
      id: collectionId,
      name: details.collectionName,
      shortName,
      category: details.category,
      prefix,
      tag: details.tag,
      mrp: details.mrp,
      offerPrice: details.offerPrice,
      description: details.description,
      highlights: [
        details.description,
        'Direct manufacturer price · Pan-India shipping',
        `In stock (${details.stock} pieces per shade ready to dispatch)`,
      ],
      coverImage: `/sarees/${folderName}/${uniqueFiles[0]}`,
      count: uniqueFiles.length,
      latestImageTime: latestImageMtimeMs ? new Date(latestImageMtimeMs).toISOString() : null,
    })

    uniqueFiles.forEach((file, idx) => {
      const numStr = String(idx + 1).padStart(2, '0')
      const code = `${prefix}-${numStr}`
      const override = customMeta[code] || {}
      const [defaultBody, defaultBorder] = DEFAULT_SWATCHES[idx % DEFAULT_SWATCHES.length]
      shades.push({
        collectionId,
        collectionName: details.collectionName,
        category: details.category,
        mrp: details.mrp,
        offerPrice: details.offerPrice,
        id: `${collectionId}-${numStr}`,
        code,
        name: override.name || `${shortName} Design ${numStr}`,
        bodyColor: override.bodyColor || defaultBody,
        borderColor: override.borderColor || defaultBorder,
        borderFamily: override.borderFamily || 'All Shades',
        image: `/sarees/${folderName}/${file}`,
        stock: details.stock,
        badge: override.badge || (idx === 0 ? 'New Arrival' : undefined),
        description: override.description || details.description,
      })
    })
  }

  const latestCollection = collections
    .slice()
    .sort((a, b) => String(b.latestImageTime || '').localeCompare(String(a.latestImageTime || '')))[0]
  const latestCollectionId = latestCollection ? latestCollection.id : null

  const outJsonPath = path.join(ROOT, 'src', 'data', 'autoCollections.generated.json')
  fs.writeFileSync(
    outJsonPath,
    JSON.stringify({ latestCollectionId, collections, shades }, null, 2) + '\n',
    'utf8'
  )

  const outPricePath = path.join(ROOT, 'api', '_autoPrices.js')
  const priceLines = [
    '// Auto-generated by scripts/sync-sarees.mjs — do not edit manually.',
    `export const AUTO_PRICE_BY_PREFIX = ${JSON.stringify(priceByPrefix, null, 2)}`,
    '',
  ]
  fs.writeFileSync(outPricePath, priceLines.join('\n'), 'utf8')

  console.log(
    `[sync-sarees] Synced ${collections.length} auto collection(s), ${shades.length} saree(s).`
  )
}

main()
