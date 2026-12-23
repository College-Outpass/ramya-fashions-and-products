import { useState, useEffect } from 'react'
import {
  X,
  BarChart3,
  Package,
  Layers,
  Eye,
  ShoppingBag,
  CreditCard,
  MessageCircle,
  Lock,
  Save,
  RefreshCw,
  Plus,
  Minus,
} from 'lucide-react'
import { SAREE_SHADES, formatINR } from '../data/sarees'
import { COURIERS, ORDER_STATUSES, buildCustomerTrackingWhatsApp } from '../data/couriers'
import { readLocalAnalytics, readLocalOrders, updateLocalOrder } from '../utils/analytics'

const DEFAULT_ADMIN_PASS = import.meta.env.VITE_ADMIN_PASSWORD || 'ramya2026'

const EVENT_LABELS = {
  page_view: 'Visited website',
  product_view: 'Viewed saree',
  add_to_cart: 'Added to Bag',
  checkout_start: 'Opened Razorpay checkout',
  order_paid: 'Completed payment',
}

export default function AdminDashboardModal({ isOpen, onClose, stockMap = {}, onStockChange }) {
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState('analytics') // 'analytics' | 'orders' | 'stock'
  const [analytics, setAnalytics] = useState(readLocalAnalytics())
  const [cloudTopSarees, setCloudTopSarees] = useState([])
  const [cloudRecent, setCloudRecent] = useState([])
  const [orders, setOrders] = useState([])
  const [draftStock, setDraftStock] = useState({})
  const [loading, setLoading] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  useEffect(() => {
    if (!isOpen || !authed) return
    refreshData()
  }, [isOpen, authed])

  useEffect(() => {
    const init = {}
    SAREE_SHADES.forEach((s) => {
      init[s.code] = Number.isFinite(stockMap[s.code]) ? stockMap[s.code] : s.stock
    })
    setDraftStock(init)
  }, [stockMap, isOpen])

  const refreshData = async () => {
    setLoading(true)
    setAnalytics(readLocalAnalytics())
    let list = readLocalOrders()
    try {
      const [oRes, aRes, sRes] = await Promise.all([
        fetch('/api/orders?all=1'),
        fetch('/api/analytics'),
        fetch('/api/stock'),
      ])
      if (oRes.ok) {
        const data = await oRes.json()
        if (Array.isArray(data.orders) && data.orders.length > 0) {
          const map = new Map()
          ;[...data.orders, ...list].forEach((o) => map.set(o.order_ref, o))
          list = Array.from(map.values())
        }
      }
      if (aRes.ok) {
        const aData = await aRes.json()
        if (aData.summary && aData.configured) {
          setAnalytics((prev) => ({
            ...prev,
            pageViews: Math.max(prev.pageViews, aData.summary.pageViews || 0),
            productViews: Math.max(prev.productViews, aData.summary.productViews || 0),
            addToCart: Math.max(prev.addToCart, aData.summary.addToCart || 0),
            checkoutStart: Math.max(prev.checkoutStart, aData.summary.checkoutStart || 0),
            ordersPaid: Math.max(prev.ordersPaid, aData.summary.ordersPaid || 0),
          }))
          if (Array.isArray(aData.topSarees)) setCloudTopSarees(aData.topSarees)
          if (Array.isArray(aData.recentEvents)) setCloudRecent(aData.recentEvents)
        }
      }
      if (sRes.ok) {
        const sData = await sRes.json()
        if (sData.configured && sData.stockMap) {
          const merged = {}
          SAREE_SHADES.forEach((s) => {
            merged[s.code] = Number.isFinite(sData.stockMap[s.code])
              ? sData.stockMap[s.code]
              : s.stock
          })
          setDraftStock(merged)
          onStockChange?.(sData.stockMap)
        }
      }
    } catch {
      // gracefully keep local state
    }
    setOrders(list)
    setLoading(false)
  }

  if (!isOpen) return null

  const flashNotice = (msg) => {
    setSavedNotice(msg)
    setTimeout(() => setSavedNotice(''), 2400)
  }

  const handleAuth = (e) => {
    e.preventDefault()
    if (password === DEFAULT_ADMIN_PASS) {
      setAuthed(true)
      setAuthError('')
    } else {
      setAuthError('Incorrect admin password.')
    }
  }

  const handleOrderField = (ref, field, value) => {
    setOrders((prev) => prev.map((o) => (o.order_ref === ref ? { ...o, [field]: value } : o)))
  }

  const handleSaveOrder = async (order) => {
    const patch = {
      status: order.status || 'Confirmed',
      courier_name: order.courier_name || '',
      tracking_id: order.tracking_id || '',
    }
    updateLocalOrder(order.order_ref, patch)
    try {
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_ref: order.order_ref, ...patch }),
      })
    } catch {
      // ignore if offline
    }
    flashNotice(`Saved tracking for ${order.order_ref}!`)
  }

  const handleSaveStock = async (code) => {
    const nextVal = Math.max(0, Math.floor(Number(draftStock[code]) || 0))
    onStockChange?.({ ...stockMap, [code]: nextVal })
    try {
      await fetch('/api/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, stock: nextVal }),
      })
      flashNotice(`Updated ${code} stock → ${nextVal}`)
    } catch {
      flashNotice(`Updated ${code} locally → ${nextVal}`)
    }
  }

  const localTop = Object.entries(analytics.sareeViews || {})
    .map(([code, v]) => ({ code, name: v.name, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)

  const topSarees = cloudTopSarees.length > 0 ? cloudTopSarees : localTop
  const maxView = Math.max(1, ...topSarees.map((s) => s.count))
  const recentFeed = cloudRecent.length > 0 ? cloudRecent : analytics.events || []

  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/80 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-espresso px-5 py-4 text-ivory-pure sm:px-6">
          <div>
            <h2 className="font-brand text-lg font-bold tracking-[0.1em] text-zari-soft">
              RAMYA ADMIN
            </h2>
            <p className="text-[11px] text-ivory-sand/75">
              Live Analytics · Orders · Courier Tracking · Live Stock
            </p>
          </div>
          <div className="flex items-center gap-2">
            {authed && (
              <button
                onClick={refreshData}
                className="flex h-9 items-center gap-1.5 rounded-full border border-ivory/20 px-3 text-[11px] font-bold text-ivory-pure transition hover:border-zari-bright hover:text-zari-bright"
                title="Refresh live data"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-ivory/20 text-ivory-pure transition hover:bg-zari-bright hover:text-espresso-deep"
              aria-label="Close admin"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!authed ? (
          <form
            onSubmit={handleAuth}
            className="mx-auto flex w-full max-w-sm flex-col gap-3 p-8 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-soft text-emerald-silk">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="font-display text-2xl font-bold text-espresso">Admin Login</h3>
            <p className="text-xs text-espresso-muted">
              Enter your admin password to view live analytics, update stock, and dispatch orders.
            </p>
            {authError && (
              <p className="rounded-lg bg-red-50 py-1.5 text-xs font-semibold text-red-700">
                {authError}
              </p>
            )}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="rounded-full border border-espresso/20 bg-ivory-pure px-4 py-2.5 text-center text-sm outline-none focus:border-emerald-silk"
            />
            <button
              type="submit"
              className="rounded-full bg-emerald-silk py-3 text-sm font-bold text-ivory-pure hover:bg-emerald-deep"
            >
              Unlock Dashboard
            </button>
          </form>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-espresso/10 bg-ivory-warm px-5 py-3">
              {[
                { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
                { id: 'stock', label: 'Live Stock', icon: Layers },
              ].map((t) => {
                const Icon = t.icon
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                      tab === t.id
                        ? 'bg-emerald-silk text-ivory-pure shadow'
                        : 'bg-ivory-pure text-espresso-soft hover:text-espresso'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                )
              })}

              {savedNotice && (
                <span className="ml-auto rounded-full bg-emerald-soft px-3 py-1 text-xs font-bold text-emerald-silk">
                  {savedNotice}
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {tab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {[
                      { label: 'Page Views', val: analytics.pageViews, icon: Eye },
                      { label: 'Saree Views', val: analytics.productViews, icon: Layers },
                      { label: 'Added to Bag', val: analytics.addToCart, icon: ShoppingBag },
                      { label: 'Checkouts', val: analytics.checkoutStart, icon: Package },
                      { label: 'Paid Orders', val: analytics.ordersPaid, icon: CreditCard },
                    ].map((stat) => {
                      const Icon = stat.icon
                      return (
                        <div
                          key={stat.label}
                          className="rounded-2xl border border-zari/25 bg-ivory-pure p-3.5 shadow-sm"
                        >
                          <Icon className="h-4 w-4 text-emerald-silk" />
                          <p className="price-num mt-2 text-2xl font-extrabold text-espresso">
                            {stat.val}
                          </p>
                          <p className="text-[11px] font-medium text-espresso-muted">{stat.label}</p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-espresso/10 bg-ivory-pure p-5">
                      <h3 className="font-display text-xl font-bold text-espresso">
                        Top Viewed Sarees
                      </h3>
                      {topSarees.length === 0 ? (
                        <p className="mt-2 text-xs text-espresso-muted">
                          Browse or click any saree to start tracking product views live!
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {topSarees.map((s) => (
                            <div key={s.code}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span className="truncate pr-2">
                                  {s.code} — {s.name}
                                </span>
                                <span className="price-num shrink-0 text-emerald-silk">
                                  {s.count} views
                                </span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-ivory-warm">
                                <div
                                  className="h-full rounded-full bg-emerald-silk"
                                  style={{ width: `${Math.round((s.count / maxView) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-espresso/10 bg-ivory-pure p-5">
                      <h3 className="font-display text-xl font-bold text-espresso">
                        Recent Activity
                      </h3>
                      {recentFeed.length === 0 ? (
                        <p className="mt-2 text-xs text-espresso-muted">
                          Activity events will appear here as shoppers browse your site.
                        </p>
                      ) : (
                        <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1 text-xs">
                          {recentFeed.slice(0, 15).map((ev, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between gap-2 rounded-xl bg-ivory-warm/70 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-espresso">
                                  {EVENT_LABELS[ev.type] || ev.type}
                                </span>
                                {ev.saree_code && (
                                  <span className="ml-1.5 text-espresso-muted">
                                    ({ev.saree_code})
                                  </span>
                                )}
                              </div>
                              <span className="price-num shrink-0 text-[10px] text-espresso-muted">
                                {ev.ts
                                  ? new Date(ev.ts).toLocaleTimeString('en-IN', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <p className="py-10 text-center text-sm text-espresso-muted">
                      No orders recorded yet. Once a customer completes Razorpay checkout, their
                      order appears right here to assign DTDC / ST Courier / Professional Courier
                      tracking!
                    </p>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.order_ref}
                        className="rounded-2xl border border-zari/30 bg-ivory-pure p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-espresso/10 pb-3">
                          <div>
                            <p className="price-num font-bold text-espresso">{order.order_ref}</p>
                            <p className="text-xs font-semibold text-espresso-soft">
                              {order.customer_name} · {order.customer_phone}
                            </p>
                            <p className="text-[11px] text-espresso-muted">
                              {order.address}, {order.city}, {order.state} - {order.pincode}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="price-num text-base font-extrabold text-emerald-silk">
                              {formatINR(order.total || 0)}
                            </p>
                            {order.razorpay_payment_id && (
                              <p className="price-num text-[10px] text-espresso-muted">
                                {order.razorpay_payment_id}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                          <select
                            value={order.status || 'Confirmed'}
                            onChange={(e) =>
                              handleOrderField(order.order_ref, 'status', e.target.value)
                            }
                            className="rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <select
                            value={order.courier_name || ''}
                            onChange={(e) =>
                              handleOrderField(order.order_ref, 'courier_name', e.target.value)
                            }
                            className="rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
                          >
                            <option value="">Select Courier...</option>
                            {COURIERS.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>

                          <input
                            type="text"
                            value={order.tracking_id || ''}
                            onChange={(e) =>
                              handleOrderField(order.order_ref, 'tracking_id', e.target.value)
                            }
                            placeholder="Tracking / AWB Number"
                            className="price-num rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
                          />
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            onClick={() => handleSaveOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-bold text-ivory-pure hover:bg-emerald-silk"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save Courier Update
                          </button>
                          <a
                            href={buildCustomerTrackingWhatsApp(order)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-4 py-2 text-xs font-bold text-ivory-pure hover:bg-emerald-deep"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-zari-bright" />
                            Send Tracking to Customer WhatsApp
                          </a>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'stock' && (
                <div className="space-y-3">
                  <p className="text-xs text-espresso-muted">
                    Update stock counts below and tap <strong>Save</strong> — changes sync across
                    all customers&apos; phones via Supabase (set <strong>0</strong> to mark Sold
                    Out).
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {SAREE_SHADES.map((s) => {
                      const val = Number.isFinite(draftStock[s.code]) ? draftStock[s.code] : s.stock
                      return (
                        <div
                          key={s.id}
                          className="flex flex-col gap-2.5 rounded-2xl border border-espresso/10 bg-ivory-pure p-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={s.image}
                              alt={s.name}
                              className="h-14 w-12 rounded-lg object-cover"
                            />
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase text-zari-deep">
                                {s.code}
                              </p>
                              <p className="truncate font-display text-sm font-bold text-espresso">
                                {s.name}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-espresso/10 pt-2">
                            <div className="flex items-center gap-1 rounded-full border border-espresso/15 bg-ivory px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftStock((prev) => ({
                                    ...prev,
                                    [s.code]: Math.max(0, val - 1),
                                  }))
                                }
                                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso hover:text-ivory-pure"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={val}
                                onChange={(e) =>
                                  setDraftStock((prev) => ({
                                    ...prev,
                                    [s.code]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                                  }))
                                }
                                className="price-num w-10 bg-transparent text-center text-xs font-bold outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftStock((prev) => ({
                                    ...prev,
                                    [s.code]: val + 1,
                                  }))
                                }
                                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-espresso hover:text-ivory-pure"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSaveStock(s.code)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-silk px-3 py-1.5 text-[11px] font-bold text-ivory-pure hover:bg-emerald-deep"
                            >
                              <Save className="h-3 w-3" />
                              Save
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
