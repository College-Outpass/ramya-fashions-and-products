import { useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { CATEGORIES } from '../data/sarees'
import { useHorizontalScroll } from '../utils/useHorizontalScroll'

/**
 * Horizontal swipeable Categories / New Collections slider strip
 * positioned right under the Hero — Myntra / Fabindia style, ready for future collections.
 */
export default function CategorySlider({ onComingSoon, onSelectCategory }) {
  const sliderRef = useRef(null)
  useHorizontalScroll(sliderRef)
  return (
    <section
      aria-label="Shop by category"
      className="relative border-b border-zari/25 bg-ivory-pure py-6 md:py-8"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-zari-deep" />
            <h2 className="text-[11px] font-bold uppercase tracking-[0.22em] text-espresso">
              Collections &amp; Categories
            </h2>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-muted">
            Swipe to explore →
          </span>
        </div>

        <div
          ref={sliderRef}
          style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
          className="flex cursor-grab gap-3 overflow-x-auto pb-2 md:snap-x md:snap-proximity md:overscroll-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4"
        >
          {CATEGORIES.map((cat) => {
            const isLive = cat.status === 'live'
            const inner = (
              <div
                className={`group flex w-[9.5rem] shrink-0 snap-start items-center gap-3 rounded-2xl border p-2.5 transition-all sm:w-[13.5rem] ${
                  isLive
                    ? 'border-emerald-silk/45 bg-ivory-warm shadow-md shadow-emerald-silk/10 hover:-translate-y-0.5 hover:border-emerald-silk'
                    : 'border-espresso/10 bg-ivory opacity-90 hover:border-zari/50 hover:opacity-100'
                }`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-2 ring-ivory-pure sm:h-14 sm:w-14">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className={`h-full w-full object-cover transition duration-500 ${
                      isLive ? 'group-hover:scale-110' : 'grayscale-[25%]'
                    }`}
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider ${
                      isLive
                        ? 'bg-emerald-silk text-ivory-pure'
                        : 'bg-zari-soft text-espresso-soft'
                    }`}
                  >
                    {cat.badge}
                  </span>
                  <p className="mt-1 truncate font-display text-sm font-bold text-espresso sm:text-base">
                    {cat.name}
                  </p>
                  <p className="truncate text-[10px] font-medium text-espresso-muted">
                    {cat.subtitle}
                  </p>
                </div>
              </div>
            )

            return isLive ? (
              <a
                key={cat.id}
                href={cat.target}
                onClick={() => onSelectCategory?.(cat.collectionId || 'all')}
                className="shrink-0"
              >
                {inner}
              </a>
            ) : (
              <button
                key={cat.id}
                type="button"
                onClick={() => onComingSoon?.(cat.name)}
                className="shrink-0 text-left"
              >
                {inner}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
