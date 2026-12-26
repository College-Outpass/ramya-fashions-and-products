import { useState, useRef } from 'react'
import { X, Star, Camera, CheckCircle2, Trash2, Loader2, Heart } from 'lucide-react'
import { STORE_CONFIG, COLLECTIONS } from '../data/sarees'

/**
 * Detects whether a canvas rendered as a solid black / blank frame
 * (a known mobile browser bug when drawing an undecoded or oversized image).
 */
function isCanvasAllBlack(canvas) {
  try {
    const probe = document.createElement('canvas')
    probe.width = 16
    probe.height = 16
    const pCtx = probe.getContext('2d')
    if (!pCtx) return false
    pCtx.drawImage(canvas, 0, 0, 16, 16)
    const { data } = pCtx.getImageData(0, 0, 16, 16)
    let nonBlack = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 8 || data[i + 1] > 8 || data[i + 2] > 8) {
        nonBlack++
      }
    }
    return nonBlack === 0
  } catch {
    return false
  }
}

function drawToJpeg(source, srcWidth, srcHeight, maxSide = 900, quality = 0.78) {
  let width = srcWidth
  let height = srcHeight
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width)
      width = maxSide
    } else {
      width = Math.round((width * maxSide) / height)
      height = maxSide
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, width)
  canvas.height = Math.max(1, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  // Fill with white so transparent PNG/WebP areas never turn solid black in JPEG
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  if (isCanvasAllBlack(canvas)) {
    throw new Error('Rendered image was blank/black')
  }
  return canvas.toDataURL('image/jpeg', quality)
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not open file.'))
    reader.readAsDataURL(file)
  })
}

async function compressImage(file) {
  // 1) Modern path: createImageBitmap respects EXIF orientation & decodes off-main-thread
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      try {
        return drawToJpeg(bitmap, bitmap.width, bitmap.height)
      } finally {
        bitmap.close?.()
      }
    } catch {
      // Fall through to HTMLImageElement path
    }
  }

  // 2) Fallback path: object URL + explicit img.decode() before canvas drawImage
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = objectUrl
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = () => reject(new Error('Could not read image.'))
    })
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {})
    }
    return drawToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height)
  } catch {
    // 3) Last resort: if the raw file is small enough for our API limit, use it directly
    if (file.size <= 1_250_000) {
      return readFileAsDataUrl(file)
    }
    throw new Error('Could not process that photo. Please try a JPG/PNG screenshot or smaller photo.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export default function ReviewSubmitModal({ isOpen, onClose, onReviewSubmitted }) {
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [collectionName, setCollectionName] = useState(
    COLLECTIONS?.[0]?.name || STORE_CONFIG.collectionName
  )
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [photoData, setPhotoData] = useState('')
  const [photoLoading, setPhotoLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const fileRef = useRef(null)

  if (!isOpen) return null

  const handleClose = () => {
    setError('')
    setSubmitted(false)
    onClose()
  }

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please pick a photo file (JPG, PNG, or WebP).')
      return
    }
    setError('')
    setPhotoLoading(true)
    try {
      const compressed = await compressImage(file)
      setPhotoData(compressed)
    } catch {
      setError('Could not process that photo. Please try another image.')
    } finally {
      setPhotoLoading(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      return setError('Please enter your name.')
    }
    if (comment.trim().length < 4) {
      return setError('Please write a short review about your saree.')
    }

    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: name.trim(),
          city: city.trim(),
          collection_name: collectionName,
          rating,
          comment: comment.trim(),
          photo_data: photoData,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        return setError(data?.error || 'Could not submit review. Please try again.')
      }
      if (data?.review) {
        onReviewSubmitted?.(data.review)
      }
      setSubmitted(true)
      setName('')
      setCity('')
      setComment('')
      setPhotoData('')
      setRating(5)
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const displayStars = hoverRating || rating

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={handleClose} />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-[2rem] border border-zari/40 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/brand-logo.jpg"
              alt={STORE_CONFIG.brandName}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-zari/60"
            />
            <div>
              <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
                Share Your Review
              </h2>
              <p className="mt-1 text-[11px] font-medium text-zari-deep">
                {STORE_CONFIG.brandName}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close review form"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {submitted ? (
            <div className="space-y-4 py-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-silk text-zari-bright shadow-xl">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-display text-3xl font-bold text-espresso">
                Thank you so much!
              </h3>
              <p className="mx-auto max-w-xs text-sm leading-relaxed text-espresso-muted">
                Your review is now live on{' '}
                <strong className="text-espresso">ramyafashionsandproducts.in</strong>. We truly
                appreciate your love &amp; support!
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-silk px-7 py-3 text-sm font-bold text-ivory-pure shadow-lg hover:bg-emerald-deep"
              >
                <Heart className="h-4 w-4 text-zari-bright" />
                View Website &amp; Reviews
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs leading-relaxed text-espresso-muted">
                Loved wearing your saree from Ramya Fashions? Leave a quick rating and photo — it
                helps other shoppers order with confidence!
              </p>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                  {error}
                </div>
              )}

              {/* Star Rating */}
              <div className="rounded-2xl border border-zari/30 bg-ivory-pure px-4 py-3.5 text-center">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-espresso-soft">
                  Your Rating
                </p>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                      className="p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-8 w-8 transition-colors ${
                          star <= displayStars
                            ? 'fill-zari-bright text-zari'
                            : 'text-espresso/20'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs font-semibold text-emerald-silk">
                  {rating === 5 && 'Loved it!'}
                  {rating === 4 && 'Very Good'}
                  {rating === 3 && 'Good'}
                  {rating === 2 && 'Fair'}
                  {rating === 1 && 'Needs Improvement'}
                </p>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    City (Optional)
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                  Which Saree Collection?
                </label>
                <select
                  value={collectionName}
                  onChange={(e) => setCollectionName(e.target.value)}
                  className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm font-medium outline-none focus:border-emerald-silk"
                >
                  {(COLLECTIONS || []).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                  <option value="Other Saree">Other Saree</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                  Your Review *
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how you liked the silk quality, color, zari work & drape..."
                  className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                />
              </div>

              {/* Photo Upload */}
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                  Add Your Saree Photo (Optional)
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                {photoData ? (
                  <div className="relative inline-block overflow-hidden rounded-2xl border border-zari/40 bg-ivory-pure p-1.5 shadow-sm">
                    <img
                      src={photoData}
                      alt="Your review photo preview"
                      className="h-36 w-36 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotoData('')}
                      aria-label="Remove photo"
                      className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-espresso/90 text-ivory-pure shadow hover:bg-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={photoLoading}
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zari/50 bg-ivory-pure/70 px-4 py-4 text-xs font-bold text-espresso-soft transition hover:border-emerald-silk hover:bg-emerald-soft/40 hover:text-emerald-silk"
                  >
                    {photoLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Optimizing photo...
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 text-emerald-silk" />
                        Upload Photo from Gallery or Camera
                      </>
                    )}
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg shadow-emerald-silk/25 transition hover:bg-emerald-deep disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting Review...
                  </>
                ) : (
                  <>
                    <Star className="h-4 w-4 fill-zari-bright text-zari-bright" />
                    Submit Review
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
