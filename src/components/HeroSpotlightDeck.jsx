import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'

/**
 * True physical 3D stacked card deck:
 * The ENTIRE white-bordered saree card physically glides out left/right, tilts, and fades away,
 * while the next complete saree card rises forward from the stack into front focus.
 */
export default function HeroSpotlightDeck({ sarees, onSelectSaree }) {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1) // 1 = exit left, -1 = exit right

  useEffect(() => {
    if (sarees.length <= 1) return
    const timer = setInterval(() => {
      setDirection(1)
      setIndex((prev) => (prev + 1) % sarees.length)
    }, 2700)
    return () => clearInterval(timer)
  }, [sarees.length])

  const goTo = (nextIndex, dir) => {
    setDirection(dir ?? (nextIndex > index ? 1 : -1))
    setIndex(nextIndex)
  }

  const total = sarees.length
  const prevIdx = (index - 1 + total) % total
  const nextIdx = (index + 1) % total

  // Compute circular slot position relative to active card
  const getCardStyle = (i) => {
    const offset = (i - index + total) % total

    if (offset === 0) {
      // Active front card
      return {
        transform: 'translate3d(0px, 0px, 0px) rotate(0deg) scale(1)',
        opacity: 1,
        zIndex: 30,
        pointerEvents: 'auto',
      }
    }
    if (offset === 1) {
      // Next card waiting right behind
      return {
        transform: 'translate3d(26px, 14px, 0px) rotate(5deg) scale(0.93)',
        opacity: 0.9,
        zIndex: 20,
        pointerEvents: 'auto',
      }
    }
    if (offset === 2) {
      // Third card peek in stack
      return {
        transform: 'translate3d(48px, 26px, 0px) rotate(9deg) scale(0.86)',
        opacity: 0.55,
        zIndex: 10,
        pointerEvents: 'none',
      }
    }
    if (offset === total - 1) {
      // Subtle, graceful glide & soft fade away
      const exitX = direction === 1 ? -46 : 46
      const exitRot = direction === 1 ? -3.5 : 3.5
      return {
        transform: `translate3d(${exitX}px, -4px, 0px) rotate(${exitRot}deg) scale(0.96)`,
        opacity: 0,
        zIndex: 40,
        pointerEvents: 'none',
      }
    }
    // Hidden back of deck
    return {
      transform: 'translate3d(54px, 30px, 0px) rotate(11deg) scale(0.82)',
      opacity: 0,
      zIndex: 0,
      pointerEvents: 'none',
    }
  }

  return (
    <div className="relative flex w-full max-w-[23rem] flex-col items-center sm:max-w-[24.5rem]">
      {/* Physical Stacked Card Stage */}
      <div className="relative aspect-[4/5] w-full">
        {sarees.map((saree, i) => {
          const offset = (i - index + total) % total
          const isActive = offset === 0
          const isNext = offset === 1

          return (
            <button
              key={saree.id}
              type="button"
              onClick={() => {
                if (isActive) onSelectSaree(saree)
                else if (isNext) goTo(nextIdx, 1)
              }}
              style={getCardStyle(i)}
              className="group absolute inset-0 w-full cursor-pointer overflow-hidden rounded-[2.2rem] border border-zari/50 bg-ivory-pure p-2.5 text-left shadow-[0_32px_70px_-18px_rgba(34,23,19,0.34)] transition-all duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform sm:p-3"
              aria-label={isActive ? `View and order ${saree.name}` : `Show ${saree.name}`}
            >
              <div className="relative h-full w-full overflow-hidden rounded-[1.7rem] bg-ivory-warm">
                <img
                  src={saree.image}
                  alt={saree.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />

                {/* Top color dot + open icon */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-espresso/90 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-ivory-pure backdrop-blur-sm">
                    <span
                      className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70"
                      style={{ backgroundColor: saree.bodyColor }}
                    />
                    {saree.name.split(' & ')[0]}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-espresso shadow backdrop-blur-sm transition group-hover:bg-emerald-silk group-hover:text-ivory-pure">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                {/* Bottom saree name + prompt */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso-deep via-espresso-deep/75 to-transparent px-5 pb-4 pt-16 text-ivory-pure">
                  <p className="font-display text-2xl font-bold leading-tight">{saree.name}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-zari-soft">
                    Tap to view &amp; order this saree
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Clean Slide Controls & Dots */}
      <div className="relative z-40 mt-7 flex items-center gap-3 rounded-full border border-espresso/12 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-sm">
        <button
          type="button"
          onClick={() => goTo(prevIdx, -1)}
          className="flex h-7 w-7 items-center justify-center rounded-full text-espresso-soft transition hover:bg-espresso hover:text-ivory-pure"
          aria-label="Previous saree"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {sarees.length <= 8 ? (
          <div className="flex items-center gap-1.5">
            {sarees.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show ${s.name}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === index ? 'w-6 bg-emerald-silk' : 'w-2 bg-espresso/25 hover:bg-zari'
                }`}
              />
            ))}
          </div>
        ) : (
          <span className="min-w-[3.5rem] text-center text-xs font-bold tracking-wider text-espresso">
            {index + 1} <span className="text-espresso-muted/60">/ {sarees.length}</span>
          </span>
        )}

        <button
          type="button"
          onClick={() => goTo(nextIdx, 1)}
          className="flex h-7 w-7 items-center justify-center rounded-full text-espresso-soft transition hover:bg-espresso hover:text-ivory-pure"
          aria-label="Next saree"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
