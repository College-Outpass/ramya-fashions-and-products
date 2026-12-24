import { useEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { STORE_CONFIG, formatINR } from '../data/sarees'

/**
 * Clean, minimal scroll-driven saree showcase:
 * Glides smoothly across Flat-Lay -> Draped Look -> Open Pallu -> Final Price Focus
 * with zero stage badges and zero misleading gift box artwork.
 */
export default function ScrollDropJourney() {
  const sectionRef = useRef(null)
  const [p, setP] = useState(0)

  useEffect(() => {
    let ticking = false
    const update = () => {
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = Math.max(el.offsetHeight - window.innerHeight, 1)
      setP(Math.min(Math.max(-rect.top / total, 0), 1))
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(update)
        ticking = true
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const clamp = (v, min = 0, max = 1) => Math.min(Math.max(v, min), max)
  const lerp = (a, b, t) => a + (b - a) * t
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0))
    return t * t * (3 - 2 * t)
  }

  const t1 = smoothstep(0.0, 0.38, p)
  const t2 = smoothstep(0.38, 0.72, p)
  const t3 = smoothstep(0.72, 1.0, p)

  let xOffset = 0
  if (p < 0.38) {
    xOffset = lerp(22, -20, t1)
  } else if (p < 0.72) {
    xOffset = lerp(-20, 20, t2)
  } else {
    xOffset = lerp(20, 0, t3)
  }

  const dropY = lerp(-24, -18, t3) + Math.sin(p * Math.PI * 2) * (1 - t3) * 14
  const rotZ = lerp(-6, 6, t1) + lerp(0, -9, t2) + lerp(0, 3, t3)
  const rotY = lerp(14, -12, t1) + lerp(0, 10, t2) + lerp(0, -2, t3)
  const scale = p < 0.72 ? lerp(0.95, 1.04, Math.sin(clamp(p / 0.72) * Math.PI)) : lerp(1.0, 0.92, t3)

  const activeStage = p < 0.35 ? 0 : p < 0.7 ? 1 : 2

  const flatOpacity = 1 - smoothstep(0.28, 0.42, p) + smoothstep(0.68, 0.82, p)
  const drapedOpacity = smoothstep(0.28, 0.42, p) * (1 - smoothstep(0.6, 0.74, p))
  const palluOpacity = smoothstep(0.56, 0.7, p) * (1 - smoothstep(0.76, 0.88, p))

  const chapters = [
    {
      eyebrow: 'Woven Zari',
      title: 'Grand Zari Work Putta',
      desc: 'Delicate all-over floral zari putta woven across soft, breathable Kubera silk.',
    },
    {
      eyebrow: 'Party Wear Drape',
      title: 'Effortless Royal Fall',
      desc: 'Lightweight pleats that drape smoothly with a rich contrast temple border & pallu.',
    },
    {
      eyebrow: 'Direct From Manufacturer',
      title: 'Ready in Protective Cover',
      desc: 'Neatly folded in a protective saree cover with blouse piece included — quality-checked & dispatched across India within 24–48 hours.',
    },
  ]

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="relative h-[240vh] bg-ivory-warm"
      aria-label="Scroll-driven saree showcase"
    >
      <div className="sticky top-0 flex h-screen w-full items-center overflow-hidden px-5 md:px-10">
        {/* Subtle faded cream-gold silk drape echoing the hero without distracting from the saree */}
        <img
          src="/hero-ivory-silk.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-25 transition-transform duration-700"
          style={{ transform: `scale(${1.04 + p * 0.04}) translate3d(${(p - 0.5) * -18}px, 0, 0)` }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 52%, rgba(212,168,75,0.12) 0%, rgba(244,236,223,0.62) 55%, rgba(244,236,223,0.85) 100%)',
          }}
        />

        <div className="relative mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-center">
          {/* Desktop copy positioned cleanly opposite the gliding saree */}
          <div
            className="pointer-events-none relative z-10 hidden w-full md:flex"
            style={{
              justifyContent:
                activeStage === 0 ? 'flex-start' : activeStage === 1 ? 'flex-end' : 'center',
            }}
          >
            <div
              className={`max-w-sm rounded-3xl border border-zari/25 bg-ivory-pure/95 p-6 shadow-xl shadow-espresso/8 backdrop-blur-md transition-all duration-500 ${
                activeStage === 2 ? 'hidden' : ''
              }`}
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-zari-deep">
                {chapters[activeStage].eyebrow}
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-espresso lg:text-4xl">
                {chapters[activeStage].title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-espresso-muted">
                {chapters[activeStage].desc}
              </p>
            </div>
          </div>

          {/* Stage 3 centered desktop caption anchored safely near bottom */}
          {activeStage === 2 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-8 z-30 hidden justify-center px-5 md:flex">
              <div className="max-w-lg rounded-3xl border border-zari/30 bg-ivory-pure/95 px-7 py-5 text-center shadow-xl shadow-espresso/10 backdrop-blur-md">
                <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-zari-deep">
                  {chapters[2].eyebrow}
                </span>
                <h2 className="mt-1 font-display text-3xl font-bold leading-tight text-espresso">
                  {chapters[2].title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-espresso-muted">
                  {chapters[2].desc}
                </p>
              </div>
            </div>
          )}

          {/* Mobile bottom copy — clear of sticky bottom bar */}
          <div className="pointer-events-none absolute inset-x-4 bottom-24 z-30 rounded-2xl border border-zari/30 bg-ivory-pure/95 p-3.5 text-center shadow-xl backdrop-blur-md md:hidden">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-zari-deep">
              {chapters[activeStage].eyebrow}
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-espresso">
              {chapters[activeStage].title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-espresso-muted">
              {chapters[activeStage].desc}
            </p>
          </div>

          {/* The gliding 3D saree */}
          <div
            className="pointer-events-none absolute z-20 w-[14.5rem] will-change-transform sm:w-[19rem] md:w-[21.5rem] -mt-28 md:mt-0"
            style={{
              transform: `perspective(1200px) translate3d(${xOffset.toFixed(2)}vw, ${dropY.toFixed(1)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
            }}
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border-2 border-zari/55 bg-ivory-pure p-2 shadow-[0_36px_80px_-18px_rgba(34,23,19,0.38)]">
              <div className="relative h-full w-full overflow-hidden rounded-[1.5rem]">
                <img
                  src="/sarees/Kubera Silk Soft Sarees/1.jpeg"
                  alt="Kubera Soft Silk Flat-Lay"
                  style={{ opacity: Math.min(flatOpacity, 1) }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <img
                  src="/sarees/Kubera Silk Soft Sarees/8.jpeg"
                  alt="Kubera Soft Silk Draped Look"
                  style={{ opacity: drapedOpacity }}
                  className="absolute inset-0 h-full w-full object-cover object-left"
                />
                <img
                  src="/sarees/Kubera Silk Soft Sarees/2.jpeg"
                  alt="Kubera Soft Silk Open Pallu"
                  style={{ opacity: palluOpacity }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          {p < 0.88 && (
            <div className="pointer-events-none absolute bottom-5 hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-espresso-muted/70 md:flex">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce text-zari-deep" />
              <span>Keep scrolling</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
