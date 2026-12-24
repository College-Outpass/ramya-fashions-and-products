import { useState, useEffect } from 'react'
import { X, ShoppingBag, Plus, Heart, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  STORE_CONFIG,
  formatINR,
  getSareePrice,
  getSareeMrp,
  getCollectionById,
} from '../data/sarees'

export default function LightboxModal({
  saree,
  isWishlisted = false,
  onToggleWishlist,
  onClose,
  onAddToBag,
  onBuyNow,
}) {
  const views = saree
    ? [
        { label: 'Flat-Lay', src: saree.image },
        ...(saree.modelImage ? [{ label: 'Draped', src: saree.modelImage }] : []),
        ...(saree.openPalluImage ? [{ label: 'Open Pallu', src: saree.openPalluImage }] : []),
        ...(saree.altPalluImage ? [{ label: 'Detail', src: saree.altPalluImage }] : []),
      ]
    : []

  const [viewIndex, setViewIndex] = useState(0)

  useEffect(() => {
    setViewIndex(0)
  }, [saree])

  useEffect(() => {
    if (!saree) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && views.length > 1) {
        setViewIndex((i) => (i + 1) % views.length)
      }
      if (e.key === 'ArrowLeft' && views.length > 1) {
        setViewIndex((i) => (i - 1 + views.length) % views.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [saree, views.length, onClose])

  if (!saree) return null

  const activeView = views[viewIndex] || views[0]
  const offerPrice = getSareePrice(saree)
  const mrpPrice = getSareeMrp(saree)
  const savings = Math.max(0, mrpPrice - offerPrice)
  const collection = getCollectionById(saree.collectionId)
  const waMessage = `Hi ${STORE_CONFIG.brandName}! I'm interested in *${saree.name}* (${saree.code}) from the *${collection.name}* priced at *${formatINR(offerPrice)}* ${STORE_CONFIG.shippingNote} (MRP ${formatINR(mrpPrice)}). Is it available?`

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5">
      <div
        className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative z-10 grid max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-[2rem] border border-zari/30 bg-ivory text-espresso shadow-2xl md:grid-cols-[1.08fr_1fr]">
        <button
          onClick={onClose}
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-ivory-pure shadow-lg transition hover:bg-emerald-silk"
          aria-label="Close preview"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image column */}
        <div className="relative flex flex-col items-center justify-center gap-3 bg-ivory-warm p-4 md:p-5">
          <div className="relative flex w-full items-center justify-center">
            <img
              src={activeView.src}
              alt={`${saree.name} — ${activeView.label}`}
              className="max-h-[48vh] w-auto rounded-2xl object-contain shadow-lg md:max-h-[68vh]"
            />

            {views.length > 1 && (
              <>
                <button
                  onClick={() => setViewIndex((i) => (i - 1 + views.length) % views.length)}
                  className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-pure/95 text-espresso shadow-md transition hover:bg-emerald-silk hover:text-ivory-pure"
                  aria-label="Previous view"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewIndex((i) => (i + 1) % views.length)}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ivory-pure/95 text-espresso shadow-md transition hover:bg-emerald-silk hover:text-ivory-pure"
                  aria-label="Next view"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Clean non-overlapping pill switcher below image */}
          {views.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-full bg-espresso/90 p-1">
              {views.map((v, idx) => (
                <button
                  key={v.label}
                  onClick={() => setViewIndex(idx)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    idx === viewIndex
                      ? 'bg-zari-bright text-espresso-deep'
                      : 'text-ivory-sand hover:text-white'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details column */}
        <div className="flex flex-col justify-between overflow-y-auto p-5 md:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span className="rounded-full bg-espresso px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-ivory-pure">
                {saree.code}
              </span>
              {savings > 0 && (
                <span className="zari-shimmer rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-espresso-deep">
                  Save {formatINR(savings)}
                </span>
              )}
              <span className="price-num rounded-full border border-espresso/12 bg-ivory-pure px-2.5 py-0.5 text-[11px] font-bold text-emerald-silk">
                {(saree.stock ?? 0) === 0 ? 'Out of Stock' : `${saree.stock} in stock`}
              </span>
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold leading-tight md:text-3xl">
              {saree.name}
            </h3>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zari-deep">
              {collection.name}
            </p>

            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-espresso/10 bg-ivory-pure p-2.5">
              <div className="flex -space-x-2">
                <span
                  className="h-6 w-6 rounded-full border-2 border-ivory-pure shadow"
                  style={{ backgroundColor: saree.bodyColor }}
                />
                <span
                  className="h-6 w-6 rounded-full border-2 border-ivory-pure shadow"
                  style={{ backgroundColor: saree.borderColor }}
                />
              </div>
              <span className="text-xs font-medium text-espresso-soft">
                Body &amp; Contrast Zari Border ({saree.borderFamily})
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-espresso-muted">{saree.description}</p>

            <ul className="mt-4 space-y-1.5 text-xs font-medium text-espresso-soft">
              {collection.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-zari" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 border-t border-espresso/10 pt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="price-num text-3xl font-extrabold text-espresso">
                {formatINR(offerPrice)}
              </span>
              <span className="price-num text-sm font-medium text-espresso-muted/55 line-through">
                {formatINR(mrpPrice)}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted">
                {STORE_CONFIG.shippingNote}
              </span>
            </div>

            <div className="mt-3.5 flex flex-col gap-2 sm:flex-row">
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(saree)}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-full border-2 transition sm:self-auto ${
                    isWishlisted
                      ? 'border-rose-500 bg-rose-50 text-rose-600'
                      : 'border-espresso/20 bg-ivory text-espresso hover:border-rose-500 hover:text-rose-600'
                  }`}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  title={isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                >
                  <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
                </button>
              )}
              <button
                onClick={() => {
                  onAddToBag(saree)
                  onClose()
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-espresso bg-transparent px-4 py-2.5 text-sm font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure"
              >
                <Plus className="h-4 w-4" />
                Add to Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  onBuyNow?.(saree)
                  onClose()
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-silk px-4 py-2.5 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep"
              >
                <ShoppingBag className="h-4 w-4 text-zari-bright" />
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
