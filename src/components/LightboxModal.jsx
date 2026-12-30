import { useState, useEffect } from 'react'
import {
  X,
  ShoppingBag,
  Plus,
  Heart,
  ChevronLeft,
  ChevronRight,
  Share2,
  MessageCircle,
  Check,
} from 'lucide-react'
import {
  STORE_CONFIG,
  formatINR,
  getSareePrice,
  getSareeMrp,
  getCollectionById,
  buildWhatsAppUrl,
} from '../data/sarees'

import ModalReviewsStrip from './ModalReviewsStrip'

export default function LightboxModal({
  saree,
  isWishlisted = false,
  onToggleWishlist,
  onClose,
  onAddToBag,
  onBuyNow,
  reviews = [],
  onWriteReview,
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
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    setViewIndex(0)
    setCopiedLink(false)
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

  const shareUrl = `${window.location.origin}/?saree=${encodeURIComponent(saree.code)}`
  const shareToFamilyUrl = `https://wa.me/?text=${encodeURIComponent(
    `Look at this saree from ${STORE_CONFIG.brandName}!\n*${saree.name}* (${saree.code})\nCollection: ${collection.name}\nPrice: *${formatINR(offerPrice)}* (MRP ${formatINR(mrpPrice)})\n${shareUrl}`
  )}`
  const askStoreUrl = buildWhatsAppUrl(
    `Hi ${STORE_CONFIG.brandName}! I have a question about *${saree.name}* (${saree.code}) from *${collection.name}* (${formatINR(offerPrice)}).\n${shareUrl}`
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

  const specs = [
    { label: 'Length', value: '5.5m Saree + 0.8m Blouse' },
    { label: 'Finish', value: 'Gold Zari Woven · Rich Pallu' },
    { label: 'Wash Care', value: 'Gentle Dry Clean Recommended' },
    { label: 'Dispatch', value: '24–48 hrs · 5–7 Working Days' },
    {
      label: 'Shipping',
      value: `₹${STORE_CONFIG.shippingFeeUpTo2} (1–2) · ₹${STORE_CONFIG.shippingFeeAbove2} (3+ sarees)`,
    },
  ]

  const ActionBar = () => (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="price-num text-2xl font-extrabold text-espresso md:text-3xl">
            {formatINR(offerPrice)}
          </span>
          <span className="price-num text-xs font-medium text-espresso-muted/60 line-through sm:text-sm">
            {formatINR(mrpPrice)}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-espresso-muted sm:text-[11px]">
            {STORE_CONFIG.shippingNote}
          </span>
        </div>
        {savings > 0 && (
          <span className="zari-shimmer rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-deep">
            Save {formatINR(savings)}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-2 sm:mt-3">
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

      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[1.75rem] border border-zari/30 bg-ivory text-espresso shadow-2xl sm:rounded-[2rem] md:grid md:h-[86vh] md:max-h-[720px] md:grid-cols-[1.08fr_1fr] md:grid-rows-[minmax(0,1fr)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-ivory-pure shadow-lg ring-2 ring-white/80 transition hover:bg-emerald-silk md:right-3.5 md:top-3.5"
          aria-label="Close preview"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Scrollable wrapper on mobile; right column scrolls independently on desktop with pinned footer */}
        <div className="flex-1 overflow-y-auto md:contents">
          {/* Image column */}
          <div className="relative flex flex-col items-center justify-center gap-3 bg-ivory-warm p-3.5 pt-4 md:overflow-hidden md:p-5">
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
          <div className="flex flex-col md:h-full md:min-h-0 md:overflow-hidden">
            <div className="p-4 sm:p-5 md:flex-1 md:overflow-y-auto md:p-7 md:pb-5">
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

              <p className="mt-3 text-sm leading-relaxed text-espresso-muted">
                {saree.description}
              </p>

              {/* Saree Specs Table */}
              <div className="mt-4 overflow-hidden rounded-2xl border border-espresso/10 bg-ivory-pure">
                <div className="border-b border-espresso/10 bg-ivory-warm/70 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-zari-deep">
                  Saree Details &amp; Care
                </div>
                <dl className="divide-y divide-espresso/8 text-xs">
                  {specs.map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-3 px-3.5 py-2">
                      <dt className="shrink-0 font-semibold text-espresso-muted">{row.label}</dt>
                      <dd className="text-right font-semibold text-espresso">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Share & Ask on WhatsApp */}
              <div className="mt-3.5 flex flex-wrap gap-2">
                <a
                  href={shareToFamilyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-silk/30 bg-emerald-soft/70 px-3 py-2 text-[11px] font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share on WhatsApp
                </a>
                <a
                  href={askStoreUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-espresso/15 bg-ivory-pure px-3 py-2 text-[11px] font-bold text-espresso transition hover:border-zari hover:bg-ivory-warm"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-silk" />
                  Ask Store
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-espresso/15 bg-ivory-pure px-3 py-2 text-[11px] font-bold text-espresso-soft transition hover:border-zari hover:text-espresso"
                  title="Copy saree link"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-silk" />
                      Copied
                    </>
                  ) : (
                    'Copy Link'
                  )}
                </button>
              </div>
              {/* Customer Reviews for Sarees */}
              <ModalReviewsStrip
                reviews={reviews}
                is3DProduct={false}
                onWriteReview={
                  onWriteReview
                    ? () => {
                        onClose()
                        onWriteReview()
                      }
                    : undefined
                }
              />
            </div>

            {/* Sticky desktop-only action bar — always visible with Price, Heart, Bag & Buy Now */}
            <div className="hidden shrink-0 border-t border-espresso/12 bg-ivory-pure px-6 py-4 shadow-[0_-8px_24px_-12px_rgba(34,23,19,0.16)] md:block">
              <ActionBar />
            </div>
          </div>
        </div>

        {/* Sticky mobile-only bottom order bar — always visible with Price, Heart, Bag & Buy Now */}
        <div className="shrink-0 border-t border-espresso/12 bg-ivory-pure px-4 pb-4 pt-3 shadow-[0_-8px_24px_-12px_rgba(34,23,19,0.22)] md:hidden">
          <ActionBar />
        </div>
      </div>
    </div>
  )
}
