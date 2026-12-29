import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Box,
  Play,
  ShoppingBag,
  MessageCircle,
  X,
  Sparkles,
  Eye,
  Share2,
  Link2,
  Check,
  Plus,
} from 'lucide-react'
import auto3d from '../data/autoProducts3d.generated.json'
import { STORE_CONFIG, formatINR, buildWhatsAppUrl } from '../data/sarees'

const PRODUCTS_3D = Array.isArray(auto3d?.products) ? auto3d.products : []

function getDiscountPct(mrp, offer) {
  if (!mrp || mrp <= offer) return 0
  return Math.round(((mrp - offer) / mrp) * 100)
}

export default function Products3DSection({ onAddToBag, onAddToBagAndOpen, onBuyNow }) {
  const [activeProduct, setActiveProduct] = useState(null)
  const [mediaIndex, setMediaIndex] = useState(0)
  const [copiedLink, setCopiedLink] = useState(false)
  const pushedHistoryRef = useRef(false)

  const openProduct = (product) => {
    setActiveProduct(product)
    setMediaIndex(0)
    try {
      window.history.pushState({ ...(window.history.state || {}), rf3dModal: product.id }, '')
      pushedHistoryRef.current = true
    } catch {
      pushedHistoryRef.current = false
    }
  }

  const dismissModalSilently = () => {
    pushedHistoryRef.current = false
    setActiveProduct(null)
  }

  const closeProduct = () => {
    if (pushedHistoryRef.current) {
      pushedHistoryRef.current = false
      window.history.back()
    } else {
      setActiveProduct(null)
    }
  }

  useEffect(() => {
    if (!activeProduct) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onPop = () => {
      pushedHistoryRef.current = false
      setActiveProduct(null)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') closeProduct()
    }

    window.addEventListener('popstate', onPop)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('keydown', onKey)
    }
  }, [activeProduct])

  if (PRODUCTS_3D.length === 0) return null

  const buildMediaList = (product) => {
    const items = []
    if (Array.isArray(product.images)) {
      product.images.forEach((src) => items.push({ type: 'image', src }))
    }
    if (Array.isArray(product.videos)) {
      product.videos.forEach((src) => items.push({ type: 'video', src }))
    }
    return items
  }

  const activeMediaList = activeProduct ? buildMediaList(activeProduct) : []
  const currentMedia = activeMediaList[mediaIndex] || activeMediaList[0] || null

  return (
    <section
      id="products-3d"
      aria-label="3D Printed Products"
      className="relative scroll-mt-24 overflow-hidden border-y border-zari/25 bg-ivory-warm/70 py-20 md:py-28"
    >
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-zari/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-silk/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-4 md:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-zari/40 bg-ivory-pure px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep shadow-sm">
              <Box className="h-3.5 w-3.5 text-emerald-silk" />
              Second Category · 3D Printed Collection
            </div>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-espresso md:text-5xl">
              3D Crafted <span className="zari-text italic">Treasures</span>
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-espresso-soft md:text-base">
              Hand-finished devotional idols, kumkum bharanas, keychains, and glowing festive decor —
              precision 3D printed for home altars, poojas, and memorable return gifts.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-silk/20 bg-emerald-soft px-4 py-2 text-xs font-bold text-emerald-silk">
            <Sparkles className="h-3.5 w-3.5 text-zari-deep" />
            {PRODUCTS_3D.length} Live Categories · Bulk Orders Welcome
          </div>
        </div>

        {/* 4-Category Responsive Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS_3D.map((product) => {
            const discount = getDiscountPct(product.mrp, product.offerPrice)
            const hasVideo = Array.isArray(product.videos) && product.videos.length > 0

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-[1.8rem] border border-zari/30 bg-ivory-pure shadow-lg shadow-espresso/6 transition duration-300 hover:-translate-y-1 hover:border-zari/70 hover:shadow-xl"
              >
                {/* Media Frame */}
                <button
                  type="button"
                  onClick={() => openProduct(product)}
                  className="relative aspect-[4/4.3] w-full overflow-hidden bg-ivory-warm text-left"
                  aria-label={`View ${product.name}`}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso-deep/45 via-transparent to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {discount > 0 && (
                      <span className="rounded-full bg-emerald-silk px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ivory-pure shadow">
                        {discount}% Off
                      </span>
                    )}
                    {hasVideo && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-espresso/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zari-bright shadow">
                        <Play className="h-2.5 w-2.5 fill-current" /> Video
                      </span>
                    )}
                  </div>

                  {/* Bottom Code + Photo Count */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-bold text-ivory-pure">
                    <span className="rounded-full bg-black/45 px-2.5 py-0.5 backdrop-blur-sm">
                      {product.code}
                    </span>
                    <span className="rounded-full bg-black/45 px-2.5 py-0.5 backdrop-blur-sm">
                      {product.images.length} photos{hasVideo ? ` + ${product.videos.length} video` : ''}
                    </span>
                  </div>
                </button>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-zari-deep">
                    {product.tag}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold leading-snug text-espresso">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-espresso-muted">
                    {product.shortDescription}
                  </p>

                  {/* Price Row */}
                  <div className="mt-3.5 flex items-baseline gap-2">
                    <span className="price-num text-xl font-extrabold text-emerald-silk">
                      {formatINR(product.offerPrice)}
                    </span>
                    {product.mrp > product.offerPrice && (
                      <span className="price-num text-xs font-medium text-espresso-muted line-through">
                        {formatINR(product.mrp)}
                      </span>
                    )}
                    <span className="ml-auto text-[10px] font-bold text-emerald-silk">
                      {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openProduct(product)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-espresso/15 bg-ivory-warm px-3 py-2 text-[11px] font-bold text-espresso transition hover:border-zari hover:bg-zari-soft"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onAddToBagAndOpen) {
                          onAddToBagAndOpen(product)
                        } else {
                          onAddToBag?.(product)
                        }
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-silk px-3 py-2 text-[11px] font-bold text-ivory-pure shadow-md shadow-emerald-silk/20 transition hover:bg-emerald-deep"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-zari-bright" /> Add
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {/* Product Detail + Gallery + Video Modal — matching Saree Lightbox luxury style */}
      {activeProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const savings = Math.max(0, (activeProduct.mrp || 0) - (activeProduct.offerPrice || 0))
            const outOfStock = (activeProduct.stock ?? 0) <= 0
            const isReal = (v) => v && !String(v).toLowerCase().includes('update via')
            const dimParts = [
              isReal(activeProduct.dimensions?.height) ? `H ${activeProduct.dimensions.height}` : '',
              isReal(activeProduct.dimensions?.width) ? `W ${activeProduct.dimensions.width}` : '',
              isReal(activeProduct.dimensions?.depth) ? `D ${activeProduct.dimensions.depth}` : '',
            ].filter(Boolean)

            const formatWeight = (v) => {
              const s = String(v || '').trim()
              if (!s) return ''
              const numMatch = s.match(/^([\d.]+)\s*(?:g|gm|gms|grams?)?$/i)
              return numMatch ? `${numMatch[1]} gms` : s
            }

            const specs = [
              dimParts.length > 0 ? { label: 'Dimensions', value: dimParts.join(' × ') } : null,
              isReal(activeProduct.dimensions?.weight)
                ? { label: 'Weight', value: formatWeight(activeProduct.dimensions.weight) }
                : null,
              activeProduct.material ? { label: 'Material', value: activeProduct.material } : null,
              { label: 'Dispatch', value: '24–48 hrs · 5–7 Working Days' },
              { label: 'Shipping', value: '₹50 (1–3) · ₹100 (4–8) · ₹150 (9–20) · Free (21+ pcs)' },
            ].filter(Boolean)

            const shareUrl = `${window.location.origin}/#products-3d`
            const shareFamilyUrl = `https://wa.me/?text=${encodeURIComponent(
              `Look at this 3D product from ${STORE_CONFIG.brandName}!\n*${activeProduct.name}* (${activeProduct.code})\nPrice: *${formatINR(activeProduct.offerPrice)}* (MRP ${formatINR(activeProduct.mrp)})\n${shareUrl}`
            )}`
            const askStoreUrl = buildWhatsAppUrl(
              `Hi ${STORE_CONFIG.brandName}! I have a question about *${activeProduct.name}* (${activeProduct.code}) priced at ${formatINR(activeProduct.offerPrice)}.`
            )

            const handleCopyLink = async () => {
              try {
                await navigator.clipboard.writeText(shareUrl)
                setCopiedLink(true)
                setTimeout(() => setCopiedLink(false), 1800)
              } catch {
                // ignore
              }
            }

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={activeProduct.name}
                className="fixed inset-0 z-[120] flex items-center justify-center bg-espresso-deep/75 p-3 backdrop-blur-sm sm:p-5"
                onClick={closeProduct}
              >
                <div
                  className="relative grid max-h-[90dvh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[2rem] border border-zari/30 bg-ivory-pure text-espresso shadow-2xl md:grid-cols-[1.02fr_1fr]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Dark circular close button matching Saree modal */}
                  <button
                    type="button"
                    onClick={closeProduct}
                    aria-label="Close product preview"
                    className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-ivory-pure shadow-lg transition hover:bg-emerald-silk"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  {/* Left: Soft Ivory Gallery Stage */}
                  <div className="flex flex-col items-center justify-center gap-4 bg-ivory-warm/85 p-5 sm:p-8">
                    <div className="relative flex aspect-[4/4.2] w-full max-w-[360px] items-center justify-center overflow-hidden rounded-[1.5rem] bg-ivory-pure shadow-xl shadow-espresso/12">
                      {currentMedia?.type === 'video' ? (
                        <video
                          key={currentMedia.src}
                          src={currentMedia.src}
                          controls
                          autoPlay
                          playsInline
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <img
                          src={currentMedia?.src || activeProduct.image}
                          alt={activeProduct.name}
                          decoding="async"
                          className="h-full w-full object-cover object-center"
                        />
                      )}
                    </div>

                    {/* Thumbnails */}
                    {activeMediaList.length > 1 && (
                      <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
                        {activeMediaList.map((m, idx) => (
                          <button
                            key={m.src}
                            type="button"
                            onClick={() => setMediaIndex(idx)}
                            className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                              idx === mediaIndex
                                ? 'border-emerald-silk shadow-md ring-2 ring-zari/35'
                                : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                            aria-label={m.type === 'video' ? 'Play product video' : `View photo ${idx + 1}`}
                          >
                            {m.type === 'video' ? (
                              <div className="flex h-full w-full flex-col items-center justify-center bg-espresso text-zari-bright">
                                <Play className="h-4 w-4 fill-current" />
                                <span className="mt-0.5 text-[8px] font-bold uppercase">Video</span>
                              </div>
                            ) : (
                              <img src={m.src} alt="" className="h-full w-full object-cover" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Clean Editorial Details + Pinned Action Bar */}
                  <div className="flex max-h-[90dvh] flex-col overflow-y-auto bg-ivory-pure p-6 sm:p-8">
                    <div className="flex-1">
                      {/* Top Badge Pills */}
                      <div className="flex flex-wrap items-center gap-2 pr-10">
                        <span className="rounded-full bg-espresso px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-ivory-pure">
                          {activeProduct.code}
                        </span>
                        {savings > 0 && (
                          <span className="zari-shimmer rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-espresso-deep">
                            Save {formatINR(savings)}
                          </span>
                        )}
                        <span className="rounded-full border border-espresso/15 bg-ivory px-3 py-1 text-[10px] font-semibold text-espresso-soft">
                          {outOfStock ? 'Out of stock' : `${activeProduct.stock} in stock`}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-3xl font-bold leading-tight text-espresso sm:text-[2.1rem]">
                        {activeProduct.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep">
                        {activeProduct.tag}
                      </p>

                      <p className="mt-3.5 text-sm leading-relaxed text-espresso-soft">
                        {activeProduct.description}
                      </p>

                      {/* Clean Row-by-Row Details & Specs Table (Matching Saree Lightbox) */}
                      <div className="mt-5 overflow-hidden rounded-2xl border border-espresso/10 bg-ivory/75">
                        <div className="border-b border-espresso/8 bg-ivory-warm/70 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-zari-deep">
                          Product Details &amp; Shipping
                        </div>
                        <dl className="divide-y divide-espresso/8 text-xs">
                          {specs.map((row) => (
                            <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-2.5">
                              <dt className="text-espresso-muted">{row.label}</dt>
                              <dd className="text-right font-semibold text-espresso">{row.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>

                      {/* Share / Ask / Copy Pill Row */}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a
                          href={shareFamilyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-silk/25 bg-emerald-soft px-3.5 py-2 text-[11px] font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
                        >
                          <Share2 className="h-3.5 w-3.5" /> Share on WhatsApp
                        </a>
                        <a
                          href={askStoreUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-ivory-pure px-3.5 py-2 text-[11px] font-bold text-espresso transition hover:border-espresso"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> Ask Store
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-ivory-pure px-3.5 py-2 text-[11px] font-bold text-espresso transition hover:border-espresso"
                        >
                          {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-silk" /> : <Link2 className="h-3.5 w-3.5" />}
                          {copiedLink ? 'Copied' : 'Copy Link'}
                        </button>
                      </div>
                    </div>

                    {/* Pinned Bottom Price + Order Actions */}
                    <div className="mt-5 border-t border-espresso/10 pt-4">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="price-num text-3xl font-extrabold text-espresso">
                          {formatINR(activeProduct.offerPrice)}
                        </span>
                        {activeProduct.mrp > activeProduct.offerPrice && (
                          <span className="price-num text-sm font-medium text-espresso-muted/60 line-through">
                            {formatINR(activeProduct.mrp)}
                          </span>
                        )}
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-espresso-muted">
                          Incl. of all taxes · + shipping
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            const prod = activeProduct
                            dismissModalSilently()
                            if (onAddToBagAndOpen) {
                              onAddToBagAndOpen(prod)
                            } else {
                              onAddToBag?.(prod)
                            }
                          }}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-espresso bg-white px-4 text-xs font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                        >
                          <Plus className="h-4 w-4" />
                          <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => {
                            const prod = activeProduct
                            dismissModalSilently()
                            onBuyNow?.(prod)
                          }}
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-silk px-4 text-xs font-bold text-ivory-pure shadow-lg shadow-emerald-silk/25 transition hover:bg-emerald-deep disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                        >
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })(),
          document.body
        )}
    </section>
  )
}
