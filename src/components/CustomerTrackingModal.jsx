import { useState, useEffect } from 'react'
import {
  X,
  PackageSearch,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
  LogOut,
  Truck,
} from 'lucide-react'
import { STORE_CONFIG, formatINR, buildWhatsAppUrl } from '../data/sarees'
import { ORDER_STATUSES, getCourierByName } from '../data/couriers'
import { readLocalOrders } from '../utils/analytics'

const CUSTOMER_SESSION_KEY = 'rf_customer_phone'

export default function CustomerTrackingModal({ isOpen, onClose }) {
  const [phoneInput, setPhoneInput] = useState('')
  const [loggedPhone, setLoggedPhone] = useState('')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState('')

  useEffect(() => {
    if (!isOpen) return
    try {
      const saved = localStorage.getItem(CUSTOMER_SESSION_KEY)
      if (saved) {
        setLoggedPhone(saved)
        fetchOrders(saved)
      }
    } catch {
      // ignore
    }
  }, [isOpen])

  const fetchOrders = async (query) => {
    setLoading(true)
    setError('')
    const clean = query.trim()
    const digits = clean.replace(/\D/g, '').slice(-10)

    let found = readLocalOrders().filter(
      (o) =>
        (digits.length === 10 && String(o.customer_phone || '').replace(/\D/g, '').endsWith(digits)) ||
        String(o.order_ref || '').toLowerCase() === clean.toLowerCase()
    )

    try {
      const res = await fetch(`/api/orders?query=${encodeURIComponent(clean)}`)
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.orders) && data.orders.length > 0) {
          const map = new Map()
          ;[...data.orders, ...found].forEach((o) => map.set(o.order_ref, o))
          found = Array.from(map.values())
        }
      }
    } catch {
      // fallback to local orders silently
    }

    setOrders(found)
    setLoading(false)
  }

  if (!isOpen) return null

  const handleLogin = (e) => {
    e.preventDefault()
    const val = phoneInput.trim()
    const digits = val.replace(/\D/g, '').slice(-10)
    const isOrderRef = /^RF-/i.test(val)
    if (!isOrderRef && digits.length !== 10) {
      return setError('Enter your 10-digit mobile number or Order ID (e.g. RF-261223-1234).')
    }
    if (!isOrderRef) {
      try {
        localStorage.setItem(CUSTOMER_SESSION_KEY, digits)
      } catch {
        // ignore
      }
      setLoggedPhone(digits)
    } else {
      setLoggedPhone(val.toUpperCase())
    }
    fetchOrders(val)
  }

  const handleLogout = () => {
    try {
      localStorage.removeItem(CUSTOMER_SESSION_KEY)
    } catch {
      // ignore
    }
    setLoggedPhone('')
    setPhoneInput('')
    setOrders([])
    setError('')
  }

  const handleCopy = async (id) => {
    try {
      await navigator.clipboard.writeText(id)
      setCopiedId(id)
      setTimeout(() => setCopiedId(''), 1600)
    } catch {
      // ignore
    }
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <PackageSearch className="h-5 w-5 text-emerald-silk" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
                {loggedPhone ? 'My Orders & Tracking' : 'Customer Login & Track Order'}
              </h2>
              <p className="mt-1 text-[11px] font-medium text-espresso-muted">
                {loggedPhone
                  ? `Signed in: ${loggedPhone}`
                  : 'Track DTDC, ST Courier, Professional Courier & more'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {loggedPhone && (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-full border border-espresso/15 px-3 py-1.5 text-[11px] font-bold text-espresso-soft hover:bg-ivory-warm"
                title="Switch account"
              >
                <LogOut className="h-3.5 w-3.5" />
                Switch
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
              aria-label="Close tracking"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {!loggedPhone ? (
            <form onSubmit={handleLogin} className="mx-auto max-w-md space-y-4 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-soft text-emerald-silk">
                <Truck className="h-7 w-7" />
              </div>
              <p className="text-sm text-espresso-muted">
                Enter the <strong>10-digit mobile number</strong> used at checkout (or your{' '}
                <strong>Order ID</strong>) to view your order status &amp; courier tracking details.
              </p>

              {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                  {error}
                </div>
              )}

              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Mobile number or RF-261223-1234"
                className="price-num w-full rounded-full border border-espresso/20 bg-ivory-pure px-5 py-3 text-center text-sm font-semibold outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
              />

              <button
                type="submit"
                className="w-full rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep"
              >
                View My Orders
              </button>
            </form>
          ) : loading ? (
            <p className="py-12 text-center text-sm text-espresso-muted">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="space-y-3 py-10 text-center">
              <p className="font-display text-2xl font-bold text-espresso">No orders found yet</p>
              <p className="mx-auto max-w-sm text-xs text-espresso-muted">
                If you just paid on another phone, send your Order ID or mobile number on WhatsApp
                and our team will share your courier tracking link right away.
              </p>
              <a
                href={buildWhatsAppUrl(
                  `Hi ${STORE_CONFIG.brandName}! Please share courier tracking details for my order (${loggedPhone}).`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure"
              >
                <MessageCircle className="h-4 w-4 text-zari-bright" />
                Ask Tracking on WhatsApp
              </a>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const statusIdx = Math.max(0, ORDER_STATUSES.indexOf(order.status || 'Confirmed'))
                const courier = getCourierByName(order.courier_name)
                return (
                  <div
                    key={order.order_ref}
                    className="rounded-2xl border border-zari/30 bg-ivory-pure p-4 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 pb-3">
                      <div>
                        <p className="price-num text-sm font-extrabold text-espresso">
                          {order.order_ref}
                        </p>
                        <p className="text-[11px] text-espresso-muted">
                          {new Date(order.created_at || Date.now()).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-soft px-3 py-1 text-[11px] font-bold text-emerald-silk">
                        {order.status || 'Confirmed'}
                      </span>
                    </div>

                    {/* Visual Progress Steps */}
                    <div className="my-4 grid grid-cols-4 gap-1 text-center">
                      {ORDER_STATUSES.map((st, idx) => {
                        const done = idx <= statusIdx
                        return (
                          <div key={st} className="flex flex-col items-center gap-1">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                                done
                                  ? 'bg-emerald-silk text-zari-bright'
                                  : 'bg-ivory-warm text-espresso-muted'
                              }`}
                            >
                              {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                            </span>
                            <span
                              className={`text-[10px] font-semibold ${
                                done ? 'text-espresso' : 'text-espresso-muted/70'
                              }`}
                            >
                              {st}
                            </span>
                          </div>
                        )
                      })}
                    </div>

                    {/* Courier Tracking Details */}
                    {order.tracking_id ? (
                      <div className="rounded-xl border border-zari/35 bg-ivory-warm/70 p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zari-deep">
                              Courier Partner
                            </span>
                            <p className="font-bold text-espresso">
                              {order.courier_name || 'Courier'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="price-num rounded-lg bg-ivory-pure px-2.5 py-1 font-bold text-espresso">
                              {order.tracking_id}
                            </span>
                            <button
                              onClick={() => handleCopy(order.tracking_id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-espresso text-ivory-pure"
                              title="Copy tracking ID"
                            >
                              {copiedId === order.tracking_id ? (
                                <Check className="h-3.5 w-3.5 text-zari-bright" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        {courier && (
                          <a
                            href={courier.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-silk underline"
                          >
                            Track on {courier.name} Website
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="rounded-xl bg-ivory-warm/60 px-3 py-2 text-[11px] text-espresso-muted">
                        Courier tracking details will appear here once dispatched (5–7 working days
                        delivery).
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-espresso/10 pt-2.5 text-xs">
                      <span className="price-num font-bold text-espresso">
                        Total: {formatINR(order.total || 0)}
                      </span>
                      <a
                        href={buildWhatsAppUrl(
                          `Hi ${STORE_CONFIG.brandName}! I'm checking on my order *${order.order_ref}*.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-bold text-emerald-silk"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Support
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
