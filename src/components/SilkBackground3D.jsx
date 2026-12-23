import { useEffect, useRef } from 'react'

/**
 * Razor-sharp photorealistic silk drapery backdrop with smooth 3D mouse + scroll parallax
 * and delicate golden zari shimmer dust.
 */
export default function SilkBackground3D({ variant = 'hero' }) {
  const imgRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const imgEl = imgRef.current
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth)
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight)

    const count = variant === 'hero' ? 36 : 34
    const sparks = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.8,
      vy: -(0.1 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 0.12,
      phase: Math.random() * Math.PI * 2,
      speed: 0.016 + Math.random() * 0.022,
    }))

    const target = { x: 0, y: 0 }
    const smooth = { x: 0, y: 0 }
    let scrollY = window.scrollY

    const onMouseMove = (e) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1
      target.y = (e.clientY / window.innerHeight) * 2 - 1
    }

    const onScroll = () => {
      scrollY = window.scrollY
    }

    const onResize = () => {
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight
    }

    window.addEventListener('mousemove', onMouseMove, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    let animId
    const animate = () => {
      animId = requestAnimationFrame(animate)

      smooth.x += (target.x - smooth.x) * 0.055
      smooth.y += (target.y - smooth.y) * 0.055

      if (imgEl) {
        const tx = -smooth.x * 14
        const ty = -smooth.y * 10 + Math.min(scrollY * 0.07, 42)
        const rx = smooth.y * 1.8
        const ry = -smooth.x * 2.2
        imgEl.style.transform = `perspective(1500px) scale(1.07) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
      }

      ctx.clearRect(0, 0, width, height)
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i]
        s.y += s.vy
        s.x += s.vx
        s.phase += s.speed
        if (s.y < -6) {
          s.y = height + 6
          s.x = Math.random() * width
        }
        if (s.x < -6) s.x = width + 6
        if (s.x > width + 6) s.x = -6

        const twinkle = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(s.phase))
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fillStyle =
          variant === 'hero'
            ? `rgba(184, 138, 46, ${(twinkle * 0.45).toFixed(3)})`
            : `rgba(212, 168, 75, ${(twinkle * 0.65).toFixed(3)})`
        ctx.fill()
      }
    }

    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
    }
  }, [variant])

  const src = variant === 'hero' ? '/hero-ivory-silk.jpg' : '/craft-espresso-silk.jpg'

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        variant === 'hero' ? 'bg-ivory' : 'bg-espresso-deep'
      }`}
      aria-hidden="true"
    >
      <img
        ref={imgRef}
        src={src}
        alt=""
        className="h-full w-full object-cover object-center will-change-transform"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
