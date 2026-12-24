import { X, Heart, Trash2, ShoppingBag, Eye, Share2 } from 'lucide-react'
import {
  STORE_CONFIG,
  formatINR,
  getSareePrice,
  getSareeMrp,
  getSareeDiscountPercent,
  buildWhatsAppUrl,
} from '../data/sarees'

export default function WishlistDrawer({
  isOpen,
  onClose,
  items,
  onRemove,
  onClear,
  onMoveToBag,
  onMoveAllToBag,
  onInspect,
}) {
  if (!isOpen) return null

  const inStockItems = items.filter((s) => (s.stock ?? 0) > 0)
  const shareWishlistMessage = [
    `Hi ${STORE_CONFIG.brandName}! Here is my saved Wishlist (${items.length} saree${items.length === 1 ? '' : 's'}):`,
    '',
    ...items.map(
      (s, i) =>
        `${i + 1}. *${s.name}* (${s.code}) — ${formatINR(getSareePrice(s))} (${s.category || s.collectionName})`
    ),
    '',
    'Please share availability / bulk pricing details.',
  ].join('\n')

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="absolute inset-0 bg-espresso-deep/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zari/25 bg-ivory text-espresso shadow-2xl">
        <div className="flex items-center justify-between border-b border-espresso/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-rose-600 text-rose-600" />
            <h2 className="font-display text-2xl font-bold">Saved Wishlist</h2>
            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">
              {items.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close wishlist"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500">
                <Heart className="h-7 w-7" />
              </div>
              <p className="font-display text-2xl font-semibold">No saved sarees yet</p>
              <p className="mt-2 max-w-xs text-sm text-espresso-muted">
                Tap the heart icon on any saree you love to save it here and order later anytime.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((saree) => {
                const offer = getSareePrice(saree)
                const mrp = getSareeMrp(saree)
                const discount = getSareeDiscountPercent(saree)
                const outOfStock = (saree.stock ?? 0) === 0

                return (
                  <div
                    key={saree.id}
                    className="flex gap-3.5 rounded-2xl border border-espresso/10 bg-ivory-pure p-3 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onInspect?.(saree)
                      }}
                      className="relative h-28 w-22 shrink-0 overflow-hidden rounded-xl bg-ivory-warm"
                      style={{ width: '5.5rem' }}
                      aria-label={`View ${saree.name}`}
                    >
                      <img
                        src={saree.image}
                        alt={saree.name}
                        className="h-full w-full object-cover object-top"
                      />
                    </button>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[10px] font-bold uppercase tracking-wider text-zari-deep">
                              {saree.code} · {saree.category || saree.collectionName}
                            </p>
                            <h3 className="truncate font-display text-lg font-bold leading-snug text-espresso">
                              {saree.name}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(saree.id)}
                            className="shrink-0 text-espresso-muted/60 transition hover:text-rose-600"
                            aria-label={`Remove ${saree.name} from wishlist`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                          <span className="price-num text-base font-extrabold text-espresso">
                            {formatINR(offer)}
                          </span>
                          <span className="price-num text-xs text-espresso-muted/60 line-through">
                            {formatINR(mrp)}
                          </span>
                          {discount > 0 && (
                            <span className="rounded-full bg-zari-soft/80 px-1.5 py-0.5 text-[9.5px] font-bold text-espresso-deep">
                              {discount}% Off
                            </span>
                          )}
                        </div>
                        <p className="price-num mt-0.5 text-[10.5px] font-semibold">
                          {outOfStock ? (
                            <span className="text-red-600">Out of stock</span>
                          ) : (
                            <span className="text-emerald-silk">{saree.stock} in stock</span>
                          )}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => onMoveToBag(saree)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-silk px-3 py-1.5 text-[11px] font-bold text-ivory-pure transition hover:bg-emerald-deep disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <ShoppingBag className="h-3 w-3 text-zari-bright" />
                          {outOfStock ? 'Out of Stock' : 'Move to Bag'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onInspect?.(saree)
                          }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                          aria-label={`Inspect ${saree.name}`}
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-espresso/10 bg-ivory-pure px-6 py-5">
            <button
              type="button"
              disabled={inStockItems.length === 0}
              onClick={() => {
                onMoveAllToBag(inStockItems)
                onClose()
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingBag className="h-4 w-4 text-zari-bright" />
              Add All ({inStockItems.length}) to Order Bag
            </button>
            <a
              href={buildWhatsAppUrl(shareWishlistMessage)}
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border border-emerald-silk/35 bg-emerald-soft/60 px-6 py-2.5 text-xs font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share Wishlist on WhatsApp
            </a>
            <button
              type="button"
              onClick={onClear}
              className="mt-2.5 w-full text-center text-xs font-medium text-espresso-muted transition hover:text-rose-600"
            >
              Clear wishlist
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
