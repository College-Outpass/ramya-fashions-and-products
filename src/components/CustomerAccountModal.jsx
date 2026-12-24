import { useState, useEffect } from 'react'
import {
  X,
  User,
  MapPin,
  PackageSearch,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  MessageCircle,
  LogOut,
  Save,
  Mail,
  Lock,
} from 'lucide-react'
import { STORE_CONFIG, formatINR, buildWhatsAppUrl } from '../data/sarees'
import { ORDER_STATUSES, getCourierByName } from '../data/couriers'
import { readLocalOrders } from '../utils/analytics'
import { supabase, isSupabaseConfigured } from '../utils/supabaseClient'

const USERS_KEY = 'rf_users_v1'
const ACTIVE_USER_KEY = 'rf_active_user_v1'

export function getActiveCustomer() {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users))
  } catch {
    // ignore
  }
}

export default function CustomerAccountModal({ isOpen, onClose, initialTab = 'orders', onAuthChange }) {
  const [user, setUser] = useState(getActiveCustomer)
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [tab, setTab] = useState(initialTab) // 'orders' | 'address'
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [addressForm, setAddressForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copiedId, setCopiedId] = useState('')
  const [guestQuery, setGuestQuery] = useState('')

  useEffect(() => {
    if (!isOpen) return
    const active = getActiveCustomer()
    setUser(active)
    setTab(initialTab)
    setError('')
    setNotice('')
    if (active) {
      setAddressForm(
        active.savedAddress || {
          name: active.name || '',
          phone: active.phone || '',
          address: '',
          city: '',
          state: '',
          pincode: '',
        }
      )
      const lookups = []
      if (active.lastQuery) lookups.push(active.lastQuery)
      if (active.phone && /^\d{10}$/.test(String(active.phone).replace(/\D/g, ''))) {
        lookups.push(String(active.phone).replace(/\D/g, '').slice(-10))
      }
      if (active.email && active.email !== 'guest@ramya' && active.email.includes('@')) {
        lookups.push(active.email.trim().toLowerCase())
      }
      loadOrdersForMultiple(lookups)
    }
  }, [isOpen, initialTab])

  const loadOrdersForMultiple = async (queries = []) => {
    const unique = Array.from(new Set(queries.map((q) => String(q || '').trim()).filter(Boolean)))
    if (unique.length === 0) {
      setOrders([])
      return
    }
    setLoadingOrders(true)
    setError('')
    const localAll = readLocalOrders()
    const map = new Map()

    // Always include matching local orders from this browser
    unique.forEach((clean) => {
      const isRef = /^RF-/i.test(clean)
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
      const digits = clean.replace(/\D/g, '').slice(-10)
      localAll.forEach((o) => {
        const matchRef = isRef && String(o.order_ref || '').toLowerCase() === clean.toLowerCase()
        const matchEmail =
          isEmail && String(o.customer_email || '').trim().toLowerCase() === clean.toLowerCase()
        const matchPhone =
          !isRef &&
          !isEmail &&
          digits.length === 10 &&
          String(o.customer_phone || '').replace(/\D/g, '').endsWith(digits)
        if (matchRef || matchEmail || matchPhone) {
          map.set(o.order_ref, o)
        }
      })
    })

    // Query Supabase cloud via /api/orders for each identifier (Order ID / Phone / Email)
    await Promise.all(
      unique.map(async (clean) => {
        try {
          const res = await fetch(`/api/orders?query=${encodeURIComponent(clean)}`)
          if (res.ok) {
            const data = await res.json()
            if (Array.isArray(data.orders)) {
              data.orders.forEach((o) => map.set(o.order_ref, o))
            }
          }
        } catch {
          // stay gracefully on local orders
        }
      })
    )

    const merged = Array.from(map.values()).sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    )
    setOrders(merged)
    setLoadingOrders(false)
  }

  const loadOrdersFor = async (query) => {
    await loadOrdersForMultiple([query])
  }

  if (!isOpen) return null

  const persistActiveUser = (u) => {
    setUser(u)
    try {
      if (u) localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(u))
      else localStorage.removeItem(ACTIVE_USER_KEY)
    } catch {
      // ignore
    }
    onAuthChange?.(u)
  }

  const handleAuthSubmit = (e) => {
    e.preventDefault()
    setError('')
    const email = authForm.email.trim().toLowerCase()
    if (!email || !email.includes('@')) return setError('Please enter a valid email / Gmail address.')
    if (!authForm.password || authForm.password.length < 4) {
      return setError('Password must be at least 4 characters.')
    }

    const users = readUsers()

    if (mode === 'signup') {
      if (!authForm.name.trim()) return setError('Please enter your full name.')
      const phone = authForm.phone.replace(/\D/g, '').slice(-10)
      if (phone.length !== 10) return setError('Please enter a valid 10-digit mobile number.')
      if (users[email]) return setError('An account with this email already exists. Please Sign In.')

      const newUser = {
        name: authForm.name.trim(),
        email,
        phone,
        password: authForm.password,
        savedAddress: {
          name: authForm.name.trim(),
          phone,
          address: '',
          city: '',
          state: '',
          pincode: '',
        },
      }
      users[email] = newUser
      saveUsers(users)
      persistActiveUser(newUser)
      setAddressForm(newUser.savedAddress)
      loadOrdersForMultiple([phone, email])
      setNotice('Account created! Save your delivery address for faster checkout.')
      setTab('address')
      return
    }

    // Login
    const existing = users[email]
    if (!existing || existing.password !== authForm.password) {
      return setError('Invalid email or password. New here? Tap Create Account.')
    }
    persistActiveUser(existing)
    setAddressForm(
      existing.savedAddress || {
        name: existing.name || '',
        phone: existing.phone || '',
        address: '',
        city: '',
        state: '',
        pincode: '',
      }
    )
    loadOrdersForMultiple([existing.phone, existing.email])
  }

  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return setError(
        'Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel Environment Variables to activate Google Sign-In.'
      )
    }
    setError('')
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}`,
      },
    })
    if (oauthErr) {
      setError(oauthErr.message || 'Could not start Google Sign-In.')
    }
  }

  const handleSaveAddress = (e) => {
    e.preventDefault()
    if (!user) return
    const cleanPhone = addressForm.phone.replace(/\D/g, '').slice(-10)
    if (!addressForm.name.trim()) return setError('Please enter recipient name.')
    if (cleanPhone.length !== 10) return setError('Please enter a valid 10-digit mobile number.')
    if (addressForm.address.trim().length < 6) return setError('Please enter full address.')
    if (!addressForm.city.trim() || !addressForm.state.trim()) return setError('Enter city and state.')
    if (!/^\d{6}$/.test(addressForm.pincode.trim())) return setError('Enter a 6-digit pincode.')

    setError('')
    const updatedUser = {
      ...user,
      phone: cleanPhone,
      savedAddress: { ...addressForm, phone: cleanPhone },
    }
    const users = readUsers()
    users[user.email] = updatedUser
    saveUsers(users)
    persistActiveUser(updatedUser)
    setNotice('Address saved! It will auto-fill at Razorpay Checkout.')
    setTimeout(() => setNotice(''), 2500)
  }

  const handleLogout = async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut()
      } catch {
        // ignore
      }
    }
    persistActiveUser(null)
    setOrders([])
    setNotice('')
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

  const handleGuestTrack = (e) => {
    e?.preventDefault()
    const q = guestQuery.trim()
    if (!q) {
      setError('Enter your Order ID (e.g. RF-...), 10-digit mobile number, or checkout email.')
      return
    }
    const isRef = /^RF-/i.test(q)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)
    const digits = !isRef && !isEmail ? q.replace(/\D/g, '').slice(-10) : ''
    if (!isRef && !isEmail && digits.length !== 10) {
      setError('Enter a valid Order ID (RF-...), 10-digit mobile number, or email address.')
      return
    }
    setError('')
    const normalized = isRef ? q.toUpperCase() : isEmail ? q.toLowerCase() : digits
    loadOrdersFor(normalized)
    if (!user) {
      persistActiveUser({
        name: 'Guest',
        email: isEmail ? normalized : 'guest@ramya',
        phone: digits,
        lastQuery: normalized,
      })
    }
    setTab('orders')
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <User className="h-5 w-5 text-emerald-silk" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
                {user ? `Hi, ${user.name.split(' ')[0]}` : mode === 'login' ? 'Sign In' : 'Create Account'}
              </h2>
              <p className="mt-1 text-[11px] font-medium text-espresso-muted">
                {user ? user.email : 'Save your address & track orders anytime'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {user && (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-full border border-espresso/15 px-3 py-1.5 text-[11px] font-bold text-espresso-soft hover:bg-ivory-warm"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
              aria-label="Close account"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 rounded-xl border border-emerald-silk/30 bg-emerald-soft px-3.5 py-2.5 text-xs font-bold text-emerald-silk">
              {notice}
            </div>
          )}

          {!user ? (
            <div className="mx-auto max-w-md space-y-4">
              {/* Guest Order Tracking FIRST — No Login Required! */}
              <form
                onSubmit={handleGuestTrack}
                className="rounded-2xl border-2 border-emerald-silk/35 bg-emerald-soft/60 p-4 shadow-sm"
              >
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-silk">
                  Track Order Without Login
                </p>
                <p className="mt-0.5 text-[11px] text-espresso-muted">
                  Enter your <strong>Order ID (RF-...)</strong>, <strong>10-digit phone</strong>, or{' '}
                  <strong>checkout email</strong> — no account needed!
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={guestQuery}
                    onChange={(e) => setGuestQuery(e.target.value)}
                    placeholder="RF-..., phone, or email"
                    className="price-num flex-1 rounded-full border border-espresso/20 bg-white px-3.5 py-2 text-xs outline-none focus:border-emerald-silk"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-full bg-emerald-silk px-5 py-2 text-xs font-bold text-ivory-pure shadow transition hover:bg-emerald-deep"
                  >
                    Track
                  </button>
                </div>
              </form>

              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-espresso-muted/70">
                <span className="h-px flex-1 bg-espresso/10" />
                or sign in for saved address
                <span className="h-px flex-1 bg-espresso/10" />
              </div>

              {/* Toggle Login / Sign Up */}
              <div className="grid grid-cols-2 rounded-full border border-espresso/12 bg-ivory-pure p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                  }}
                  className={`rounded-full py-2 text-xs font-bold transition ${
                    mode === 'login' ? 'bg-emerald-silk text-ivory-pure' : 'text-espresso-soft'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup')
                    setError('')
                  }}
                  className={`rounded-full py-2 text-xs font-bold transition ${
                    mode === 'signup' ? 'bg-emerald-silk text-ivory-pure' : 'text-espresso-soft'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Real 1-Click Google / Gmail Sign-In via Supabase Auth */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="flex w-full items-center justify-center gap-2.5 rounded-full border border-espresso/20 bg-white px-5 py-2.5 text-xs font-bold text-espresso shadow-sm transition hover:bg-ivory-warm"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-espresso-muted/70">
                <span className="h-px flex-1 bg-espresso/10" />
                or with email
                <span className="h-px flex-1 bg-espresso/10" />
              </div>

              {/* Clean working Email/Gmail + Password Auth Form */}
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <>
                    <input
                      type="text"
                      value={authForm.name}
                      onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-4 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={authForm.phone}
                      onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                      placeholder="10-digit Mobile / WhatsApp Number"
                      className="price-num w-full rounded-xl border border-espresso/15 bg-ivory-pure px-4 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                  </>
                )}

                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-espresso-muted" />
                  <input
                    type="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    placeholder="Email / Gmail address"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-silk"
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-espresso-muted" />
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="Password"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-silk"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-emerald-silk py-3 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep"
                >
                  {mode === 'login' ? 'Sign In' : 'Create My Account'}
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Dashboard Tabs */}
              <div className="flex gap-2 border-b border-espresso/10 pb-3">
                <button
                  onClick={() => setTab('orders')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    tab === 'orders'
                      ? 'bg-emerald-silk text-ivory-pure shadow'
                      : 'bg-ivory-pure text-espresso-soft'
                  }`}
                >
                  <PackageSearch className="h-3.5 w-3.5" />
                  My Orders ({orders.length})
                </button>
                <button
                  onClick={() => setTab('address')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    tab === 'address'
                      ? 'bg-emerald-silk text-ivory-pure shadow'
                      : 'bg-ivory-pure text-espresso-soft'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Saved Address
                </button>
              </div>

              {tab === 'orders' && (
                <>
                  {/* Always-visible lookup bar inside My Orders so any customer can search by ID, Phone or Email */}
                  <form
                    onSubmit={handleGuestTrack}
                    className="flex flex-wrap gap-2 rounded-2xl border border-zari/25 bg-ivory-warm/70 p-3"
                  >
                    <input
                      type="text"
                      value={guestQuery}
                      onChange={(e) => setGuestQuery(e.target.value)}
                      placeholder="Find order by ID (RF-...), 10-digit phone, or email"
                      className="price-num min-w-[200px] flex-1 rounded-full border border-espresso/15 bg-white px-3.5 py-1.5 text-xs outline-none focus:border-emerald-silk"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-espresso px-4 py-1.5 text-xs font-bold text-ivory-pure hover:bg-emerald-silk"
                    >
                      Search Order
                    </button>
                  </form>

                  {loadingOrders ? (
                    <p className="py-10 text-center text-sm text-espresso-muted">
                      Loading your orders...
                    </p>
                  ) : orders.length === 0 ? (
                    <div className="space-y-3 py-8 text-center">
                      <p className="font-display text-2xl font-bold text-espresso">
                        No orders yet
                      </p>
                      <p className="text-xs text-espresso-muted">
                        Your completed Razorpay orders &amp; courier tracking (DTDC / ST Courier /
                        Professional Courier) will appear right here.
                      </p>
                      <a
                        href={buildWhatsAppUrl(
                          `Hi ${STORE_CONFIG.brandName}! Please share tracking details for my order (${user.phone || user.email}).`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure"
                      >
                        <MessageCircle className="h-4 w-4 text-zari-bright" />
                        Ask Tracking on WhatsApp
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((order) => {
                        const statusIdx = Math.max(
                          0,
                          ORDER_STATUSES.indexOf(order.status || 'Confirmed')
                        )
                        const courier = getCourierByName(order.courier_name)
                        const handleGuestTrack = (e) => {
    e?.preventDefault()
    const q = guestQuery.trim()
    if (!q) {
      setError('Enter your Order ID (e.g. RF-...), 10-digit mobile number, or checkout email.')
      return
    }
    const isRef = /^RF-/i.test(q)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)
    const digits = !isRef && !isEmail ? q.replace(/\D/g, '').slice(-10) : ''
    if (!isRef && !isEmail && digits.length !== 10) {
      setError('Enter a valid Order ID (RF-...), 10-digit mobile number, or email address.')
      return
    }
    setError('')
    const normalized = isRef ? q.toUpperCase() : isEmail ? q.toLowerCase() : digits
    loadOrdersFor(normalized)
    if (!user) {
      persistActiveUser({
        name: 'Guest',
        email: isEmail ? normalized : 'guest@ramya',
        phone: digits,
        lastQuery: normalized,
      })
    }
    setTab('orders')
  }

  return (
                          <div
                            key={order.order_ref}
                            className="rounded-2xl border border-zari/30 bg-ivory-pure p-4 shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-espresso/10 pb-2.5">
                              <span className="price-num text-sm font-extrabold text-espresso">
                                {order.order_ref}
                              </span>
                              <span className="rounded-full bg-emerald-soft px-3 py-0.5 text-[11px] font-bold text-emerald-silk">
                                {order.status || 'Confirmed'}
                              </span>
                            </div>

                            <div className="my-3.5 grid grid-cols-4 gap-1 text-center">
                              {ORDER_STATUSES.map((st, idx) => {
                                const done = idx <= statusIdx
                                const handleGuestTrack = (e) => {
    e?.preventDefault()
    const q = guestQuery.trim()
    if (!q) {
      setError('Enter your Order ID (e.g. RF-...), 10-digit mobile number, or checkout email.')
      return
    }
    const isRef = /^RF-/i.test(q)
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)
    const digits = !isRef && !isEmail ? q.replace(/\D/g, '').slice(-10) : ''
    if (!isRef && !isEmail && digits.length !== 10) {
      setError('Enter a valid Order ID (RF-...), 10-digit mobile number, or email address.')
      return
    }
    setError('')
    const normalized = isRef ? q.toUpperCase() : isEmail ? q.toLowerCase() : digits
    loadOrdersFor(normalized)
    if (!user) {
      persistActiveUser({
        name: 'Guest',
        email: isEmail ? normalized : 'guest@ramya',
        phone: digits,
        lastQuery: normalized,
      })
    }
    setTab('orders')
  }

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
                                    <span className="text-[10px] font-semibold">{st}</span>
                                  </div>
                                )
                              })}
                            </div>

                            {order.tracking_id ? (
                              <div className="rounded-xl border border-zari/35 bg-ivory-warm/70 p-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-espresso">
                                    {order.courier_name || 'Courier'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="price-num rounded-lg bg-ivory-pure px-2.5 py-1 font-bold">
                                      {order.tracking_id}
                                    </span>
                                    <button
                                      onClick={() => handleCopy(order.tracking_id)}
                                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-espresso text-ivory-pure"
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
                                    className="mt-2 inline-flex items-center gap-1 font-bold text-emerald-silk underline"
                                  >
                                    Track on {courier.name}
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <p className="text-[11px] text-espresso-muted">
                                Tracking ID will appear once dispatched (5–7 working days).
                              </p>
                            )}

                            <p className="price-num mt-2.5 text-right text-xs font-bold text-espresso">
                              Total: {formatINR(order.total || 0)}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </>
              )}

              {tab === 'address' && (
                <form onSubmit={handleSaveAddress} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={addressForm.name}
                      onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                      placeholder="Full Name"
                      className="rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                      placeholder="10-digit Mobile"
                      className="price-num rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={addressForm.address}
                    onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                    placeholder="House no., street, landmark, area"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      placeholder="City"
                      className="rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                    <input
                      type="text"
                      value={addressForm.state}
                      onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                      placeholder="State"
                      className="rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={addressForm.pincode}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, pincode: e.target.value.replace(/\D/g, '') })
                      }
                      placeholder="Pincode"
                      className="price-num rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none focus:border-emerald-silk"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk py-3 text-sm font-bold text-ivory-pure hover:bg-emerald-deep"
                  >
                    <Save className="h-4 w-4 text-zari-bright" />
                    Save Delivery Address
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
