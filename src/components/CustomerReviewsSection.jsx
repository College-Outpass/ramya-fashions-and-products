import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Star, PenLine, X, BadgeCheck, ChevronLeft, ChevronRight } from 'lucide-react'
import { useHorizontalScroll } from '../utils/useHorizontalScroll'

/**
 * Customer Reviews section rendered directly below the Categories slider
 * to build immediate trust for new shoppers.
 */
export default function CustomerReviewsSection({ reviews = [], loading = false, onWriteReview }) {
  const [zoomPhoto, setZoomPhoto] = useState(null)
  const [brokenIds, setBrokenIds] = useState({})
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const railRef = useHorizontalScroll(undefined, `${loading}-${reviews.length}`)
  const pushedHistoryRef = useRef(false)

  const syncScrollButtons = () => {
    const el = railRef.current
    if (!el) {
      setCanPrev(false)
      setCanNext(false)
      return
    }
    setCanPrev(el.scrollLeft > 4)
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4)
  }

  useEffect(() => {
    syncScrollButtons()
    const el = railRef.current
    if (!el) return undefined
    el.addEventListener('scroll', syncScrollButtons, { passive: true })
    window.addEventListener('resize', syncScrollButtons)
    return () => {
      el.removeEventListener('scroll', syncScrollButtons)
      window.removeEventListener('resize', syncScrollButtons)
    }
  }, [loading, reviews.length])

  const scrollRail = (direction) => {
    const el = railRef.current
    if (!el) return
    const step = Math.max(280, Math.round(el.clientWidth * 0.75))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const openZoomPhoto = (photo) => {
    setZoomPhoto(photo)
    try {
      window.history.pushState({ ...(window.history.state || {}), rfReviewPhoto: true }, '')
      pushedHistoryRef.current = true
    } catch {
      pushedHistoryRef.current = false
    }
  }

  const closeZoomPhoto = () => {
    if (pushedHistoryRef.current) {
      pushedHistoryRef.current = false
      window.history.back()
    } else {
      setZoomPhoto(null)
    }
  }

  useEffect(() => {
    if (!zoomPhoto) return undefined

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handlePopState = () => {
      pushedHistoryRef.current = false
      setZoomPhoto(null)
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeZoomPhoto()
    }

    window.addEventListener('popstate', handlePopState)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [zoomPhoto])

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
      : null

  return (
    <section
      id="reviews"
      aria-label="Customer reviews"
      className="relative border-b border-zari/20 bg-ivory py-10 md:py-14"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="h-4 w-4 text-emerald-silk" />
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-zari-deep">
                Real Customer Love
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
              <h2 className="font-display text-3xl font-bold leading-tight text-espresso md:text-4xl">
                Customer <span className="zari-text italic">Reviews</span>
              </h2>
              {avgRating && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-zari/35 bg-ivory-pure px-3 py-1 text-xs font-bold text-espresso shadow-sm">
                  <Star className="h-3.5 w-3.5 fill-zari-bright text-zari" />
                  <span className="price-num">{avgRating}</span>
                  <span className="font-medium text-espresso-muted">
                    ({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!loading && reviews.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollRail(-1)}
                  disabled={!canPrev}
                  aria-label="Scroll reviews left"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-zari/40 bg-ivory-pure text-espresso shadow-sm transition hover:border-emerald-silk hover:bg-emerald-soft disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail(1)}
                  disabled={!canNext}
                  aria-label="Scroll reviews right"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-zari/40 bg-ivory-pure text-espresso shadow-sm transition hover:border-emerald-silk hover:bg-emerald-soft disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onWriteReview}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-ivory-pure shadow-md shadow-emerald-silk/20 transition hover:scale-[1.03] hover:bg-emerald-deep"
            >
              <PenLine className="h-3.5 w-3.5 text-zari-bright" />
              Write a Review
            </button>
          </div>
        </div>

        {/* Review Cards */}
        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[1.5rem] border border-espresso/8 bg-ivory-warm/70"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-[1.6rem] border border-dashed border-zari/45 bg-ivory-pure/85 px-6 py-6 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-display text-xl font-bold text-espresso">
                Bought a saree from Ramya Fashions?
              </p>
              <p className="mt-0.5 text-xs text-espresso-muted">
                Be the first to share your drape photo &amp; honest review with fellow shoppers.
              </p>
            </div>
            <button
              type="button"
              onClick={onWriteReview}
              className="shrink-0 rounded-full border-2 border-emerald-silk bg-transparent px-5 py-2 text-xs font-bold uppercase tracking-wider text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
            >
              Add First Review
            </button>
          </div>
        ) : (
          <div
            ref={railRef}
            className="mt-6 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="flex w-[84vw] max-w-[21.5rem] shrink-0 snap-start flex-col justify-between rounded-[1.6rem] border border-zari/25 bg-ivory-pure p-4 shadow-md shadow-espresso/6 transition hover:border-zari/60 sm:w-[21.5rem]"
              >
                <div>
                  {/* Photo (if uploaded) */}
                  {rev.photo_data && !brokenIds[rev.id] && (
                    <button
                      type="button"
                      onClick={() => openZoomPhoto({ src: rev.photo_data, name: rev.customer_name })}
                      className="mb-3 block w-full overflow-hidden rounded-2xl bg-ivory-warm"
                      aria-label={`View photo from ${rev.customer_name}`}
                    >
                      <img
                        src={rev.photo_data}
                        alt={`Saree review by ${rev.customer_name}`}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setBrokenIds((prev) => ({ ...prev, [rev.id]: true }))
                        }
                        className="h-52 w-full object-cover object-center transition duration-500 hover:scale-105"
                      />
                    </button>
                  )}

                  {/* Stars + Collection Tag */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= (Number(rev.rating) || 5)
                              ? 'fill-zari-bright text-zari'
                              : 'text-espresso/15'
                          }`}
                        />
                      ))}
                    </div>
                    {rev.collection_name && (
                      <span className="max-w-[11rem] truncate rounded-full bg-emerald-soft px-2.5 py-0.5 text-[10px] font-bold text-emerald-silk">
                        {rev.collection_name}
                      </span>
                    )}
                  </div>

                  {/* Quote */}
                  <p className="mt-2.5 text-sm leading-relaxed text-espresso-soft">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                {/* Reviewer Info */}
                <div className="mt-3.5 flex items-center justify-between border-t border-espresso/8 pt-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-espresso font-display text-xs font-bold text-zari-soft">
                      {(rev.customer_name || 'R')[0].toUpperCase()}
                    </span>
                    <div className="leading-tight">
                      <p className="font-bold text-espresso">{rev.customer_name}</p>
                      {rev.city && <p className="text-[10px] text-espresso-muted">{rev.city}</p>}
                    </div>
                  </div>
                  <span className="text-[10px] font-medium text-espresso-muted">
                    {rev.created_at
                      ? new Date(rev.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })
                      : ''}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Full-size Photo Lightbox (rendered in a portal without heavy backdrop-blur to avoid mobile Chrome GPU crashes) */}
      {zoomPhoto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Photo review by ${zoomPhoto.name}`}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-4"
            onClick={closeZoomPhoto}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                closeZoomPhoto()
              }}
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ivory-pure text-espresso shadow-lg"
              aria-label="Close photo"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomPhoto.src}
              alt={`Review by ${zoomPhoto.name}`}
              decoding="async"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          </div>,
          document.body
        )}
    </section>
  )
}
