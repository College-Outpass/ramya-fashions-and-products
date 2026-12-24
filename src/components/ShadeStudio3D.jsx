import { useState, useEffect } from 'react'
import { Plus, Sparkles, Eye, Rotate3d, ShoppingBag } from 'lucide-react'
import Tilt3DCard from './Tilt3DCard'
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

  useEffect(() => {
    setActiveView('flat')
    if (selectedSaree.collectionId && selectedSaree.collectionId !== activeCollection) {
      setActiveCollection(selectedSaree.collectionId)
    }
    setIsTransitioning(true)
    const timer = setTimeout(() => setIsTransitioning(false), 260)
    return () => clearTimeout(timer)
  }, [selectedSaree.id])

  const collectionSarees = sarees.filter(
    (s) => (s.collectionId || COLLECTIONS[0].id) === activeCollection
  )
  const activeOffer = getSareePrice(selectedSaree)
  const activeMrp = getSareeMrp(selectedSaree)
  const activeDiscount = getSareeDiscountPercent(selectedSaree)
  const activeCollectionMeta =
    COLLECTIONS.find((c) => c.id === activeCollection) || COLLECTIONS[0]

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

  const waMessage = `Hi ${STORE_CONFIG.brandName}! I would like to order *${selectedSaree.name}* (${selectedSaree.code}) from *${activeCollectionMeta.name}* at *${formatINR(activeOffer)}* ${STORE_CONFIG.shippingNote}.`

  return (
    <section
      id="shade-studio"
      className="linen-grain relative overflow-hidden bg-ivory-warm py-24 md:py-32"
    >
      {/* Subtle color glow matching selected saree */}
      <div
        className="pointer-events-none absolute -left-24 top-16 h-96 w-96 rounded-full opacity-15 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: selectedSaree.bodyColor }}
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-12 h-96 w-96 rounded-full opacity-15 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: selectedSaree.borderColor }}
      />

      <div className="relative mx-auto max-w-6xl px-5 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-zari/35 bg-ivory-pure px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-zari-deep shadow-sm">
            <Rotate3d className="h-3.5 w-3.5" />
            Interactive 3D Shade Studio
          </div>
          <h2 className="mt-4 font-display text-5xl font-bold leading-[0.95] text-espresso md:text-7xl">
            Pick your <span className="zari-text italic">shade.</span>
          </h2>
          <p className="mt-4 text-base text-espresso-muted md:text-lg">
            Move your cursor across the silk stage to catch the zari shimmer. Explore all{' '}
            <strong className="text-espresso">{sarees.length} Kubera Silk</strong> shades across
            both live collections.
          </p>

          <div className="mt-6 inline-flex flex-wrap justify-center gap-1.5 rounded-full border border-espresso/12 bg-ivory-pure p-1.5 shadow-sm">
            {COLLECTIONS.map((col) => {
              const count = sarees.filter((s) => s.collectionId === col.id).length
              const isColActive = activeCollection === col.id
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    setActiveCollection(col.id)
                    const firstInCol = sarees.find((s) => s.collectionId === col.id)
                    if (firstInCol) onSelectSaree(firstInCol)
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    isColActive
                      ? 'bg-emerald-silk text-ivory-pure shadow'
                      : 'text-espresso-soft hover:bg-ivory-warm hover:text-espresso'
                  }`}
                >
                  {col.shortName} ({count}) · {formatINR(col.offerPrice)}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.08fr_1fr] lg:gap-14">
          <div className="flex flex-col items-center">
            <Tilt3DCard
              maxTilt={11}
              className="group w-full max-w-lg cursor-pointer overflow-hidden rounded-[2rem] border border-zari/30 bg-ivory-pure p-3 shadow-[0_28px_65px_-20px_rgba(34,23,19,0.22)]"
              onClick={() => onInspect(selectedSaree)}
            >
              <div className="relative overflow-hidden rounded-[1.5rem] bg-ivory-sand/50">
                <img
                  key={currentSrc}
                  src={currentSrc}
                  alt={selectedSaree.name}
                  className={`aspect-[4/5] w-full object-cover transition-all duration-500 ${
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

                <div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-zari/40 bg-ivory-pure/92 px-3 py-1.5 text-[11px] font-semibold text-espresso shadow backdrop-blur-sm">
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
                        ? 'bg-emerald-silk text-ivory-pure shadow'
                        : 'text-espresso-soft hover:bg-ivory-warm hover:text-espresso'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-soft px-3.5 py-1 text-xs font-bold text-emerald-silk">
                <Sparkles className="h-3.5 w-3.5" />
                Direct Manufacturer Price
              </div>
              <span
                className={`price-num inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  (selectedSaree.stock ?? 0) === 0
                    ? 'bg-red-100 text-red-700'
                    : (selectedSaree.stock ?? 0) <= 3
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-ivory-pure text-espresso-soft border border-espresso/12'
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

            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-zari/25 bg-ivory-pure px-5 py-4 shadow-md shadow-espresso/5">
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

            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-espresso-soft">
                  Select Shade ({collectionSarees.length} Available)
                </span>
                <span className="text-xs font-medium text-espresso-muted">
                  Body + Contrast Border
                </span>
              </div>

              <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
                {collectionSarees.map((saree) => {
                  const isActive = saree.id === selectedSaree.id
                  return (
                    <button
                      key={saree.id}
                      onClick={() => onSelectSaree(saree)}
                      title={`${saree.code} — ${saree.name}`}
                      className={`group relative flex flex-col items-center rounded-xl border p-1.5 transition-all sm:rounded-2xl sm:p-2 ${
                        isActive
                          ? 'scale-105 border-emerald-silk bg-ivory-pure shadow-lg shadow-emerald-silk/15 ring-2 ring-zari-bright'
                          : 'border-espresso/10 bg-ivory-pure/75 hover:-translate-y-0.5 hover:border-zari/60 hover:bg-ivory-pure'
                      }`}
                    >
                      <span
                        className="h-7 w-7 overflow-hidden rounded-full border border-ivory-pure shadow-inner sm:h-9 sm:w-9"
                        style={{
                          background: `linear-gradient(135deg, ${saree.bodyColor} 58%, ${saree.borderColor} 58%)`,
                        }}
                      />
                      <span
                        className={`mt-1 text-[9px] font-bold tracking-wider sm:mt-1.5 sm:text-[10px] ${
                          isActive ? 'text-emerald-silk' : 'text-espresso-soft'
                        }`}
                      >
                        {saree.code.includes('-') ? `#${saree.code.split('-').pop()}` : saree.code}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onBuyNow(selectedSaree)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-silk px-7 py-4 text-sm font-bold text-ivory-pure shadow-xl shadow-emerald-silk/20 transition hover:scale-[1.02] hover:bg-emerald-deep"
              >
                <ShoppingBag className="h-4 w-4 text-zari-bright" />
                Buy Now — Online Checkout
              </button>
              <button
                type="button"
                onClick={() => onAddToBag(selectedSaree)}
                className="flex items-center justify-center gap-2 rounded-full border-2 border-espresso bg-transparent px-6 py-4 text-sm font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure"
              >
                <Plus className="h-4 w-4" />
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
