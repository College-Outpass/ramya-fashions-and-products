import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  Box,
  Play,
  Ruler,
  ShoppingBag,
  MessageCircle,
  X,
  Check,
  Sparkles,
  Eye,
  Scale,
  Layers,
} from 'lucide-react'
import auto3d from '../data/autoProducts3d.generated.json'
import { formatINR, buildWhatsAppUrl } from '../data/sarees'

const PRODUCTS_3D = Array.isArray(auto3d?.products) ? auto3d.products : []

function hasRealDimension(val) {
  if (!val) return false
  return !String(val).toLowerCase().includes('update via')
}

function getDiscountPct(mrp, offer) {
  if (!mrp || mrp <= offer) return 0
  return Math.round(((mrp - offer) / mrp) * 100)
}

function formatCompactDims(dims = {}) {
  const parts = []
  if (hasRealDimension(dims.height)) parts.push(`H: ${dims.height}`)
  if (hasRealDimension(dims.width)) parts.push(`W: ${dims.width}`)
  if (hasRealDimension(dims.depth)) parts.push(`D: ${dims.depth}`)
  if (hasRealDimension(dims.weight)) parts.push(`Wt: ${dims.weight}`)
  return parts.length > 0 ? parts.join(' · ') : 'Custom dimensions on request'
}

export default function Products3DSection({ onAddToBag, onBuyNow }) {
  const [activeProduct, setActiveProduct] = useState(null)
  const [mediaIndex, setMediaIndex] = useState(0)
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
            const dimsText = formatCompactDims(product.dimensions)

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

                  {/* Compact Dimensions Indicator */}
                  <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-espresso/8 bg-ivory-warm/80 px-2.5 py-1.5 text-[10px] font-semibold text-espresso-soft">
                    <Ruler className="h-3 w-3 shrink-0 text-zari-deep" />
                    <span className="truncate">{dimsText}</span>
                  </div>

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
                      onClick={() => onAddToBag?.(product)}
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

      {/* Product Detail + Gallery + Video Lightbox Modal */}
      {activeProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeProduct.name}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/88 p-3 sm:p-6"
            onClick={closeProduct}
          >
            <div
              className="relative grid max-h-[92dvh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-[2rem] border border-zari/35 bg-ivory-pure shadow-2xl md:grid-cols-[1.08fr_1fr]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={closeProduct}
                aria-label="Close product preview"
                className="absolute right-3.5 top-3.5 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-ivory-pure/95 text-espresso shadow-lg transition hover:bg-zari-soft"
              >
                <X className="h-5 w-5" />
              </button>

              {/* Left: Photo / Video Gallery */}
              <div className="flex flex-col gap-3 bg-ivory-warm p-4 sm:p-5">
                <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-espresso-deep/95">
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
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>

                {/* Thumbnail Strip */}
                {activeMediaList.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {activeMediaList.map((m, idx) => (
                      <button
                        key={m.src}
                        type="button"
                        onClick={() => setMediaIndex(idx)}
                        className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                          idx === mediaIndex
                            ? 'border-emerald-silk ring-2 ring-zari/40'
                            : 'border-transparent opacity-75 hover:opacity-100'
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

              {/* Right: Details, Dimensions & Order Actions */}
              <div className="flex flex-col justify-between p-5 sm:p-7">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-zari-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zari-deep">
                      {activeProduct.badge}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-espresso-muted">
                      {activeProduct.code}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-2xl font-bold leading-tight text-espresso sm:text-3xl">
                    {activeProduct.name}
                  </h3>

                  {/* Price */}
                  <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                    <span className="price-num text-3xl font-extrabold text-emerald-silk">
                      {formatINR(activeProduct.offerPrice)}
                    </span>
                    {activeProduct.mrp > activeProduct.offerPrice && (
                      <span className="price-num text-sm text-espresso-muted line-through">
                        {formatINR(activeProduct.mrp)}
                      </span>
                    )}
                    <span className="text-[11px] font-medium text-espresso-muted">
                      Incl. of all taxes · + shipping
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-espresso-soft">
                    {activeProduct.description}
                  </p>

                  {/* Specifications & Measurements */}
                  <div className="mt-5 rounded-2xl border border-zari/30 bg-ivory-warm/70 p-3.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-zari-deep">
                      <Ruler className="h-3.5 w-3.5" /> Dimensions &amp; Specs
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-ivory-pure px-2.5 py-1.5">
                        <span className="block text-[10px] text-espresso-muted">Height</span>
                        <strong className="text-espresso">
                          {activeProduct.dimensions?.height || '—'}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-ivory-pure px-2.5 py-1.5">
                        <span className="block text-[10px] text-espresso-muted">Width</span>
                        <strong className="text-espresso">
                          {activeProduct.dimensions?.width || '—'}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-ivory-pure px-2.5 py-1.5">
                        <span className="block text-[10px] text-espresso-muted">Depth / Dia</span>
                        <strong className="text-espresso">
                          {activeProduct.dimensions?.depth || '—'}
                        </strong>
                      </div>
                      <div className="rounded-xl bg-ivory-pure px-2.5 py-1.5">
                        <span className="flex items-center gap-1 text-[10px] text-espresso-muted">
                          <Scale className="h-2.5 w-2.5" /> Weight
                        </span>
                        <strong className="text-espresso">
                          {activeProduct.dimensions?.weight || '—'}
                        </strong>
                      </div>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-espresso-soft">
                      <Layers className="h-3 w-3 text-emerald-silk" />
                      <span>{activeProduct.material}</span>
                    </p>
                  </div>

                  {/* Highlights */}
                  <ul className="mt-4 space-y-1.5">
                    {(activeProduct.highlights || []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-espresso-soft">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-silk" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Actions */}
                <div className="mt-6 flex flex-col gap-2.5">
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onAddToBag?.(activeProduct)
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-emerald-silk bg-transparent px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-emerald-silk transition hover:bg-emerald-soft"
                    >
                      <ShoppingBag className="h-4 w-4" /> Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBuyNow?.(activeProduct)
                        closeProduct()
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-silk px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ivory-pure shadow-lg shadow-emerald-silk/25 transition hover:bg-emerald-deep"
                    >
                      Buy Now
                    </button>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      `Hi Ramya Fashions & Products! I would like to order *${activeProduct.name}* (${activeProduct.code}) priced at ${formatINR(activeProduct.offerPrice)}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-silk/25 bg-emerald-soft px-4 py-2.5 text-xs font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
                  >
                    <MessageCircle className="h-4 w-4" /> Order on WhatsApp (Bulk / Single)
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
