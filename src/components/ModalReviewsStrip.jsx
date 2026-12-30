import { Star, BadgeCheck, PenLine } from 'lucide-react'

const PRODUCT_3D_PATTERN = /3d|keychain|hanuman|bharana|kumkum|candle|tea\s*light|holder/i

export function filterReviewsByCategory(reviews = [], is3DProduct = false) {
  if (!Array.isArray(reviews)) return []
  return reviews.filter((rev) => {
    const col = String(rev?.collection_name || '').trim()
    const matches3D = PRODUCT_3D_PATTERN.test(col)
    return is3DProduct ? matches3D : !matches3D
  })
}

export default function ModalReviewsStrip({
  reviews = [],
  is3DProduct = false,
  onWriteReview,
}) {
  const filtered = filterReviewsByCategory(reviews, is3DProduct)

  // Show only when reviews exist for that category (for 3D products, hide until product reviews come)
  if (filtered.length === 0) return null

  const avg = (
    filtered.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / filtered.length
  ).toFixed(1)

  const shown = filtered.slice(0, 6)

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-zari/30 bg-ivory-pure">
      <div className="flex items-center justify-between gap-2 border-b border-espresso/10 bg-ivory-warm/70 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-zari-deep">
            Customer Reviews
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-2 py-0.5 text-[10px] font-bold text-emerald-silk">
            <Star className="h-2.5 w-2.5 fill-zari-bright text-zari" />
            {avg} ({filtered.length})
          </span>
        </div>
        {onWriteReview && (
          <button
            type="button"
            onClick={onWriteReview}
            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-silk hover:underline"
          >
            <PenLine className="h-3 w-3" />
            Write
          </button>
        )}
      </div>

      <div className="divide-y divide-espresso/8">
        {shown.map((rev) => (
          <div key={rev.id} className="flex gap-3 px-3.5 py-2.5">
            {rev.photo_data && (
              <img
                src={rev.photo_data}
                alt={`Review by ${rev.customer_name}`}
                loading="lazy"
                className="h-12 w-12 shrink-0 rounded-xl border border-espresso/10 object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${
                        s <= (Number(rev.rating) || 5)
                          ? 'fill-zari-bright text-zari'
                          : 'text-espresso/15'
                      }`}
                    />
                  ))}
                </div>
                {rev.collection_name && (
                  <span className="max-w-[9.5rem] truncate rounded-full bg-ivory-warm px-2 py-0.5 text-[9.5px] font-semibold text-espresso-soft">
                    {rev.collection_name}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-espresso-soft">
                &ldquo;{rev.comment}&rdquo;
              </p>
              <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-espresso-muted">
                <BadgeCheck className="h-3 w-3 text-emerald-silk" />
                <span>{rev.customer_name}</span>
                {rev.city && <span>· {rev.city}</span>}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
