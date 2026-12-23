import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import Tilt3DCard from './Tilt3DCard'

/**
 * Interactive auto-sliding 3D flash-card showcase of the top 5 most striking saree colors.
 * Clicking the active card opens that exact saree directly for ordering.
 */
export default function HeroSpotlightDeck({ sarees, onSelectSaree }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || sarees.length <= 1) return
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % sarees.length)
    }, 3400)
    return () => clearInterval(timer)
  }, [paused, sarees.length])

  const active = sarees[index]
  const next = sarees[(index + 1) % sarees.length]
  const prevIdx = (index - 1 + sarees.length) % sarees.length
  const nextIdx = (index + 1) % sarees.length

  return (
    <div
      className="relative flex w-full max-w-[24rem] flex-col items-center lg:max-w-[25rem]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Back peek card for rich 3D deck depth */}
      <button
        type="button"
        onClick={() => setIndex(nextIdx)}
        aria-label={`Preview ${next.name}`}
        className="pointer-events-auto absolute -right-4 top-6 z-0 hidden h-[86%] w-[86%] rotate-[7deg] overflow-hidden rounded-[2rem] border border-zari/40 bg-ivory-pure p-2 opacity-75 shadow-xl transition-all duration-700 hover:rotate-[5deg] hover:opacity-95 sm:block"
      >
        <img
          src={next.image}
          alt={next.name}
          className="h-full w-full rounded-[1.5rem] object-cover"
        />
      </button>

      {/* Active Spotlight Card */}
      <Tilt3DCard
        maxTilt={11}
        onClick={() => onSelectSaree(active)}
        className="group relative z-10 w-full cursor-pointer rounded-[2.2rem] border border-zari/50 bg-ivory-pure p-2.5 shadow-[0_32px_70px_-18px_rgba(34,23,19,0.3)] sm:p-3"
      >
        <div className="relative overflow-hidden rounded-[1.7rem] bg-ivory-warm">
          <div className="relative aspect-[4/5] w-full">
            {sarees.map((s, i) => (
              <img
                key={s.id}
                src={s.image}
                alt={s.name}
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${
                  i === index
                    ? 'scale-100 opacity-100'
                    : 'pointer-events-none scale-105 opacity-0'
                }`}
              />
            ))}
          </div>

          {/* Subtle top code + color dot pill */}
          <div className="absolute inset-x-3 top-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-espresso/88 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-ivory-pure backdrop-blur-sm">
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70"
                style={{ backgroundColor: active.bodyColor }}
              />
              {active.name.split(' & ')[0]}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ivory-pure/92 text-espresso shadow backdrop-blur-sm transition group-hover:bg-emerald-silk group-hover:text-ivory-pure">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>

          {/* Clean bottom name & tap-to-order prompt */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso-deep via-espresso-deep/75 to-transparent px-5 pb-4 pt-16 text-ivory-pure">
            <p className="font-display text-2xl font-bold leading-tight">{active.name}</p>
            <p className="mt-0.5 text-[11px] font-medium text-zari-soft">
              Tap to view &amp; order this saree
            </p>
          </div>
        </div>
      </Tilt3DCard>

      {/* Clean Slide Controls & Dots */}
      <div className="relative z-20 mt-4 flex items-center gap-3 rounded-full border border-espresso/12 bg-ivory-pure/90 px-3 py-1.5 shadow-md backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setIndex(prevIdx)}
          className="flex h-7 w-7 items-center justify-center rounded-full text-espresso-soft transition hover:bg-espresso hover:text-ivory-pure"
          aria-label="Previous saree"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5">
          {sarees.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${s.name}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? 'w-6 bg-emerald-silk' : 'w-2 bg-espresso/25 hover:bg-zari'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIndex(nextIdx)}
          className="flex h-7 w-7 items-center justify-center rounded-full text-espresso-soft transition hover:bg-espresso hover:text-ivory-pure"
          aria-label="Next saree"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
