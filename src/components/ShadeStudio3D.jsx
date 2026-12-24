import { useState, useEffect, useRef } from 'react'
import {
  Plus,
  Heart,
  Sparkles,
  Eye,
  Rotate3d,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import Tilt3DCard from './Tilt3DCard'
import { getCollectionTheme } from './CollectionCarousel'
import { useHorizontalScroll } from '../utils/useHorizontalScroll'
import SilkBackground3D from './SilkBackground3D'
import {
  COLLECTIONS,
  SAREE_SHADES,
  STORE_CONFIG,
  formatINR,
  getSareePrice,
  getSareeMrp,
  getSareeDiscountPercent,
} from '../data/sarees'

export default function ShadeStudio3D({
  sarees = SAREE_SHADES,
  selectedSaree,
  wishlistIds = [],
  onToggleWishlist,
  onSelectSaree,
  onAddToBag,
  onBuyNow,
  onInspect,
}) {
  const [activeView, setActiveView] = useState('flat')
  const [activeCollection, setActiveCollection] = useState(
    selectedSaree.collectionId || COLLECTIONS[0].id
  )
  const [isTransitioning, setIsTransitioning] = useState(false)
  const filmstripRef = useRef(null)
  const tabsRef = useRef(null)
  const didMountRef = useRef(false)
  useHorizontalScroll(filmstripRef)
  useHorizontalScroll(tabsRef)

  useEffect(() => {
    setActiveView('flat')
    if (selectedSaree.collectionId && selectedSaree.collectionId !== activeCollection) {
      setActiveCollection(selectedSaree.collectionId)
    }
    setIsTransitioning(true)
    const timer = setTimeout(() => setIsTransitioning(false), 260)
    return () => clearTimeout(timer)
  }, [selectedSaree.id])

  const collectionIndex = Math.max(
    0,
    COLLECTIONS.findIndex((c) => c.id === activeCollection)
  )
  const activeCollectionMeta = COLLECTIONS[collectionIndex] || COLLECTIONS[0]
  const theme = getCollectionTheme(collectionIndex)

  const collectionSarees = sarees.filter(
    (s) => (s.collectionId || COLLECTIONS[0].id) === activeCollection
  )
  const currentShadeIdx = Math.max(
    0,
    collectionSarees.findIndex((s) => s.id === selectedSaree.id)
  )

  const activeOffer = getSareePrice(selectedSaree)
  const activeMrp = getSareeMrp(selectedSaree)
  const activeDiscount = getSareeDiscountPercent(selectedSaree)
  const isSelectedWishlisted = wishlistIds.includes(selectedSaree.id)

  // Keep active shade visible inside the horizontal filmstrip WITHOUT scrolling the page
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true
      return
    }
    const strip = filmstripRef.current
    if (!strip) return
    const activeBtn = strip.querySelector(`[data-shade-id="${selectedSaree.id}"]`)
    if (activeBtn) {
      const targetLeft =
        activeBtn.offsetLeft - strip.clientWidth / 2 + activeBtn.offsetWidth / 2
      strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    }
  }, [selectedSaree.id, activeCollection])

  const scrollFilmstrip = (dir) => {
    const strip = filmstripRef.current
    if (!strip) return
    strip.scrollBy({ left: dir * 280, behavior: 'smooth' })
  }

  const stepShade = (dir) => {
    if (collectionSarees.length === 0) return
    const nextIdx = (currentShadeIdx + dir + collectionSarees.length) % collectionSarees.length
    onSelectSaree(collectionSarees[nextIdx])
  }

  const views = [
    { id: 'flat', label: 'Flat-Lay', src: selectedSaree.image },
    ...(selectedSaree.modelImage
      ? [{ id: 'model', label: 'Draped Look', src: selectedSaree.modelImage }]
      : []),
    ...(selectedSaree.openPalluImage
      ? [{ id: 'pallu', label: 'Open Pallu', src: selectedSaree.openPalluImage }]
      : []),
  ]

  const currentSrc = (views.find((v) => v.id === activeView) || views[0]).src

  return (
    <section
      id="shade-studio"
      className={`linen-grain relative overflow-hidden py-24 transition-colors duration-700 md:py-32 ${theme.stageBg}`}
    >
      {/* Live waving Ivory ornate silk drape at 85% opacity */}
      <SilkBackground3D
        variant="hero"
        src="/silk-ivory.jpg?v=2"
        waveSide="right"
        mirrorX
        veilOpacity={0}
        borderOpacity={1}
      />
      {/* Ambient shading glow unique to each collection */}
      <div
        className="pointer-events-none absolute -left-24 top-16 h-[28rem] w-[28rem] rounded-full opacity-20 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: theme.glowA }}
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-12 h-[28rem] w-[28rem] rounded-full opacity-20 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: theme.glowB }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-zari/35 bg-ivory-pure/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-zari-deep shadow-sm backdrop-blur-sm">
            <Rotate3d className="h-3.5 w-3.5" />
            Interactive 3D Shade Studio
          </div>
          <h2 className="mt-4 font-display text-5xl font-bold leading-[0.95] text-espresso md:text-7xl">
            Pick your <span className="zari-text italic">shade.</span>
          </h2>
          <p className="mt-4 text-base text-espresso-muted md:text-lg">
            Swipe across collections &amp; real saree thumbnails below — each collection has its
            own signature lighting and finish.
          </p>
        </div>

        {/* Single-row scrollable collection tabs */}
        <div className="mt-8 flex justify-center">
          <div
            ref={tabsRef}
            className="flex max-w-full cursor-grab snap-x snap-proximity gap-2 overflow-x-auto rounded-full border border-espresso/12 bg-ivory-pure/90 p-1.5 shadow-sm backdrop-blur-sm [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {COLLECTIONS.map((col, idx) => {
              const count = sarees.filter((s) => s.collectionId === col.id).length
              const isColActive = activeCollection === col.id
              const colTheme = getCollectionTheme(idx)
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    setActiveCollection(col.id)
                    const firstInCol = sarees.find((s) => s.collectionId === col.id)
                    if (firstInCol) onSelectSaree(firstInCol)
                  }}
                  className={`shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                    isColActive
                      ? `${colTheme.badgeBg} shadow-md`
                      : 'text-espresso-soft hover:bg-ivory-warm hover:text-espresso'
                  }`}
                >
                  {col.shortName} ({count}) · {formatINR(col.offerPrice)}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1.06fr_1fr] lg:gap-14">
          {/* Left: 3D tilt stage */}
          <div className="flex flex-col items-center">
            <Tilt3DCard
              maxTilt={11}
              className="group w-full max-w-lg cursor-pointer overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory-pure p-3 shadow-[0_28px_65px_-20px_rgba(34,23,19,0.24)]"
              onClick={() => onInspect(selectedSaree)}
            >
              <div className="relative overflow-hidden rounded-[1.5rem] bg-ivory-sand/50">
                <img
                  key={currentSrc}
                  src={currentSrc}
                  alt={selectedSaree.name}
                  className={`aspect-[4/5] w-full object-cover object-top transition-all duration-500 ${
                    isTransitioning ? 'scale-[1.04] opacity-70' : 'scale-100 opacity-100'
                  }`}
                />

                <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                  <span className="rounded-full bg-espresso/90 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-ivory-pure backdrop-blur-sm">
                    {selectedSaree.code}
                  </span>
                  {activeDiscount > 0 && (
                    <span className="zari-shimmer rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-espresso-deep shadow">
                      {activeDiscount}% Off
                    </span>
                  )}
                </div>

                {/* Prev / Next quick flip buttons on stage */}
                {collectionSarees.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        stepShade(-1)
                      }}
                      aria-label="Previous shade"
                      className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso shadow-md backdrop-blur-sm transition hover:bg-espresso hover:text-ivory-pure"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        stepShade(1)
                      }}
                      aria-label="Next shade"
                      className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-espresso shadow-md backdrop-blur-sm transition hover:bg-espresso hover:text-ivory-pure"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <div className="absolute bottom-3 left-3 rounded-full bg-espresso/85 px-3 py-1 text-[11px] font-semibold text-ivory-pure backdrop-blur-sm">
                  {String(currentShadeIdx + 1).padStart(2, '0')} /{' '}
                  {String(collectionSarees.length).padStart(2, '0')}
                </div>

                <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-zari/40 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-espresso shadow backdrop-blur-sm">
                  <Eye className="h-3.5 w-3.5 text-zari-deep" />
                  Tap to Zoom
                </div>
              </div>
            </Tilt3DCard>

            {views.length > 1 && (
              <div className="mt-5 flex items-center gap-1.5 rounded-full border border-espresso/12 bg-ivory-pure p-1.5 shadow-sm">
                {views.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setActiveView(v.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      activeView === v.id
                        ? `${theme.badgeBg} shadow`
                        : 'text-espresso-soft hover:bg-ivory-warm hover:text-espresso'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Info + Scrollable Shade Filmstrip */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-ivory-pure/90 px-3.5 py-1 text-xs font-bold text-emerald-silk shadow-sm ring-1 ring-espresso/8">
                <Sparkles className="h-3.5 w-3.5" />
                {activeCollectionMeta.shortName}
              </div>
              <span
                className={`price-num inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  (selectedSaree.stock ?? 0) === 0
                    ? 'bg-red-100 text-red-700'
                    : (selectedSaree.stock ?? 0) <= 3
                      ? 'bg-amber-100 text-amber-800'
                      : 'border border-espresso/12 bg-ivory-pure text-espresso-soft'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    (selectedSaree.stock ?? 0) === 0
                      ? 'bg-red-500'
                      : (selectedSaree.stock ?? 0) <= 3
                        ? 'bg-amber-500'
                        : 'bg-emerald-silk'
                  }`}
                />
                {(selectedSaree.stock ?? 0) === 0
                  ? 'Out of Stock'
                  : `In Stock · ${selectedSaree.stock} left`}
              </span>
            </div>

            <h3 className="mt-3 font-display text-4xl font-bold leading-tight text-espresso md:text-5xl">
              {selectedSaree.name}
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-espresso-muted md:text-base">
              {selectedSaree.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-zari/25 bg-ivory-pure/95 px-5 py-4 shadow-md shadow-espresso/5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted">
                  Offer Price · {activeCollectionMeta.shortName}
                </p>
                <div className="flex items-baseline gap-2.5">
                  <span className="price-num text-3xl font-extrabold text-espresso md:text-4xl">
                    {formatINR(activeOffer)}
                  </span>
                  <span className="price-num text-base font-medium text-espresso-muted/55 line-through">
                    {formatINR(activeMrp)}
                  </span>
                </div>
              </div>
              <div className="ml-auto text-right">
                <span className="zari-shimmer inline-block rounded-full px-3 py-1 text-xs font-bold text-espresso-deep">
                  SAVE {formatINR(activeMrp - activeOffer)}
                </span>
                <p className="mt-1 text-[11px] font-medium text-espresso-muted">
                  {STORE_CONFIG.shippingNote} · All India
                </p>
              </div>
            </div>

            {/* Single-row scrollable shade photo filmstrip */}
            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-espresso-soft">
                  Shades ({collectionSarees.length})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollFilmstrip(-1)}
                    aria-label="Scroll shades left"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-espresso/15 bg-ivory-pure text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollFilmstrip(1)}
                    aria-label="Scroll shades right"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-espresso/15 bg-ivory-pure text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                ref={filmstripRef}
                style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
                className="flex cursor-grab gap-2.5 overflow-x-auto pb-2 md:snap-x md:snap-proximity md:overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {collectionSarees.map((saree) => {
                  const isActive = saree.id === selectedSaree.id
                  const shortCode = saree.code.includes('-')
                    ? `#${saree.code.split('-').pop()}`
                    : saree.code
                  return (
                    <button
                      key={saree.id}
                      type="button"
                      data-shade-id={saree.id}
                      onClick={() => onSelectSaree(saree)}
                      title={`${saree.code} — ${saree.name}`}
                      className={`group relative w-[4.85rem] shrink-0 snap-center overflow-hidden rounded-2xl border p-1 transition-all sm:w-[5.35rem] ${
                        isActive
                          ? 'scale-[1.03] border-espresso bg-ivory-pure shadow-lg ring-2 ring-zari-bright'
                          : 'border-espresso/12 bg-ivory-pure/75 opacity-85 hover:-translate-y-0.5 hover:border-zari/70 hover:opacity-100'
                      }`}
                    >
                      <div className="relative overflow-hidden rounded-xl bg-ivory-warm">
                        <img
                          src={saree.image}
                          alt={saree.name}
                          loading="lazy"
                          className="aspect-[4/5] w-full object-cover object-top"
                        />
                        <span
                          className="absolute bottom-1 left-1 h-3.5 w-3.5 rounded-full border border-white shadow"
                          style={{
                            background: `linear-gradient(135deg, ${saree.bodyColor} 55%, ${saree.borderColor} 55%)`,
                          }}
                        />
                      </div>
                      <span
                        className={`mt-1 block truncate text-center text-[10px] font-bold tracking-wider ${
                          isActive ? 'text-espresso' : 'text-espresso-soft'
                        }`}
                      >
                        {shortCode}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onBuyNow(selectedSaree)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-7 py-4 text-sm font-bold shadow-xl transition hover:scale-[1.02] ${theme.ctaBg}`}
              >
                <ShoppingBag className="h-4 w-4 text-zari-bright" />
                Buy Now — Online Checkout
              </button>
              <button
                type="button"
                onClick={() => onAddToBag(selectedSaree)}
                className="flex items-center justify-center gap-2 rounded-full border-2 border-espresso bg-ivory-pure/60 px-6 py-4 text-sm font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure"
              >
                <Plus className="h-4 w-4" />
                Add to Bag
              </button>
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(selectedSaree)}
                  aria-label={isSelectedWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  title={isSelectedWishlisted ? 'Saved in Wishlist' : 'Save for later'}
                  className={`flex h-14 w-14 shrink-0 items-center justify-center self-center rounded-full border-2 transition sm:self-auto ${
                    isSelectedWishlisted
                      ? 'border-rose-500 bg-rose-50 text-rose-600 shadow-md'
                      : 'border-espresso/20 bg-ivory-pure/80 text-espresso hover:border-rose-500 hover:text-rose-600'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isSelectedWishlisted ? 'fill-rose-600' : ''}`} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
