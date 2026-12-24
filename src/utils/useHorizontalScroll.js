import { useEffect, useRef } from 'react'

/**
 * Adds smart desktop horizontal scrolling to any scrollable flex row:
 * - Mouse wheel scrolls left/right while hovering (temporarily pausing CSS
 *   scroll-snap so wheel ticks never snap back to card 0), and seamlessly
 *   releases back to normal vertical page scrolling at the start/end edges.
 * - Mouse click-and-drag glides smoothly without accidentally triggering
 *   card clicks (mobile touch swipe remains 100% native).
 */
export function useHorizontalScroll(externalRef) {
  const internalRef = useRef(null)
  const ref = externalRef || internalRef

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let snapTimer = null

    const onWheel = (e) => {
      const maxScroll = el.scrollWidth - el.clientWidth
      if (maxScroll <= 2) return
      // Let native horizontal trackpad gestures work untouched
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      if (e.deltaY === 0) return

      const atStart = el.scrollLeft <= 1
      const atEnd = el.scrollLeft >= maxScroll - 1
      const goingRight = e.deltaY > 0

      if ((goingRight && atEnd) || (!goingRight && atStart)) {
        // Release scroll smoothly back to the page at either edge
        return
      }

      e.preventDefault()
      e.stopPropagation()

      // Pause scroll-snap while wheeling so CSS snap-mandatory doesn't pull back to card 0
      el.style.scrollSnapType = 'none'
      el.style.scrollBehavior = 'auto'
      clearTimeout(snapTimer)
      snapTimer = setTimeout(() => {
        el.style.scrollSnapType = ''
        el.style.scrollBehavior = ''
      }, 280)

      const unitScale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth * 0.8 : 1
      el.scrollLeft += e.deltaY * unitScale * 1.4
    }

    let isDown = false
    let startX = 0
    let startScrollLeft = 0
    let moved = false

    const onPointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      isDown = true
      moved = false
      startX = e.clientX
      startScrollLeft = el.scrollLeft
      el.classList.add('cursor-grabbing')
    }

    const onPointerMove = (e) => {
      if (!isDown) return
      const dx = e.clientX - startX
      if (Math.abs(dx) > 6) {
        if (!moved) {
          moved = true
          el.style.scrollSnapType = 'none'
          el.style.scrollBehavior = 'auto'
          el.style.userSelect = 'none'
        }
        el.scrollLeft = startScrollLeft - dx
      }
    }

    const endDrag = () => {
      if (!isDown) return
      isDown = false
      el.classList.remove('cursor-grabbing')
      el.style.scrollSnapType = ''
      el.style.scrollBehavior = ''
      el.style.userSelect = ''
    }

    const onClickCapture = (e) => {
      if (moved) {
        e.preventDefault()
        e.stopPropagation()
        moved = false
      }
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    el.addEventListener('click', onClickCapture, true)

    return () => {
      clearTimeout(snapTimer)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      el.removeEventListener('click', onClickCapture, true)
      el.style.scrollSnapType = ''
      el.style.scrollBehavior = ''
      el.style.userSelect = ''
      el.classList.remove('cursor-grabbing')
    }
  }, [ref])

  return ref
}
