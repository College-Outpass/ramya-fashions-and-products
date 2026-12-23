/**
 * Lightweight storefront analytics & order persistence helper.
 * Works immediately via localStorage on the browser AND syncs automatically
 * to /api/track & /api/orders once Supabase env vars are added in Vercel.
 */

const ANALYTICS_KEY = 'rf_analytics_v1'
const ORDERS_KEY = 'rf_orders_v1'
const SESSION_KEY = 'rf_session_id'

function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

export function readLocalAnalytics() {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore
  }
  return {
    pageViews: 0,
    productViews: 0,
    addToCart: 0,
    checkoutStart: 0,
    ordersPaid: 0,
    sareeViews: {}, // { KBR-01: { name, count } }
    events: [],
  }
}

export function trackEvent(eventType, meta = {}) {
  try {
    const data = readLocalAnalytics()
    if (eventType === 'page_view') data.pageViews += 1
    if (eventType === 'product_view') {
      data.productViews += 1
      if (meta.code) {
        const prev = data.sareeViews[meta.code] || { name: meta.name || meta.code, count: 0 }
        data.sareeViews[meta.code] = { name: meta.name || prev.name, count: prev.count + 1 }
      }
    }
    if (eventType === 'add_to_cart') data.addToCart += 1
    if (eventType === 'checkout_start') data.checkoutStart += 1
    if (eventType === 'order_paid') data.ordersPaid += 1

    data.events = [
      {
        type: eventType,
        saree_code: meta.code || '',
        saree_name: meta.name || '',
        ts: new Date().toISOString(),
      },
      ...(data.events || []).slice(0, 49),
    ]
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data))

    // Best-effort cloud sync (silently ignored if Supabase isn't configured yet)
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: eventType,
        saree_code: meta.code || null,
        saree_name: meta.name || null,
        session_id: getSessionId(),
      }),
    }).catch(() => {})
  } catch {
    // ignore storage errors
  }
}

export function readLocalOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function saveLocalOrder(order) {
  try {
    const existing = readLocalOrders()
    const next = [order, ...existing.filter((o) => o.order_ref !== order.order_ref)]
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
}

export function updateLocalOrder(orderRef, patch) {
  try {
    const next = readLocalOrders().map((o) =>
      o.order_ref === orderRef ? { ...o, ...patch } : o
    )
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}
