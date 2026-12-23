import { useState, useRef } from 'react'

/**
 * Interactive 3D perspective tilt card with dynamic zari specular sheen light reflection.
 */
export default function Tilt3DCard({
  children,
  className = '',
  maxTilt = 10,
  glare = true,
  onClick,
}) {
  const cardRef = useRef(null)
  const [transform, setTransform] = useState('perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)')
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 })

  const handleMove = (e) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const px = x / rect.width
    const py = y / rect.height

    const rotateY = (px - 0.5) * maxTilt * 2
    const rotateX = -(py - 0.5) * maxTilt * 2

    setTransform(
      `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.025,1.025,1.025)`
    )
    setGlarePos({ x: px * 100, y: py * 100, opacity: 0.24 })
  }

  const handleLeave = () => {
    setTransform('perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)')
    setGlarePos((prev) => ({ ...prev, opacity: 0 }))
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      style={{
        transform,
        transition: glarePos.opacity === 0 ? 'transform 0.55s cubic-bezier(0.22,1,0.36,1)' : 'transform 0.12s ease-out',
        transformStyle: 'preserve-3d',
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {glare && (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: glarePos.opacity,
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,244,214,0.85) 0%, rgba(246,203,212,0.18) 38%, transparent 72%)`,
          }}
        />
      )}
    </div>
  )
}
