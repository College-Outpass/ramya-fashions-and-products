import { useRef, useState, useEffect, useCallback } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { STORE_CONFIG, formatINR } from '../data/sarees'
import { useHorizontalScroll } from '../utils/useHorizontalScroll'

// Distinct heritage silk shading themes so every collection feels unique
export const COLLECTION_THEMES = [
  {
    id: 'lotus',
    cardBg: 'bg-gradient-to-br from-[#FCF3F4] via-[#FFFDFA] to-[#F1F7F4]',
    border: 'border-[#C94D63]/25 hover:border-[#164633]/60',
    stageBg: 'bg-gradient-to-br from-[#F9EAEB] via-[#FBF7F1] to-[#EBF3EE]',
    glowA: '#C94D63',
    glowB: '#164633',
    badgeBg: 'bg-[#164633] text-[#FFFDFA]',
    eyebrow: 'text-[#9F364A]',
    ctaBg: 'bg-[#164633] hover:bg-[#0E3325] text-[#FFFDFA]',
  },
  {
    id: 'peacock',
    cardBg: 'bg-gradient-to-br from-[#F1F6FA] via-[#FFFDFA] to-[#FAF3E6]',
    border: 'border-[#1B6E8A]/25 hover:border-[#1B4E75]/65',
    stageBg: 'bg-gradient-to-br from-[#E7F0F7] via-[#FBF7F1] to-[#F5ECDA]',
    glowA: '#1B6E8A',
    glowB: '#B0852C',
    badgeBg: 'bg-[#174A6B] text-[#FFFDFA]',
    eyebrow: 'text-[#175B78]',
    ctaBg: 'bg-[#174A6B] hover:bg-[#103650] text-[#FFFDFA]',
  },
  {
    id: 'temple',
    cardBg: 'bg-gradient-to-br from-[#FAF0EE] via-[#FFFDFA] to-[#F8F1E2]',
    border: 'border-[#7A243C]/25 hover:border-[#7A243C]/65',
    stageBg: 'bg-gradient-to-br from-[#F4E5E2] via-[#FBF7F1] to-[#F3E8D1]',
    glowA: '#7A243C',
    glowB: '#B57B24',
    badgeBg: 'bg-[#6E1F35] text-[#FFFDFA]',
    eyebrow: 'text-[#7A243C]',
    ctaBg: 'bg-[#6E1F35] hover:bg-[#521526] text-[#FFFDFA]',
  },
  {
    id: 'sage',
    cardBg: 'bg-gradient-to-br from-[#F2F5EE] via-[#FFFDFA] to-[#F7F1E5]',
    border: 'border-[#4A5D3B]/25 hover:border-[#3D5230]/65',
    stageBg: 'bg-gradient-to-br from-[#E9EEE2] via-[#FBF7F1] to-[#F3E9D6]',
    glowA: '#556B44',
    glowB: '#A68339',
    badgeBg: 'bg-[#3F5232] text-[#FFFDFA]',
    eyebrow: 'text-[#475C38]',
    ctaBg: 'bg-[#3F5232] hover:bg-[#2E3C24] text-[#FFFDFA]',
  },
  {
    id: 'plum',
    cardBg: 'bg-gradient-to-br from-[#F6F1F8] via-[#FFFDFA] to-[#FAF2E6]',
    border: 'border-[#633273]/25 hover:border-[#532761]/65',
    stageBg: 'bg-gradient-to-br from-[#EFE6F3] via-[#FBF7F1] to-[#F5EBDA]',
    glowA: '#683878',
    glowB: '#C19236',
    badgeBg: 'bg-[#562B66] text-[#FFFDFA]',
    eyebrow: 'text-[#613173]',
    ctaBg: 'bg-[#562B66] hover:bg-[#3F1F4B] text-[#FFFDFA]',
  },
]

export function getCollectionTheme(index) {
  return COLLECTION_THEMES[Math.abs(index) % COLLECTION_THEMES.length]
}

