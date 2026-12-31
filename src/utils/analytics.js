/**
 * Rich storefront analytics helper:
 * Captures Traffic Source (Instagram/WhatsApp/Google/Direct), Device/OS,
 * and logged-in Customer Name — stored locally AND synced to /api/analytics (Supabase).
 * Server (/api/analytics) also enriches each event with Vercel Geo City/State automatically!
 */

const ANALYTICS_KEY = 'rf_analytics_v2'
const ORDERS_KEY = 'rf_orders_v1'
const SESSION_KEY = 'rf_session_id'
const ACTIVE_USER_KEY = 'rf_active_user_v1'
const OWNER_IGNORE_KEY = 'rf_ignore_analytics_v1'

export function isOwnerIgnored() {
  try {
    return localStorage.getItem(OWNER_IGNORE_KEY) === '1'
  } catch {
    return false
  }
}

export function setOwnerIgnored(ignore = true) {
  try {
    if (ignore) localStorage.setItem(OWNER_IGNORE_KEY, '1')
    else localStorage.removeItem(OWNER_IGNORE_KEY)
  } catch {
    // ignore
  }
}

function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = `s_${Math.random().toString(36).slice(2, 8)}`
      sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return 'guest'
  }
}

function detectSource() {
  try {
    const params = new URLSearchParams(window.location.search)
    const utm = (params.get('utm_source') || '').toLowerCase()
    const medium = (params.get('utm_medium') || '').toLowerCase()
    const hasGoogleAd =
      params.has('gclid') ||
      params.has('gbraid') ||
      params.has('wbraid') ||
      (utm.includes('google') && /cpc|ppc|paid|ad|shopping/.test(medium))
    const hasMetaAd =
      (utm.includes('fb') || utm.includes('facebook') || utm.includes('insta') || utm.includes('meta') || params.has('fbclid')) &&
      /cpc|ppc|paid|ad/.test(medium)
    const ref = (document.referrer || '').toLowerCase()
    if (hasGoogleAd) return 'Google Ads'
    if (hasMetaAd) return 'Meta Ads'
    if (utm.includes('insta') || ref.includes('instagram.com') || ref.includes('l.instagram')) return 'Instagram'
    if (utm.includes('wa') || utm.includes('whatsapp') || ref.includes('whatsapp')) return 'WhatsApp'
    if (utm.includes('fb') || utm.includes('facebook') || ref.includes('facebook.com')) return 'Facebook'
    if (utm.includes('google') || ref.includes('google.')) return 'Google'
    if (utm.includes('youtube') || ref.includes('youtube.com')) return 'YouTube'
    if (ref && !ref.includes(window.location.hostname)) {
      try {
        return new URL(ref).hostname.replace('www.', '')
      } catch {
        return 'Referral'
      }
    }
    return 'Direct'
  } catch {
    return 'Direct'
  }
}

function detectDevice() {
  try {
    const ua = navigator.userAgent || ''
    if (/iPhone|iPad|iPod/i.test(ua)) return 'Mobile · iPhone'
    if (/Android/i.test(ua)) return 'Mobile · Android'
    if (/Windows/i.test(ua)) return 'Desktop · Windows'
    if (/Mac/i.test(ua)) return 'Desktop · Mac'
    return 'Other'
  } catch {
    return 'Unknown'
  }
}

function getActorName() {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY)
    if (!raw) return 'Guest'
    const u = JSON.parse(raw)
    return u?.name ? u.name.split(' ')[0] : u?.email || 'Guest'
  } catch {
    return 'Guest'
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
    sareeViews: {},
    sources: {},
    devices: {},
    events: [],
  }
}

export function clearLocalAnalytics() {
  try {
    localStorage.removeItem(ANALYTICS_KEY)
  } catch {
    // ignore
  }
}

export function trackEvent(eventType, meta = {}) {
  try {
    // Never count the store owner's own visits (except real completed paid orders)
    if (eventType !== 'order_paid' && isOwnerIgnored()) {
      return
    }
    // Don't count admin's own visits to /admin or #admin
    if (
      eventType === 'page_view' &&
      (window.location.pathname === '/admin' || window.location.hash === '#admin')
    ) {
      return
    }
    const source = detectSource()
    const device = detectDevice()
    // Ignore automated headless/Linux crawler page views (keep real orders)
    if (eventType === 'page_view' && (device === 'Other' || device === 'Unknown')) {
      return
    }
    const actor = getActorName()
    const sid = getSessionId()

    const data = readLocalAnalytics()
    if (eventType === 'page_view') {
      data.pageViews += 1
      data.sources[source] = (data.sources[source] || 0) + 1
      data.devices[device] = (data.devices[device] || 0) + 1
    }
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
        source,
        device,
        actor,
        city: 'This device',
        ts: new Date().toISOString(),
      },
      ...(data.events || []).slice(0, 49),
    ]
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(data))

    // Encode rich context cleanly into session_id so no SQL migration is needed!
    // Format: sid|actor|source|device
    const packedSession = `${sid}|${actor}|${source}|${device}`

    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: eventType,
        saree_code: meta.code || null,
        saree_name: meta.name || null,
        session_id: packedSession,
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

export function deleteLocalOrder(orderRef) {
  try {
    const next = readLocalOrders().filter((o) => o.order_ref !== orderRef)
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
    return next
  } catch {
    return []
  }
}
