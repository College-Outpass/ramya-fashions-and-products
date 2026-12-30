import { X, Plus, Minus, Trash2, MessageCircle, ShoppingBag } from 'lucide-react'
import {
  STORE_CONFIG,
  MIN_3D_QTY,
  formatINR,
  calculateBagShipping,
  getSareePrice,
  getSareeMrp,
} from '../data/sarees'

export default function OrderBagDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClear,
  onCheckout,
}) {
  if (!isOpen) return null

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0)
  const totalOffer = items.reduce((sum, item) => sum + item.qty * getSareePrice(item.saree), 0)
  const totalMrp = items.reduce((sum, item) => sum + item.qty * getSareeMrp(item.saree), 0)
  const totalSavings = totalMrp - totalOffer
  const shippingInfo = calculateBagShipping(items)
  const shipping = shippingInfo.total

  const buildOrderMessage = () => {
    const heading = shippingInfo.isOnly3D
      ? `Hi ${STORE_CONFIG.brandName}! I would like to order *3D Printed Products*:`
      : shippingInfo.isOnlySarees
        ? `Hi ${STORE_CONFIG.brandName}! I would like to order from the *${STORE_CONFIG.collectionName}* (${STORE_CONFIG.collectionTag}):`
        : `Hi ${STORE_CONFIG.brandName}! I would like to order the following items:`
    const lines = [
      heading,
      '',
      ...items.map(
        (item, idx) =>
          `${idx + 1}. *${item.saree.name}* (${item.saree.code}) — Qty: ${item.qty} × ${formatINR(getSareePrice(item.saree))} = ${formatINR(item.qty * getSareePrice(item.saree))}`
      ),
      '',
      `Total ${shippingInfo.itemWord}: ${totalQty}`,
      `Total Offer Amount: *${formatINR(totalOffer)}* + ${formatINR(shipping)} shipping`,
      `(MRP ${formatINR(totalMrp)} · You save ${formatINR(totalSavings)})`,
      '',
      'Please share payment details.',
    ]
    return lines.join('\n')
  }

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div
        className="absolute inset-0 bg-espresso-deep/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-zari/25 bg-ivory text-espresso shadow-2xl">
        <div className="flex items-center justify-between border-b border-espresso/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-emerald-silk" />
            <h2 className="font-display text-2xl font-bold">Your Order Bag</h2>
            <span className="rounded-full bg-emerald-silk px-2.5 py-0.5 text-xs font-bold text-ivory-pure">
              {totalQty}
            </span>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close order bag"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-ivory-warm text-zari-deep">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-display text-2xl font-semibold">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-espresso-muted">
                Select one or multiple shades for yourself or a uniform group order.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map(({ saree, qty }) => (
                <div
                  key={saree.id}
                  className="flex gap-4 rounded-2xl border border-espresso/10 bg-ivory-pure p-3 shadow-sm"
                >
                  <img
                    src={saree.image}
                    alt={saree.name}
                    className="h-24 w-20 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-zari-deep">
                          {saree.code}
                        </p>
                        <h3 className="font-display text-lg font-bold leading-snug text-espresso">
                          {saree.name}
                        </h3>
                        {saree.is3DProduct && (
                          <p className="mt-0.5 text-[10px] font-semibold text-zari-deep">
                            Min. order: {MIN_3D_QTY} pcs
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => onRemove(saree.id)}
                        className="text-espresso-muted/60 transition hover:text-espresso"
                        aria-label={`Remove ${saree.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full border border-espresso/15 bg-ivory px-1 py-0.5">
                        <button
                          onClick={() => onUpdateQty(saree.id, qty - 1)}
                          disabled={saree.is3DProduct && qty <= MIN_3D_QTY}
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-bold">{qty}</span>
                        <button
                          onClick={() => onUpdateQty(saree.id, qty + 1)}
                          disabled={qty >= (saree.stock ?? 10)}
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso hover:text-ivory-pure disabled:cursor-not-allowed disabled:opacity-35"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="price-num text-sm font-bold text-espresso">
                          {formatINR(qty * getSareePrice(saree))}
                        </p>
                        <p className="price-num text-[11px] text-espresso-muted/60 line-through">
                          {formatINR(qty * getSareeMrp(saree))}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-espresso/10 bg-ivory-pure px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-espresso-muted">
                <span>Total MRP</span>
                <span className="line-through">{formatINR(totalMrp)}</span>
              </div>
              <div className="flex justify-between font-medium text-emerald-silk">
                <span>Manufacturer Offer Savings</span>
                <span>− {formatINR(totalSavings)}</span>
              </div>
              <div className="flex justify-between text-espresso-muted">
                <span>Shipping ({shippingInfo.label})</span>
                <span
                  className={`price-num font-semibold ${
                    shipping === 0 ? 'text-emerald-silk' : 'text-espresso'
                  }`}
                >
                  {shipping === 0 ? 'FREE' : formatINR(shipping)}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-lg font-bold text-espresso">
                <span>Payable Total</span>
                <span className="price-num">{formatINR(totalOffer + shipping)}</span>
              </div>
              <p className="text-right text-[10.5px] font-medium text-espresso-muted">
                {shippingInfo.taxNote}
              </p>
            </div>

            <button
              onClick={() => {
                onClose()
                onCheckout()
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep"
            >
              Proceed to Razorpay Checkout
            </button>
            <button
              onClick={onClear}
              className="mt-2.5 w-full text-center text-xs font-medium text-espresso-muted transition hover:text-espresso"
            >
              Clear selection
            </button>
          </div>
        )}
      </aside>
    </div>
  )
}
