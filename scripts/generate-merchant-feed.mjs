/**
 * Auto-generates `public/merchant-feed.xml` (Google Merchant Center RSS 2.0 XML feed)
 * directly from your website's live catalog — zero manual saree re-uploading ever!
 *
 * Google fetches: https://www.ramyafashionsandproducts.in/merchant-feed.xml
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SITE = 'https://www.ramyafashionsandproducts.in'

function escXml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function fullImageUrl(relPath) {
  const encoded = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
  return `${SITE}${encoded.startsWith('/') ? '' : '/'}${encoded}`
}

function parseCuratedFromSareesJs() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'sarees.js'), 'utf8')
  const items = []

  const extractBlock = (constName, folder, mrp, offerPrice, collectionName) => {
    const start = src.indexOf(`export const ${constName} = [`)
    if (start === -1) return
    const end = src.indexOf('\n]', start)
    const block = src.slice(start, end)
    // Match each object block by code
    const chunks = block.split(/\n  \{\s*\n/).slice(1)
    for (const chunk of chunks) {
      const code = chunk.match(/code:\s*'([^']+)'/)?.[1]
      const name = chunk.match(/name:\s*'([^']+)'/)?.[1]
      const imgMatch = chunk.match(/image:\s*`\$\{(SOFT_SILK_DIR|FANCY_SILK_DIR)\}\/([^`]+)`/)
      const desc = chunk.match(/description:\s*\n?\s*'([^']+)'/)?.[1]
      const stock = Number(chunk.match(/stock:\s*(\d+)/)?.[1] || 10)
      if (!code || !name || !imgMatch) continue
      items.push({
        code,
        name,
        collectionName,
        mrp,
        offerPrice,
        stock,
        image: `/sarees/${folder}/${imgMatch[2]}`,
        description: desc || `${name} — ${collectionName} from Ramya Fashions and Products.`,
      })
    }
  }

  extractBlock('SOFT_SILK_SHADES', 'Kubera Silk Soft Sarees', 1500, 950, 'Kubera Soft Silk Sarees')
  extractBlock('FANCY_SILK_SHADES', 'Kubera Silk Fancy Sarees', 2500, 1050, 'Kubera Silk Fancy Sarees')
  return items
}

function main() {
  const curated = parseCuratedFromSareesJs()
  const autoPath = path.join(ROOT, 'src', 'data', 'autoCollections.generated.json')
  const autoData = fs.existsSync(autoPath)
    ? JSON.parse(fs.readFileSync(autoPath, 'utf8'))
    : { shades: [] }

  const all = [
    ...curated,
    ...(Array.isArray(autoData.shades) ? autoData.shades : []),
  ]

  const itemsXml = all
    .map((p) => {
      const title = `${p.name} — ${p.collectionName}`
      const link = `${SITE}/?saree=${encodeURIComponent(p.code)}`
      const imgUrl = fullImageUrl(p.image)
      const avail = (p.stock ?? 10) > 0 ? 'in_stock' : 'out_of_stock'
      const priceStr = `${Number(p.offerPrice).toFixed(2)} INR`
      const mrpStr = `${Number(p.mrp).toFixed(2)} INR`
      const hasSale = Number(p.mrp) > Number(p.offerPrice)

      return `    <item>
      <g:id>${escXml(p.code)}</g:id>
      <g:title>${escXml(title)}</g:title>
      <g:description>${escXml(p.description)}</g:description>
      <g:link>${escXml(link)}</g:link>
      <g:image_link>${escXml(imgUrl)}</g:image_link>
      <g:brand>Ramya Fashions and Products</g:brand>
      <g:condition>new</g:condition>
      <g:availability>${avail}</g:availability>
      <g:price>${hasSale ? mrpStr : priceStr}</g:price>${
        hasSale ? `\n      <g:sale_price>${priceStr}</g:sale_price>` : ''
      }
      <g:google_product_category>Apparel &amp; Accessories &gt; Clothing &gt; Traditional &amp; Ceremonial Clothing &gt; Saris &amp; Lehengas</g:google_product_category>
      <g:product_type>${escXml(p.collectionName)}</g:product_type>
      <g:identifier_exists>false</g:identifier_exists>
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Standard Pan-India Shipping</g:service>
        <g:price>100.00 INR</g:price>
      </g:shipping>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Ramya Fashions and Products</title>
    <link>${SITE}</link>
    <description>Direct manufacturer silk sarees — Kubera Soft Silk, Fancy, Pattu &amp; Semi Soft Silk Sarees.</description>
${itemsXml}
  </channel>
</rss>
`

  const outPath = path.join(ROOT, 'public', 'merchant-feed.xml')
  fs.writeFileSync(outPath, xml, 'utf8')
  console.log(`[merchant-feed] Generated public/merchant-feed.xml with ${all.length} product(s).`)
}

main()