export default function CollectionCarousel({ collections, sarees, onOpenCollection }) {
  const railRef = useRef(null)
  useHorizontalScroll(railRef)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)
  const [scrollPct, setScrollPct] = useState(0)

  const syncScrollState = useCallback(() => {
    const el = railRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    setCanPrev(el.scrollLeft > 8)
    setCanNext(maxScroll > 8 && el.scrollLeft < maxScroll - 8)
    setScrollPct(maxScroll > 0 ? Math.min(100, Math.max(0, (el.scrollLeft / maxScroll) * 100)) : 100)
  }, [])

  useEffect(() => {
    syncScrollState()
    window.addEventListener('resize', syncScrollState, { passive: true })
    return () => window.removeEventListener('resize', syncScrollState)
  }, [syncScrollState, collections.length])

  const scrollByCard = (dir) => {
    const el = railRef.current
    if (!el) return
    const step = Math.max(290, Math.min(el.clientWidth * 0.78, 390))
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  return (
    <div className="relative mt-10">
      {/* Top row: Swipe hint + Arrow controls */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-espresso-muted">
            {collections.length} Collections · Scroll wheel, drag or swipe →
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={!canPrev}
            aria-label="Scroll categories left"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-ivory-pure text-espresso shadow-sm transition hover:border-emerald-silk hover:bg-emerald-silk hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={!canNext}
            aria-label="Scroll categories right"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-ivory-pure text-espresso shadow-sm transition hover:border-emerald-silk hover:bg-emerald-silk hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Single-row horizontal scrolling rail */}
      <div
        ref={railRef}
        onScroll={syncScrollState}
        className="flex cursor-grab snap-x snap-proximity gap-5 overflow-x-auto overscroll-contain px-1 pb-5 pt-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6"
      >
        {collections.map((col, idx) => {
          const colItems = sarees.filter((s) => s.collectionId === col.id)
          const coverImage = colItems[0]?.image || col.coverImage
          const colDiscount = Math.round(((col.mrp - col.offerPrice) / col.mrp) * 100)
          const previewSwatches = colItems.slice(0, 6)
          const theme = getCollectionTheme(idx)
          const isNewest = idx === collections.length - 1

          return (
            <button
              key={col.id}
              type="button"
              onClick={() => onOpenCollection(col.id)}
              className={`group flex w-[82vw] shrink-0 snap-start flex-col overflow-hidden rounded-[2rem] border p-3 text-left shadow-xl shadow-espresso/8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-espresso/16 sm:w-[21.5rem] sm:p-3.5 lg:w-[22.75rem] ${theme.cardBg} ${theme.border}`}
            >
              <div className="relative overflow-hidden rounded-[1.5rem] bg-ivory-warm">
                <img
                  src={coverImage}
                  alt={col.name}
                  loading="lazy"
                  className="aspect-[4/4.2] w-full object-cover object-top transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider shadow ${theme.badgeBg}`}
                  >
                    {isNewest ? 'New · Live Now' : `0${idx + 1} · Live`}
                  </span>
                  {colDiscount > 0 && (
                    <span className="zari-shimmer rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-espresso-deep shadow">
                      {colDiscount}% Off
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 left-3 rounded-full bg-espresso/90 px-3.5 py-1 text-[11px] font-bold text-ivory-pure backdrop-blur-sm">
                  {colItems.length} Shades Available
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between px-2 pb-2 pt-4">
                <div>
                  <span
                    className={`text-[10.5px] font-bold uppercase tracking-[0.2em] ${theme.eyebrow}`}
                  >
                    {col.tag}
                  </span>
                  <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-espresso sm:text-[1.75rem]">
                    {col.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-espresso-muted sm:text-[13px]">
                    {col.description}
                  </p>

                  <div className="mt-3.5 flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      {previewSwatches.map((s) => (
                        <img
                          key={s.id}
                          src={s.image}
                          alt=""
                          className="h-6 w-6 rounded-full border-2 border-ivory-pure object-cover shadow-sm"
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-espresso-muted">
                      +{Math.max(0, colItems.length - previewSwatches.length)} more
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-espresso/10 pt-3.5">
                  <div className="flex flex-col leading-tight">
                    <div className="flex items-baseline gap-1.5">
                      <span className="price-num text-2xl font-extrabold text-espresso">
                        {formatINR(col.offerPrice)}
                      </span>
                      <span className="price-num text-xs font-medium text-espresso-muted/55 line-through">
                        {formatINR(col.mrp)}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-espresso-muted">
                      {STORE_CONFIG.shippingNote}
                    </span>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-wider shadow-md transition ${theme.ctaBg}`}
                  >
                    View Sarees
                    <ArrowRight className="h-3.5 w-3.5 text-zari-bright transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Subtle scroll progress track */}
      <div className="mx-auto mt-1 flex max-w-xs items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-espresso/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-silk to-zari transition-all duration-200"
            style={{ width: `${Math.max(22, scrollPct)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
