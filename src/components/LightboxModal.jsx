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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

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
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [saree, views.length, onClose])

  if (!saree) return null

  const activeView = views[viewIndex] || views[0]
  const offerPrice = getSareePrice(saree)
  const mrpPrice = getSareeMrp(saree)
  const savings = Math.max(0, mrpPrice - offerPrice)
  const collection = getCollectionById(saree.collectionId)
  const outOfStock = (saree.stock ?? 0) === 0

  const ActionBar = ({ compact = false }) => (
    <div className={compact ? '' : 'mt-5 border-t border-espresso/10 pt-4'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span
            className={`price-num font-extrabold text-espresso ${compact ? 'text-2xl' : 'text-3xl'}`}
          >
            {formatINR(offerPrice)}
          </span>
          <span className="price-num text-xs font-medium text-espresso-muted/60 line-through sm:text-sm">
            {formatINR(mrpPrice)}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-espresso-muted sm:text-[11px]">
            {STORE_CONFIG.shippingNote}
          </span>
        </div>
        {compact && savings > 0 && (
          <span className="zari-shimmer rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-deep">
            Save {formatINR(savings)}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-2 sm:mt-3.5">
        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(saree)}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition ${
              isWishlisted
                ? 'border-rose-500 bg-rose-600 text-white shadow'
                : 'border-espresso/20 bg-white text-rose-600 hover:border-rose-500 hover:bg-rose-50'
            }`}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            title={isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-white text-white' : ''}`} />
          </button>
        )}
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => {
            onAddToBag(saree)
            onClose()
          }}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-espresso bg-white px-3 text-xs font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="whitespace-nowrap">{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
        </button>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => {
            onBuyNow?.(saree)
            onClose()
          }}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-silk px-3 text-xs font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
        >
          <ShoppingBag className="h-4 w-4 text-zari-bright" />
          <span className="whitespace-nowrap">{outOfStock ? 'Sold Out' : 'Buy Now'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-2 sm:items-center sm:p-5">
      <div
        className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[1.75rem] border border-zari/30 bg-ivory text-espresso shadow-2xl sm:rounded-[2rem] md:grid md:max-h-[88vh] md:grid-cols-[1.08fr_1fr]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-ivory-pure shadow-lg ring-2 ring-white/80 transition hover:bg-emerald-silk md:right-3.5 md:top-3.5"
          aria-label="Close preview"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Scrollable wrapper on mobile; collapses via md:contents on desktop */}
        <div className="flex-1 overflow-y-auto md:contents">
          {/* Image column */}
          <div className="relative flex flex-col items-center justify-center gap-3 bg-ivory-warm p-3.5 pt-4 md:p-5">
            <div className="relative flex w-full items-center justify-center">
              <img
                src={activeView.src}
                alt={`${saree.name} — ${activeView.label}`}
                className="max-h-[42dvh] w-auto rounded-2xl object-contain shadow-lg md:max-h-[68vh]"
              />

              {views.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setViewIndex((i) => (i - 1 + views.length) % views.length)}
                    className="absolute left-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso shadow-md transition hover:bg-emerald-silk hover:text-ivory-pure"
                    aria-label="Previous view"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewIndex((i) => (i + 1) % views.length)}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso shadow-md transition hover:bg-emerald-silk hover:text-ivory-pure"
                    aria-label="Next view"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {views.length > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1 rounded-full bg-espresso/90 p-1">
                {views.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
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
          <div className="flex flex-col justify-between p-4 sm:p-5 md:overflow-y-auto md:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2 md:pr-8">
                <span className="rounded-full bg-espresso px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ivory-pure sm:px-3 sm:text-[11px]">
                  {saree.code}
                </span>
                {savings > 0 && (
                  <span className="zari-shimmer rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-deep sm:px-3 sm:text-[11px]">
                    Save {formatINR(savings)}
                  </span>
                )}
                <span
                  className={`price-num rounded-full border border-espresso/12 bg-ivory-pure px-2.5 py-0.5 text-[10px] font-bold sm:text-[11px] ${
                    outOfStock ? 'text-red-600' : 'text-emerald-silk'
                  }`}
                >
                  {outOfStock ? 'Out of Stock' : `${saree.stock} in stock`}
                </span>
              </div>

              <h3 className="mt-2.5 font-display text-2xl font-bold leading-tight md:mt-3 md:text-3xl">
                {saree.name}
              </h3>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zari-deep">
                {collection.name}
              </p>

              <div className="mt-3.5 flex items-center gap-3 rounded-2xl border border-espresso/10 bg-ivory-pure p-2.5 md:mt-4">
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

              <p className="mt-3 text-sm leading-relaxed text-espresso-muted">
                {saree.description}
              </p>

              <ul className="mt-3.5 space-y-1.5 text-xs font-medium text-espresso-soft md:mt-4">
                {collection.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Desktop-only action bar (mobile uses sticky bottom bar below) */}
            <div className="hidden md:block">
              <ActionBar />
            </div>
          </div>
        </div>

        {/* Sticky mobile-only bottom order bar — always visible with Price, Heart, Bag & Buy Now */}
        <div className="shrink-0 border-t border-espresso/12 bg-ivory-pure px-4 pb-4 pt-3 shadow-[0_-8px_24px_-12px_rgba(34,23,19,0.22)] md:hidden">
          <ActionBar compact />
        </div>
      </div>
    </div>
  )
}
