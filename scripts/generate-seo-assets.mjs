/**
 * Generates full SEO assets automatically during every `npm run build`:
 * 1. `public/sitemap.xml` & `dist/sitemap.xml` (with Google Image Sitemap entries!)
 * 2. Static pre-rendered SEO HTML pages in `dist/collections/<id>/index.html`
 *    and `dist/product/<CODE>/index.html` with unique <title>, <meta name="description">,
 *    <link rel="canonical">, Open Graph/Twitter tags, Product/CollectionPage/BreadcrumbList
 *    JSON-LD, and crawlable <noscript> HTML — while still booting the full interactive React app!
 * 3. Injects live ItemList JSON-LD + <noscript> catalog links into `dist/index.html`.
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const DIST = path.join(ROOT, 'dist')
const SITE = 'https://www.ramyafashionsandproducts.in'
const TODAY = new Date().toISOString().slice(0, 10)

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escXml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function fullUrl(relPath) {
  if (!relPath) return `${SITE}/brand-logo.jpg`
  if (/^https?:\/\//i.test(relPath)) return relPath
  const encoded = relPath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')
  return `${SITE}${encoded.startsWith('/') ? '' : '/'}${encoded}`
}

function parseCuratedSarees() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'sarees.js'), 'utf8')
  const items = []

  const extractBlock = (constName, collectionId, collectionName, folder, mrp, offerPrice) => {
    const start = src.indexOf(`export const ${constName} = [`)
    if (start === -1) return
    const end = src.indexOf('\n]', start)
    const block = src.slice(start, end)
    const chunks = block.split(/\n  \{\s*\n/).slice(1)
    for (const chunk of chunks) {
      const code = chunk.match(/code:\s*'([^']+)'/)?.[1]
      const name = chunk.match(/name:\s*'([^']+)'/)?.[1]
      const imgMatch = chunk.match(/image:\s*`\$\{(SOFT_SILK_DIR|FANCY_SILK_DIR)\}\/([^`]+)`/)
      const desc = chunk.match(/description:\s*\n?\s*'([^']+)'/)?.[1]
      const borderFamily = chunk.match(/borderFamily:\s*'([^']+)'/)?.[1] || ''
      const stock = Number(chunk.match(/stock:\s*(\d+)/)?.[1] || 10)
      if (!code || !name || !imgMatch) continue
      items.push({
        code,
        name,
        collectionId,
        collectionName,
        mrp,
        offerPrice,
        stock,
        borderFamily,
        image: `/sarees/${folder}/${imgMatch[2]}`,
        description:
          desc ||
          `${name} ${collectionName} with grand zari work, rich pallu and blouse piece from Ramya Fashions and Products.`,
        is3DProduct: false,
      })
    }
  }

  extractBlock(
    'SOFT_SILK_SHADES',
    'kubera-soft',
    'Kubera Soft Silk Sarees',
    'Kubera Silk Soft Sarees',
    1500,
    999
  )
  extractBlock(
    'FANCY_SILK_SHADES',
    'kubera-fancy',
    'Kubera Silk Fancy Sarees',
    'Kubera Silk Fancy Sarees',
    2500,
    1099
  )
  return items
}

function loadCatalog() {
  const curatedSarees = parseCuratedSarees()
  const autoPath = path.join(ROOT, 'src', 'data', 'autoCollections.generated.json')
  const autoData = fs.existsSync(autoPath)
    ? JSON.parse(fs.readFileSync(autoPath, 'utf8'))
    : { collections: [], shades: [] }

  const p3dPath = path.join(ROOT, 'src', 'data', 'autoProducts3d.generated.json')
  const p3dData = fs.existsSync(p3dPath)
    ? JSON.parse(fs.readFileSync(p3dPath, 'utf8'))
    : { products: [] }

  const curatedCollections = [
    {
      id: 'kubera-soft',
      name: 'Kubera Soft Silk Sarees',
      shortName: 'Kubera Soft Silk',
      mrp: 1500,
      offerPrice: 999,
      description:
        'Trending party wear Kubera Soft Silk Sarees with grand zari work putta, contrasting rich pallu & matching contrast blouse piece. Direct manufacturer price ₹999 (incl. of all taxes).',
    },
    {
      id: 'kubera-fancy',
      name: 'Kubera Silk Fancy Sarees',
      shortName: 'Kubera Silk Fancy',
      mrp: 2500,
      offerPrice: 1099,
      description:
        'Kubera Silk Fancy Sarees with contrast border, rich woven pallu, contrast blouse & gold zari 110 charisma finish. Direct manufacturer price ₹1,099 (incl. of all taxes).',
    },
  ]

  const products3d = Array.isArray(p3dData.products) ? p3dData.products : []
  const autoCollections = Array.isArray(autoData.collections) ? autoData.collections : []
  const autoShades = Array.isArray(autoData.shades) ? autoData.shades : []

  const collections = [...curatedCollections, ...autoCollections]
  if (products3d.length > 0) {
    collections.push({
      id: '3d-products',
      name: '3D Printed Devotional & Return Gift Products',
      shortName: '3D Printed Products',
      mrp: 249,
      offerPrice: 80,
      description:
        '3D printed devotional keychains, Lakshmi Devi & Ganapathi Kumkum Bharana return gifts, and LED tea light candle holders starting at ₹80 per piece (min. 4 pcs).',
      is3DCollection: true,
    })
  }

  const products = [...curatedSarees, ...autoShades, ...products3d]
  return { collections, products }
}

function replaceMeta(html, { title, description, canonical, ogImage, ogType = 'website', jsonLd, noscriptHtml }) {
  let out = html

  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(title)}</title>`)
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/i,
    `<meta name="description" content="${escHtml(description)}" />`
  )
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:title" content="${escHtml(title)}" />`
  )
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:description" content="${escHtml(description)}" />`
  )
  out = out.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:url" content="${escHtml(canonical)}" />`
  )
  out = out.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:image" content="${escHtml(ogImage)}" />`
  )
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/i,
    `<meta property="og:type" content="${escHtml(ogType)}" />`
  )
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${escHtml(title)}" />`
  )
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${escHtml(description)}" />`
  )
  out = out.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/i,
    `<meta name="twitter:image" content="${escHtml(ogImage)}" />`
  )
  out = out.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
    `<link rel="canonical" href="${escHtml(canonical)}" />`
  )

  if (jsonLd) {
    const scriptTag = `\n    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    out = out.replace('</head>', `${scriptTag}\n  </head>`)
  }

  if (noscriptHtml) {
    out = out.replace(
      '<div id="root"></div>',
      `<div id="root"></div>\n    <noscript>${noscriptHtml}</noscript>`
    )
  }

  return out
}

function writePage(relPath, html) {
  const filePath = path.join(DIST, relPath)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, html, 'utf8')
}

function buildSitemap(collections, products) {
  const urls = []

  urls.push(`  <url>
    <loc>${SITE}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>`)

  for (const col of collections) {
    const colProducts = products.filter((p) => p.collectionId === col.id)
    const sampleImg = colProducts[0]?.image
    const imgXml = sampleImg
      ? `\n    <image:image>\n      <image:loc>${escXml(fullUrl(sampleImg))}</image:loc>\n      <image:title>${escXml(col.name)}</image:title>\n    </image:image>`
      : ''
    urls.push(`  <url>
    <loc>${SITE}/collections/${escXml(encodeURIComponent(col.id))}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>${imgXml}
  </url>`)
  }

  for (const p of products) {
    const imgXml = p.image
      ? `\n    <image:image>\n      <image:loc>${escXml(fullUrl(p.image))}</image:loc>\n      <image:title>${escXml(`${p.name} - ${p.collectionName}`)}</image:title>\n    </image:image>`
      : ''
    urls.push(`  <url>
    <loc>${SITE}/product/${escXml(encodeURIComponent(p.code))}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>${imgXml}
  </url>`)
  }

  for (const policy of ['shipping', 'returns', 'privacy', 'terms']) {
    urls.push(`  <url>
    <loc>${SITE}/?policy=${policy}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.3</priority>
  </url>`)
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`
}

function main() {
  const { collections, products } = loadCatalog()

  // 1. Always write sitemap.xml to public/ (and dist/ if built)
  const sitemapXml = buildSitemap(collections, products)
  fs.writeFileSync(path.join(ROOT, 'public', 'sitemap.xml'), sitemapXml, 'utf8')
  const totalUrls = 1 + collections.length + products.length + 4
  console.log(`[seo] Generated public/sitemap.xml with ${totalUrls} URLs.`)

  const distIndexPath = path.join(DIST, 'index.html')
  if (!fs.existsSync(distIndexPath)) {
    console.log('[seo] dist/index.html not found — skipping static SEO page generation.')
    return
  }

  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8')
  const baseHtml = fs.readFileSync(distIndexPath, 'utf8')

  // 2. Enhance dist/index.html with live ItemList JSON-LD & crawlable <noscript> catalog links
  const homeItemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Ramya Fashions and Products — Silk Saree & 3D Return Gift Catalog',
    numberOfItems: collections.length,
    itemListElement: collections.map((col, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: col.name,
      url: `${SITE}/collections/${encodeURIComponent(col.id)}/`,
    })),
  }

  const homeNoscript = `<main style="padding:24px;font-family:sans-serif;max-width:960px;margin:0 auto;">
<h1>Ramya Fashions and Products — Kubera Soft Silk, Fancy, Pattu &amp; Semi Soft Silk Sarees</h1>
<p>Direct manufacturer silk sarees starting at ₹899 (inclusive of all taxes) with grand zari weave, rich pallu, blouse piece &amp; pan-India shipping. Plus 3D printed devotional return gifts starting at ₹80.</p>
<h2>Shop by Collection</h2>
<ul>
${collections
  .map(
    (c) =>
      `<li><a href="/collections/${escHtml(encodeURIComponent(c.id))}/">${escHtml(c.name)} — ₹${escHtml(c.offerPrice)}</a></li>`
  )
  .join('\n')}
</ul>
<h2>Featured Sarees &amp; 3D Products</h2>
<ul>
${products
  .slice(0, 40)
  .map(
    (p) =>
      `<li><a href="/product/${escHtml(encodeURIComponent(p.code))}/">${escHtml(p.name)} (${escHtml(p.code)}) — ${escHtml(p.collectionName)} — ₹${escHtml(p.offerPrice)}</a></li>`
  )
  .join('\n')}
</ul>
</main>`

  const enhancedHome = baseHtml
    .replace(
      '</head>',
      `\n    <script type="application/ld+json">${JSON.stringify(homeItemList)}</script>\n  </head>`
    )
    .replace(
      '<div id="root"></div>',
      `<div id="root"></div>\n    <noscript>${homeNoscript}</noscript>`
    )
  fs.writeFileSync(distIndexPath, enhancedHome, 'utf8')

  // 3. Generate static SEO HTML pages for every collection
  for (const col of collections) {
    const colProducts = products.filter((p) => p.collectionId === col.id)
    const canonical = `${SITE}/collections/${encodeURIComponent(col.id)}/`
    const title = `${col.name} (₹${col.offerPrice}) — Ramya Fashions & Products`
    const description =
      col.description ||
      `Shop ${colProducts.length} designs in ${col.name} starting at ₹${col.offerPrice} (incl. of all taxes) at Ramya Fashions and Products. Pan-India delivery.`
    const ogImage = fullUrl(colProducts[0]?.image || '/brand-logo.jpg')

    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: col.name,
        description,
        url: canonical,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: colProducts.length,
          itemListElement: colProducts.slice(0, 50).map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITE}/product/${encodeURIComponent(p.code)}/`,
            name: `${p.name} (${p.code})`,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: col.name, item: canonical },
        ],
      },
    ]

    const noscriptHtml = `<main style="padding:24px;font-family:sans-serif;max-width:960px;margin:0 auto;">
<h1>${escHtml(col.name)} — ₹${escHtml(col.offerPrice)}</h1>
<p>${escHtml(description)}</p>
<p><a href="/">← Back to Ramya Fashions Home</a></p>
<ul>
${colProducts
  .map(
    (p) =>
      `<li><a href="/product/${escHtml(encodeURIComponent(p.code))}/">${escHtml(p.name)} (${escHtml(p.code)}) — ₹${escHtml(p.offerPrice)}</a></li>`
  )
  .join('\n')}
</ul>
</main>`

    const html = replaceMeta(baseHtml, {
      title,
      description,
      canonical,
      ogImage,
      ogType: 'website',
      jsonLd,
      noscriptHtml,
    })
    writePage(`collections/${col.id}/index.html`, html)
  }

  // 4. Generate static SEO HTML pages for every product (sarees + 3D products)
  for (const p of products) {
    const canonical = `${SITE}/product/${encodeURIComponent(p.code)}/`
    const is3D = Boolean(p.is3DProduct)
    const title = is3D
      ? `${p.name} (₹${p.offerPrice}) — Return Gift | Ramya Fashions`
      : `${p.name} ${p.collectionName} (₹${p.offerPrice}) | Ramya Fashions`
    const description = `${p.description} Price: ₹${p.offerPrice} (MRP ₹${p.mrp}, incl. of all taxes). Pan-India shipping from Ramya Fashions and Products. Code: ${p.code}.`.slice(
      0,
      300
    )
    const ogImage = fullUrl(p.image)
    const availability =
      (p.stock ?? 10) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
    const shippingRate = is3D ? '50.00' : '100.00'

    const jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: `${p.name} — ${p.collectionName}`,
        sku: p.code,
        mpn: p.code,
        image: Array.isArray(p.images) && p.images.length > 0 ? p.images.map(fullUrl) : [ogImage],
        description: p.description,
        category: p.collectionName,
        brand: {
          '@type': 'Brand',
          name: 'Ramya Fashions and Products',
        },
        offers: {
          '@type': 'Offer',
          url: canonical,
          priceCurrency: 'INR',
          price: String(p.offerPrice),
          availability,
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: 'Ramya Fashions and Products',
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: shippingRate,
              currency: 'INR',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'IN',
            },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 4, maxValue: 7, unitCode: 'DAY' },
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 3,
            returnMethod: 'https://schema.org/ReturnByMail',
          },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: p.collectionName,
            item: `${SITE}/collections/${encodeURIComponent(p.collectionId)}/`,
          },
          { '@type': 'ListItem', position: 3, name: `${p.name} (${p.code})`, item: canonical },
        ],
      },
    ]

    const noscriptHtml = `<main style="padding:24px;font-family:sans-serif;max-width:760px;margin:0 auto;">
<p><a href="/">Home</a> / <a href="/collections/${escHtml(encodeURIComponent(p.collectionId))}/">${escHtml(p.collectionName)}</a></p>
<h1>${escHtml(p.name)} — ${escHtml(p.collectionName)}</h1>
<img src="${escHtml(ogImage)}" alt="${escHtml(`${p.name} ${p.collectionName}`)}" style="max-width:100%;height:auto;border-radius:12px;" />
<p><strong>Price:</strong> ₹${escHtml(p.offerPrice)} (MRP ₹${escHtml(p.mrp)}) — Inclusive of all taxes</p>
<p><strong>Product Code:</strong> ${escHtml(p.code)} | <strong>Availability:</strong> ${(p.stock ?? 10) > 0 ? 'In Stock' : 'Out of Stock'}</p>
<p>${escHtml(p.description)}</p>
<p>Order directly from Ramya Fashions and Products with pan-India delivery in 5–7 working days.</p>
</main>`

    const html = replaceMeta(baseHtml, {
      title,
      description,
      canonical,
      ogImage,
      ogType: 'product',
      jsonLd,
      noscriptHtml,
    })
    writePage(`product/${p.code}/index.html`, html)
  }

  console.log(
    `[seo] Generated ${collections.length} collection page(s) and ${products.length} product page(s) in dist/.`
  )
}

main()
