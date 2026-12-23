import { useEffect, useState } from 'react'

/**
 * Minimal glowing Emerald → Antique Gold scroll progress bar along the top edge.
 */
export default function ScrollProgressRail() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let ticking = false

    const update = () => {
      const scrollTop = window.scrollY
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1)
      setProgress(Math.min(Math.max(scrollTop / maxScroll, 0), 1))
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

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-espresso/10">
      <div
        className="h-full origin-left rounded-r-full bg-gradient-to-r from-emerald-silk via-zari-bright to-zari shadow-[0_0_10px_rgba(212,168,75,0.7)] transition-[width] duration-75"
        style={{ width: `${(progress * 100).toFixed(2)}%` }}
      />
    </div>
  )
}
