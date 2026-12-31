import { useState, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import {
  ArrowLeft,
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
  Download,
  Upload,
  FileSpreadsheet,
  Globe,
  Smartphone,
  MapPin,
  Users,
  Trash2,
  TrendingUp,
  ExternalLink,
  Search,
  Star,
  Copy,
  Check,
  EyeOff,
  Share2,
} from 'lucide-react'
import AdminFinanceTab from './AdminFinanceTab'
import AdminSocialTab from './AdminSocialTab'
import { COLLECTIONS, SAREE_SHADES, formatINR, getSareePrice } from '../data/sarees'
import {
  COURIERS,
  ORDER_STATUSES,
  buildCustomerTrackingWhatsApp,
  getCourierTrackingUrl,
} from '../data/couriers'
import {
  readLocalAnalytics,
  clearLocalAnalytics,
  readLocalOrders,
  updateLocalOrder,
  deleteLocalOrder,
  isOwnerIgnored,
  setOwnerIgnored,
} from '../utils/analytics'

const DEFAULT_ADMIN_PASS = import.meta.env.VITE_ADMIN_PASSWORD || 'ramya2026'
const ADMIN_SESSION_KEY = 'rf_admin_key_session_v1'
const REVIEW_SHARE_URL = 'https://www.ramyafashionsandproducts.in/review'

const EVENT_LABELS = {
  page_view: 'Visited website',
  product_view: 'Viewed saree',
  add_to_cart: 'Added to Bag',
  checkout_start: 'Opened Razorpay checkout',
  order_paid: 'Completed payment',
}

export default function AdminDashboardModal({ isOpen, onClose, stockMap = {}, onStockChange }) {
  const [adminKey, setAdminKey] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) || ''
    } catch {
      return ''
    }
  })
  const [authed, setAuthed] = useState(false)
  const [apiProtected, setApiProtected] = useState(null) // true | false | null
  const [authLoading, setAuthLoading] = useState(false)
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState('analytics') // 'analytics' | 'orders' | 'stock'
  const [analytics, setAnalytics] = useState(readLocalAnalytics())
  const [cloudTopSarees, setCloudTopSarees] = useState([])
  const [cloudSources, setCloudSources] = useState([])
  const [cloudDevices, setCloudDevices] = useState([])
  const [cloudCities, setCloudCities] = useState([])
  const [cloudDailyViews, setCloudDailyViews] = useState([])
  const [uniqueVisitors, setUniqueVisitors] = useState(0)
  const [cloudRecent, setCloudRecent] = useState([])
  const [orders, setOrders] = useState([])
  const [leads, setLeads] = useState([])
  const [leadsTableMissing, setLeadsTableMissing] = useState(false)
  const [leadsFilter, setLeadsFilter] = useState('unpaid') // 'unpaid' | 'all' | 'paid'
  const [reviewsList, setReviewsList] = useState([])
  const [reviewLinkCopied, setReviewLinkCopied] = useState(false)
  const [draftStock, setDraftStock] = useState({})
  const [loading, setLoading] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')
  const [ownerHidden, setOwnerHidden] = useState(() => isOwnerIgnored())
  const [bulkStatus, setBulkStatus] = useState('')
  const [stockCategory, setStockCategory] = useState('all')
  const [stockSearch, setStockSearch] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!isOpen || !authed) return
    setOwnerIgnored(true)
    setOwnerHidden(true)
    refreshData()
  }, [isOpen, authed])

  useEffect(() => {
    const init = {}
    SAREE_SHADES.forEach((s) => {
      init[s.code] = Number.isFinite(stockMap[s.code]) ? stockMap[s.code] : s.stock
    })
    setDraftStock(init)
  }, [stockMap, isOpen])

  const adminHeaders = (keyOverride, includeJson = false) => {
    const key = keyOverride !== undefined ? keyOverride : adminKey
    const h = {}
    if (includeJson) h['Content-Type'] = 'application/json'
    if (key) h['x-admin-key'] = key
    return h
  }

  // Silently restore admin session in same browser tab if already verified
  useEffect(() => {
    if (!isOpen || authed || !adminKey) return
    let cancelled = false
    fetch('/api/admin-settings?verify=1', { headers: adminHeaders(adminKey) })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok) return
        setApiProtected(Boolean(data.protected))
        if (data.protected || adminKey === DEFAULT_ADMIN_PASS) {
          setAuthed(true)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isOpen])

  const refreshData = async (keyOverride) => {
    setLoading(true)
    setAnalytics(readLocalAnalytics())
    let list = readLocalOrders()
    const authHeaders = adminHeaders(keyOverride)
    try {
      const [oRes, aRes, sRes, rRes, lRes] = await Promise.all([
        fetch('/api/orders?all=1', { headers: authHeaders }),
        fetch('/api/analytics', { headers: authHeaders }),
        fetch('/api/stock'),
        fetch('/api/reviews?all=1', { headers: authHeaders }).catch(() => null),
        fetch('/api/checkout-leads', { headers: authHeaders }).catch(() => null),
      ])
      if (oRes.status === 401 || aRes.status === 401) {
        setAuthed(false)
        setAuthError('Session expired. Please sign in again.')
        setLoading(false)
        return
      }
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
          if (Array.isArray(aData.sources)) setCloudSources(aData.sources)
          if (Array.isArray(aData.devices)) setCloudDevices(aData.devices)
          if (Array.isArray(aData.cities)) setCloudCities(aData.cities)
          if (Array.isArray(aData.dailyViews)) setCloudDailyViews(aData.dailyViews)
          if (Number.isFinite(aData.summary.uniqueVisitors)) {
            setUniqueVisitors(aData.summary.uniqueVisitors)
          }
          if (Array.isArray(aData.recentEvents)) setCloudRecent(aData.recentEvents)
        }
      } else {
        const errData = await aRes.json().catch(() => ({}))
        flashNotice(`Supabase error: ${errData.error || aRes.status}`)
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
      if (rRes && rRes.ok) {
        const rData = await rRes.json().catch(() => null)
        if (Array.isArray(rData?.reviews)) {
          setReviewsList(rData.reviews)
        }
      }
      if (lRes && lRes.ok) {
        const lData = await lRes.json().catch(() => null)
        setLeadsTableMissing(Boolean(lData?.tableMissing))
        if (Array.isArray(lData?.leads)) {
          setLeads(lData.leads)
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
    setTimeout(() => setSavedNotice(''), 3000)
  }

  const handleCopyReviewLink = async () => {
    try {
      await navigator.clipboard.writeText(REVIEW_SHARE_URL)
      setReviewLinkCopied(true)
      flashNotice('Review link copied!')
      setTimeout(() => setReviewLinkCopied(false), 2500)
    } catch {
      flashNotice(REVIEW_SHARE_URL)
    }
  }

  const handleToggleReview = async (rev) => {
    const nextApproved = rev.approved === false
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: adminHeaders(undefined, true),
        body: JSON.stringify({ id: rev.id, approved: nextApproved }),
      })
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        flashNotice(err.error || 'Could not update review')
        return
      }
      setReviewsList((prev) =>
        prev.map((item) => (item.id === rev.id ? { ...item, approved: nextApproved } : item))
      )
      flashNotice(nextApproved ? 'Review is now live on storefront' : 'Review hidden from storefront')
    } catch {
      flashNotice('Network error updating review')
    }
  }

  const handleDeleteReview = async (id) => {
    if (!window.confirm('Delete this customer review permanently?')) return
    try {
      const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: adminHeaders(),
      })
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        flashNotice(err.error || 'Could not delete review')
        return
      }
      setReviewsList((prev) => prev.filter((item) => item.id !== id))
      flashNotice('Review deleted')
    } catch {
      flashNotice('Network error deleting review')
    }
  }

  const handleDeleteLead = async (lead) => {
    const ok = window.confirm(`Remove checkout lead for ${lead.customer_name} (${lead.order_ref})?`)
    if (!ok) return
    try {
      const res = await fetch(
        `/api/checkout-leads?order_ref=${encodeURIComponent(lead.order_ref)}`,
        { method: 'DELETE', headers: adminHeaders() }
      )
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        flashNotice(err.error || 'Could not delete lead')
        return
      }
      setLeads((prev) => prev.filter((item) => item.order_ref !== lead.order_ref))
      flashNotice('Checkout lead removed')
    } catch {
      flashNotice('Network error deleting lead')
    }
  }

  const buildLeadFollowUpWhatsApp = (lead) => {
    const digits = String(lead.customer_phone || '').replace(/\D/g, '').slice(-10)
    const itemsText = Array.isArray(lead.items)
      ? lead.items.map((it) => `${it.name} (${it.code}) × ${it.qty}`).join(', ')
      : ''
    const msg = [
      `Hi ${lead.customer_name || 'there'}!`,
      `This is Ramya Fashions and Products. We noticed you started checking out${itemsText ? ` for ${itemsText}` : ''} (Total: ${formatINR(lead.total || 0)}, Ref: ${lead.order_ref}).`,
      `Let us know if you faced any issue with payment or have any questions — we're happy to help!`,
    ].join('\n\n')
    return `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`
  }

  const unpaidLeadsCount = leads.filter((l) => l.status !== 'paid').length
  const filteredLeads = leads.filter((l) => {
    if (leadsFilter === 'unpaid') return l.status !== 'paid'
    if (leadsFilter === 'paid') return l.status === 'paid'
    return true
  })

  const LEAD_STATUS_META = {
    ready_to_pay: {
      label: 'Ready to Pay',
      className: 'bg-amber-100 text-amber-900',
    },
    razorpay_opened: {
      label: 'Opened Razorpay',
      className: 'bg-blue-100 text-blue-900',
    },
    dismissed: {
      label: 'Closed Payment',
      className: 'bg-orange-100 text-orange-900',
    },
    failed: {
      label: 'Payment Failed',
      className: 'bg-red-100 text-red-800',
    },
    paid: {
      label: 'Paid',
      className: 'bg-emerald-soft text-emerald-silk',
    },
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    const entered = password.trim()
    if (!entered) {
      setAuthError('Please enter your admin password.')
      return
    }
    setAuthLoading(true)
    setAuthError('')
    try {
      const res = await fetch('/api/admin-settings?verify=1', {
        headers: { 'x-admin-key': entered },
      })
      if (res.status === 401) {
        setApiProtected(true)
        setAuthError('Incorrect admin password.')
        setAuthLoading(false)
        return
      }
      const data = await res.json().catch(() => ({}))
      if (data?.protected === true && data?.ok === true) {
        setApiProtected(true)
        setAdminKey(entered)
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, entered)
        } catch {
          // ignore
        }
        setAuthed(true)
        setPassword('')
        setAuthLoading(false)
        return
      }
      // Fallback before ADMIN_SECRET is configured in Vercel
      setApiProtected(false)
      if (entered === DEFAULT_ADMIN_PASS) {
        setAdminKey(entered)
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, entered)
        } catch {
          // ignore
        }
        setAuthed(true)
        setPassword('')
      } else {
        setAuthError('Incorrect admin password.')
      }
    } catch {
      // Offline / dev fallback
      if (entered === DEFAULT_ADMIN_PASS) {
        setAdminKey(entered)
        setAuthed(true)
        setPassword('')
      } else {
        setAuthError('Incorrect admin password.')
      }
    } finally {
      setAuthLoading(false)
    }
  }

  const handleSignOut = () => {
    setAuthed(false)
    setAdminKey('')
    setPassword('')
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // ignore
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
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: adminHeaders(undefined, true),
        body: JSON.stringify({ order_ref: order.order_ref, ...patch }),
      })
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
    } catch {
      // ignore if offline
    }

    // Automatically send shipping / tracking email if customer email is on file
    let emailNote = ''
    if (order.customer_email) {
      try {
        const res = await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'shipping_update',
            order: { ...order, ...patch },
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (data?.sent) emailNote = ' & email sent!'
        else if (data?.configured === false) emailNote = ' (add RESEND_API_KEY for emails)'
      } catch {
        // ignore email network error so save still succeeds
      }
    }
    flashNotice(`Saved tracking for ${order.order_ref}${emailNote || '!'}`)
  }

  const handleDeleteOrder = async (order) => {
    const ok = window.confirm(
      `Delete order ${order.order_ref} (${order.customer_name}) permanently? Use this to remove test orders.`
    )
    if (!ok) return
    try {
      const res = await fetch(
        `/api/orders?order_ref=${encodeURIComponent(order.order_ref)}`,
        {
          method: 'DELETE',
          headers: adminHeaders(),
        }
      )
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
      if (!res.ok) {
        flashNotice(`Could not delete ${order.order_ref} from cloud.`)
        return
      }
    } catch {
      // fallback to local removal if offline
    }
    deleteLocalOrder(order.order_ref)
    setOrders((prev) => prev.filter((o) => o.order_ref !== order.order_ref))
    flashNotice(`Deleted order ${order.order_ref}!`)
  }

  const handleSaveStock = async (code) => {
    const nextVal = Math.max(0, Math.floor(Number(draftStock[code]) || 0))
    onStockChange?.({ ...stockMap, [code]: nextVal })
    try {
      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: adminHeaders(undefined, true),
        body: JSON.stringify({ code, stock: nextVal }),
      })
      if (res.status === 401) {
        flashNotice('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }
      flashNotice(`Updated ${code} stock → ${nextVal}`)
    } catch {
      flashNotice(`Updated ${code} locally → ${nextVal}`)
    }
  }

  // Download pre-filled Excel (.xlsx) stock template
  const handleDownloadTemplate = () => {
    const rows = SAREE_SHADES.map((s) => ({
      code: s.code,
      name: s.name,
      category: s.category || 'Soft Silk - Kubera',
      stock: Number.isFinite(draftStock[s.code]) ? draftStock[s.code] : s.stock,
      offer_price: getSareePrice(s),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    ws['!cols'] = [{ wch: 10 }, { wch: 32 }, { wch: 22 }, { wch: 10 }, { wch: 12 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Stock')
    XLSX.writeFile(wb, 'ramya-fashions-stock-template.xlsx')
  }

  // Upload Excel (.xlsx / .xls / .csv) and batch-update stock in Supabase
  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBulkStatus('Reading Excel file...')

    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })

      const updates = []
      rows.forEach((row) => {
        // Case-insensitive lookup for code & stock columns
        const keys = Object.keys(row)
        const codeKey = keys.find((k) => k.trim().toLowerCase() === 'code' || k.trim().toLowerCase() === 'sku')
        const stockKey = keys.find((k) => k.trim().toLowerCase() === 'stock' || k.trim().toLowerCase() === 'qty' || k.trim().toLowerCase() === 'quantity')
        if (!codeKey || !stockKey) return
        const code = String(row[codeKey]).trim().toUpperCase()
        const qty = Math.max(0, Math.floor(Number(row[stockKey])))
        if (code && Number.isFinite(qty)) {
          updates.push({ code, stock: qty })
        }
      })

      if (updates.length === 0) {
        setBulkStatus('No valid rows found. Make sure your sheet has "code" and "stock" columns.')
        e.target.value = ''
        return
      }

      // Apply immediately in UI
      const nextDraft = { ...draftStock }
      const nextMap = { ...stockMap }
      updates.forEach((u) => {
        nextDraft[u.code] = u.stock
        nextMap[u.code] = u.stock
      })
      setDraftStock(nextDraft)
      onStockChange?.(nextMap)

      // Batch save to Supabase cloud
      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: adminHeaders(undefined, true),
        body: JSON.stringify({ items: updates }),
      })
      if (res.status === 401) {
        setBulkStatus('Admin session expired — please sign in again.')
        setAuthed(false)
        return
      }

      setBulkStatus(`Updated ${updates.length} sarees from ${file.name}!`)
      flashNotice(`Bulk updated ${updates.length} items from Excel!`)
    } catch {
      setBulkStatus('Could not read file. Please upload a valid .xlsx or .csv file.')
    } finally {
      e.target.value = ''
    }
  }

  const handleClearAnalytics = async () => {
    const ok = window.confirm(
      'Reset ALL analytics views & activity history (including cloud Supabase data) to 0? Orders and stock will NOT be affected.'
    )
    if (!ok) return

    clearLocalAnalytics()
    setAnalytics(readLocalAnalytics())
    setCloudTopSarees([])
    setCloudSources([])
    setCloudDevices([])
    setCloudCities([])
    setCloudDailyViews([])
    setCloudRecent([])
    setUniqueVisitors(0)

    try {
      await fetch('/api/analytics', { method: 'DELETE', headers: adminHeaders() })
      flashNotice('Analytics reset to 0!')
    } catch {
      flashNotice('Local analytics reset to 0!')
    }
  }

  const localTop = Object.entries(analytics.sareeViews || {})
    .map(([code, v]) => ({ code, name: v.name, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  const localSources = Object.entries(analytics.sources || {})
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
  const localDevices = Object.entries(analytics.devices || {})
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)

  const sourcesList = cloudSources.length > 0 ? cloudSources : localSources
  const devicesList = cloudDevices.length > 0 ? cloudDevices : localDevices
  const citiesList = cloudCities

  const topSarees = cloudTopSarees.length > 0 ? cloudTopSarees : localTop
  const maxView = Math.max(1, ...topSarees.map((s) => s.count))
  const maxSource = Math.max(1, ...sourcesList.map((s) => s.count))
  const maxDevice = Math.max(1, ...devicesList.map((s) => s.count))
  const maxCity = Math.max(1, ...citiesList.map((s) => s.count))
  const recentFeed = cloudRecent.length > 0 ? cloudRecent : analytics.events || []

  return (
    <div className="fixed inset-0 z-[96] flex flex-col bg-ivory text-espresso">
      {/* Full-Screen Top Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zari/25 bg-espresso px-4 py-3.5 text-ivory-pure sm:px-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 px-3 py-1.5 text-xs font-bold text-ivory-pure transition hover:border-zari-bright hover:text-zari-bright"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Store
          </button>
          <div className="flex items-center gap-2.5">
            <img
              src="/brand-logo.jpg"
              alt="Ramya Fashions"
              className="hidden h-9 w-9 rounded-full object-cover ring-1 ring-zari-bright sm:block"
            />
            <div>
              <h1 className="font-brand text-base font-bold tracking-[0.12em] text-zari-soft sm:text-lg">
                RAMYA ADMIN
              </h1>
              <p className="hidden text-[10px] text-ivory-sand/75 sm:block">
                Full-Screen Store Dashboard · Analytics · Orders · Excel Stock Upload
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="hidden rounded-full bg-emerald-silk px-3 py-1 text-xs font-bold text-zari-soft md:inline-block">
              {savedNotice}
            </span>
          )}
          {authed && apiProtected !== null && (
            <span
              className={`hidden rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider lg:inline-block ${
                apiProtected
                  ? 'bg-emerald-silk text-zari-soft'
                  : 'bg-amber-100 text-amber-900'
              }`}
              title={
                apiProtected
                  ? 'Orders, Stock, Analytics & Settings APIs are locked with ADMIN_SECRET'
                  : 'Add ADMIN_SECRET in Vercel Environment Variables to lock /api/orders'
              }
            >
              {apiProtected ? 'API Locked' : 'Set ADMIN_SECRET'}
            </span>
          )}
          {authed && (
            <>
              <button
                onClick={() => refreshData()}
                className="inline-flex items-center gap-1.5 rounded-full border border-ivory/25 px-3.5 py-2 text-xs font-bold text-ivory-pure transition hover:border-zari-bright hover:text-zari-bright"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={handleSignOut}
                className="rounded-full border border-ivory/20 px-3 py-2 text-xs font-bold text-ivory-sand/85 transition hover:border-red-300 hover:text-red-200"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      </header>

      {!authed ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <form
            onSubmit={handleAuth}
            className="flex w-full max-w-sm flex-col gap-3.5 rounded-[2rem] border border-zari/30 bg-ivory-pure p-8 text-center shadow-xl"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-soft text-emerald-silk">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="font-display text-3xl font-bold text-espresso">Admin Login</h2>
            <p className="text-xs text-espresso-muted">
              Sign in to manage live analytics, customer orders, courier tracking &amp; Excel bulk
              stock updates.
            </p>
            {authError && (
              <p className="rounded-xl bg-red-50 py-2 text-xs font-semibold text-red-700">
                {authError}
              </p>
            )}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="rounded-full border border-espresso/20 bg-ivory px-4 py-3 text-center text-sm outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="rounded-full bg-emerald-silk py-3 text-sm font-bold text-ivory-pure shadow-lg hover:bg-emerald-deep disabled:opacity-60"
            >
              {authLoading ? 'Verifying...' : 'Open Full-Screen Dashboard'}
            </button>
          </form>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Navigation Tabs */}
          <nav className="flex shrink-0 flex-wrap items-center gap-2 border-b border-espresso/10 bg-ivory-warm px-4 py-3 sm:px-8">
            {[
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'finance', label: 'Sales & P&L', icon: TrendingUp },
              { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
              { id: 'leads', label: `Leads (${unpaidLeadsCount})`, icon: MapPin },
              { id: 'reviews', label: `Reviews (${reviewsList.length})`, icon: Star },
              { id: 'social', label: 'Social Post', icon: Share2 },
              { id: 'stock', label: 'Stock & Excel Upload', icon: Layers },
            ].map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                    tab === t.id
                      ? 'bg-emerald-silk text-ivory-pure shadow-md'
                      : 'bg-ivory-pure text-espresso-soft hover:text-espresso'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              )
            })}
            {savedNotice && (
              <span className="ml-auto rounded-full bg-emerald-soft px-3 py-1 text-xs font-bold text-emerald-silk md:hidden">
                {savedNotice}
              </span>
            )}
          </nav>

          {/* Main Full-Screen Workspace */}
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
            <div className="mx-auto max-w-6xl">
              {tab === 'analytics' && (
                <div className="space-y-6">
                  {/* Action row with Reset Analytics & Owner Exclude toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-espresso-muted">
                      Bots, review crawlers &amp; signed-in admin devices are excluded automatically.
                      Sign in once on your phone to hide it too.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = !ownerHidden
                          setOwnerIgnored(next)
                          setOwnerHidden(next)
                          flashNotice(
                            next
                              ? 'Your visits on this device are now hidden!'
                              : 'Tracking re-enabled on this device.'
                          )
                        }}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          ownerHidden
                            ? 'bg-emerald-soft text-emerald-silk'
                            : 'border border-espresso/15 bg-ivory-pure text-espresso-muted hover:text-espresso'
                        }`}
                      >
                        {ownerHidden ? 'My Device: Hidden' : 'My Device: Counted'}
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAnalytics}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Clear All Views
                      </button>
                    </div>
                  </div>

                  {/* Top KPI Summary */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: 'Unique Visitors', val: uniqueVisitors || (analytics.pageViews > 0 ? 1 : 0), icon: Users },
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
                          className="rounded-2xl border border-zari/25 bg-ivory-pure p-4 shadow-sm"
                        >
                          <Icon className="h-4 w-4 text-emerald-silk" />
                          <p className="price-num mt-2 text-3xl font-extrabold text-espresso">
                            {stat.val}
                          </p>
                          <p className="text-[11px] font-medium text-espresso-muted">{stat.label}</p>
                        </div>
                      )
                    })}
                  </div>

                  {/* Daily Organic vs Paid Views (Last 14 Days) */}
                  <div className="rounded-3xl border border-zari/30 bg-ivory-pure p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-espresso">
                          <TrendingUp className="h-4 w-4 text-emerald-silk" />
                          Daily Views — Organic vs Paid Ads (Last 14 Days)
                        </h3>
                        <p className="mt-0.5 text-[11px] text-espresso-muted">
                          IST daily breakdown. Paid ad clicks with <code>gclid</code> /{' '}
                          <code>utm_medium=cpc</code> are separated into Paid Ads so you can track
                          pure organic &amp; free Google views.
                        </p>
                      </div>
                      {cloudDailyViews.length > 0 && (() => {
                        const today = cloudDailyViews[0]
                        return (
                          <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                            <span className="rounded-full bg-espresso px-3 py-1 text-ivory-pure">
                              Latest ({today.label}): {today.total} views
                            </span>
                            <span className="rounded-full bg-emerald-soft px-3 py-1 text-emerald-silk">
                              Organic: {today.organic}
                            </span>
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                              Google Free: {today.googleOrganic}
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                              Paid Ads: {today.paidAds}
                            </span>
                          </div>
                        )
                      })()}
                    </div>

                    {cloudDailyViews.length === 0 ? (
                      <p className="mt-4 text-xs text-espresso-muted">
                        Day-by-day organic vs paid views will appear here once cloud analytics loads.
                      </p>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-espresso/10 text-[10px] font-bold uppercase tracking-wider text-espresso-muted">
                              <th className="py-2 pr-3">Date</th>
                              <th className="w-2/5 py-2 pr-3">Traffic Mix</th>
                              <th className="py-2 pr-3 text-right">Total</th>
                              <th className="py-2 pr-3 text-right text-emerald-silk">Organic</th>
                              <th className="py-2 pr-3 text-right text-zari-deep">Google Free</th>
                              <th className="py-2 pr-3 text-right text-slate-600">Paid Ads</th>
                              <th className="py-2 text-right">Unique</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-espresso/8">
                            {(() => {
                              const maxDay = Math.max(1, ...cloudDailyViews.map((d) => d.total))
                              return cloudDailyViews.map((d) => {
                                const orgPct = Math.round((d.organic / maxDay) * 100)
                                const paidPct = Math.round((d.paidAds / maxDay) * 100)
                                return (
                                  <tr key={d.date} className="hover:bg-ivory-warm/50">
                                    <td className="py-2.5 pr-3 font-bold text-espresso">{d.label}</td>
                                    <td className="py-2.5 pr-3">
                                      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-ivory-warm">
                                        {orgPct > 0 && (
                                          <div
                                            className="h-full bg-emerald-silk"
                                            style={{ width: `${orgPct}%` }}
                                            title={`Organic: ${d.organic}`}
                                          />
                                        )}
                                        {paidPct > 0 && (
                                          <div
                                            className="h-full bg-slate-400"
                                            style={{ width: `${paidPct}%` }}
                                            title={`Paid Ads: ${d.paidAds}`}
                                          />
                                        )}
                                      </div>
                                    </td>
                                    <td className="price-num py-2.5 pr-3 text-right font-bold text-espresso">
                                      {d.total}
                                    </td>
                                    <td className="price-num py-2.5 pr-3 text-right font-bold text-emerald-silk">
                                      {d.organic}
                                    </td>
                                    <td className="price-num py-2.5 pr-3 text-right font-bold text-zari-deep">
                                      {d.googleOrganic}
                                    </td>
                                    <td className="price-num py-2.5 pr-3 text-right font-semibold text-slate-600">
                                      {d.paidAds}
                                    </td>
                                    <td className="price-num py-2.5 text-right text-espresso-muted">
                                      {d.uniqueVisitors}
                                    </td>
                                  </tr>
                                )
                              })
                            })()}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Source, Device & City Breakdown */}
                  <div className="grid gap-5 md:grid-cols-3">
                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
                      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-espresso">
                        <Globe className="h-4 w-4 text-emerald-silk" />
                        Where Visitors Come From
                      </h3>
                      {sourcesList.length === 0 ? (
                        <p className="mt-3 text-xs text-espresso-muted">
                          Traffic sources (Instagram, WhatsApp, Google, Direct) will appear here.
                        </p>
                      ) : (
                        <div className="mt-3.5 space-y-2.5">
                          {sourcesList.map((src) => (
                            <div key={src.label}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span>{src.label}</span>
                                <span className="price-num text-emerald-silk">{src.count}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-ivory-warm">
                                <div
                                  className="h-full rounded-full bg-zari"
                                  style={{ width: `${Math.round((src.count / maxSource) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
                      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-espresso">
                        <Smartphone className="h-4 w-4 text-emerald-silk" />
                        Devices Used
                      </h3>
                      {devicesList.length === 0 ? (
                        <p className="mt-3 text-xs text-espresso-muted">
                          Mobile vs Desktop breakdown will appear here as shoppers visit.
                        </p>
                      ) : (
                        <div className="mt-3.5 space-y-2.5">
                          {devicesList.map((dev) => (
                            <div key={dev.label}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span>{dev.label}</span>
                                <span className="price-num text-emerald-silk">{dev.count}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-ivory-warm">
                                <div
                                  className="h-full rounded-full bg-emerald-silk"
                                  style={{ width: `${Math.round((dev.count / maxDevice) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
                      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-espresso">
                        <MapPin className="h-4 w-4 text-emerald-silk" />
                        Top Visitor Cities
                      </h3>
                      {citiesList.length === 0 ? (
                        <p className="mt-3 text-xs text-espresso-muted">
                          Cities appear automatically from live visitors on ramyafashionsandproducts.in.
                        </p>
                      ) : (
                        <div className="mt-3.5 space-y-2.5">
                          {citiesList.map((c) => (
                            <div key={c.label}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span className="truncate pr-2">{c.label}</span>
                                <span className="price-num text-emerald-silk">{c.count}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-ivory-warm">
                                <div
                                  className="h-full rounded-full bg-espresso"
                                  style={{ width: `${Math.round((c.count / maxCity) * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Top Viewed Sarees + Detailed Recent Activity Feed */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-6 shadow-sm">
                      <h2 className="font-display text-2xl font-bold text-espresso">
                        Top Viewed Sarees
                      </h2>
                      {topSarees.length === 0 ? (
                        <p className="mt-3 text-sm text-espresso-muted">
                          Browse or tap any saree to start tracking product views live!
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3.5">
                          {topSarees.map((s) => (
                            <div key={s.code}>
                              <div className="mb-1 flex justify-between text-xs font-semibold">
                                <span className="truncate pr-2">
                                  {s.code} — {s.name}
                                </span>
                                <span className="price-num shrink-0 text-emerald-silk">
                                  {s.count} {s.count === 1 ? 'view' : 'views'}
                                </span>
                              </div>
                              <div className="h-2.5 overflow-hidden rounded-full bg-ivory-warm">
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

                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-6 shadow-sm">
                      <h2 className="font-display text-2xl font-bold text-espresso">
                        Detailed Live Activity
                      </h2>
                      {recentFeed.length === 0 ? (
                        <p className="mt-3 text-sm text-espresso-muted">
                          Activity events will appear here with visitor name, source, device &amp; city.
                        </p>
                      ) : (
                        <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1 text-xs">
                          {recentFeed.slice(0, 25).map((ev, i) => (
                            <div
                              key={i}
                              className="rounded-2xl border border-espresso/8 bg-ivory-warm/70 px-3.5 py-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-bold text-espresso">
                                  <span className="text-emerald-silk">{ev.actor || 'Guest'}</span>
                                  {' · '}
                                  {EVENT_LABELS[ev.type] || ev.type}
                                  {ev.saree_code && (
                                    <span className="ml-1 text-zari-deep">({ev.saree_code})</span>
                                  )}
                                </p>
                                <span className="price-num shrink-0 text-[10px] font-semibold text-espresso-muted">
                                  {ev.ts
                                    ? new Date(ev.ts).toLocaleTimeString('en-IN', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : ''}
                                </span>
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                                {ev.source && (
                                  <span className="rounded-full bg-zari-soft/80 px-2 py-0.5 text-espresso">
                                    {ev.source}
                                  </span>
                                )}
                                {ev.device && (
                                  <span className="rounded-full bg-ivory-pure px-2 py-0.5 text-espresso-soft border border-espresso/10">
                                    {ev.device}
                                  </span>
                                )}
                                {ev.city && (
                                  <span className="rounded-full bg-emerald-soft px-2 py-0.5 text-emerald-silk">
                                    📍 {ev.city}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'finance' && (
                <AdminFinanceTab
                  orders={orders}
                  uniqueVisitors={uniqueVisitors || (analytics.pageViews > 0 ? 1 : 0)}
                  adminKey={adminKey}
                />
              )}

              {tab === 'orders' && (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure py-14 text-center">
                      <p className="font-display text-2xl font-bold text-espresso">
                        No orders yet
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-sm text-espresso-muted">
                        Completed Razorpay orders will appear here so you can assign DTDC / ST
                        Courier / The Professional Couriers tracking IDs and send updates on
                        WhatsApp!
                      </p>
                    </div>
                  ) : (
                    orders.map((order) => (
                      <div
                        key={order.order_ref}
                        className="rounded-3xl border border-zari/30 bg-ivory-pure p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-espresso/10 pb-3">
                          <div>
                            <p className="price-num text-base font-bold text-espresso">
                              {order.order_ref}
                            </p>
                            <p className="text-xs font-semibold text-espresso-soft">
                              {order.customer_name} · {order.customer_phone}
                              {order.customer_email ? ` · ${order.customer_email}` : ''}
                            </p>
                            <p className="text-xs text-espresso-muted">
                              {order.address}, {order.city}, {order.state} - {order.pincode}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="price-num text-lg font-extrabold text-emerald-silk">
                              {formatINR(order.total || 0)}
                            </p>
                            {order.razorpay_payment_id && (
                              <p className="price-num text-[11px] text-espresso-muted">
                                {order.razorpay_payment_id}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-3">
                          <select
                            value={order.status || 'Confirmed'}
                            onChange={(e) =>
                              handleOrderField(order.order_ref, 'status', e.target.value)
                            }
                            className="rounded-xl border border-espresso/15 bg-ivory px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-emerald-silk"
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
                            className="rounded-xl border border-espresso/15 bg-ivory px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-emerald-silk"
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
                            className="price-num rounded-xl border border-espresso/15 bg-ivory px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-emerald-silk"
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            onClick={() => handleSaveOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-5 py-2.5 text-xs font-bold text-ivory-pure hover:bg-emerald-silk"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save Courier Update
                          </button>
                          <a
                            href={buildCustomerTrackingWhatsApp(order)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure hover:bg-emerald-deep"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-zari-bright" />
                            Send Tracking to Customer WhatsApp
                          </a>
                          {(() => {
                            const trackUrl = getCourierTrackingUrl(order.courier_name, order.tracking_id)
                            if (!trackUrl) return null
                            return (
                              <a
                                href={trackUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  if (order.tracking_id) {
                                    navigator.clipboard?.writeText(order.tracking_id).catch(() => {})
                                    flashNotice(`Copied AWB ${order.tracking_id} & opened tracker!`)
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-espresso/20 bg-white px-4 py-2.5 text-xs font-bold text-espresso transition hover:border-emerald-silk hover:text-emerald-silk"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Open Courier Tracking
                              </a>
                            )
                          })()}
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order)}
                            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete Order
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'leads' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zari/30 bg-ivory-pure p-5">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-espresso">
                        Checkout Leads (Entered Address &amp; Ready to Pay)
                      </h2>
                      <p className="mt-0.5 text-xs text-espresso-muted">
                        Shows every shopper who filled their delivery details and clicked Pay Now —
                        even if they closed Razorpay or payment failed.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'unpaid', label: `Not Paid Yet (${unpaidLeadsCount})` },
                        { id: 'all', label: `All (${leads.length})` },
                        { id: 'paid', label: `Paid (${leads.length - unpaidLeadsCount})` },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setLeadsFilter(f.id)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                            leadsFilter === f.id
                              ? 'bg-emerald-silk text-ivory-pure'
                              : 'border border-espresso/15 bg-ivory text-espresso-soft hover:text-espresso'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {leadsTableMissing && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                      <p className="font-bold">One-time Supabase setup needed</p>
                      <p className="mt-1">
                        The <code>public.checkout_leads</code> table hasn&apos;t been created yet.
                        Run the updated <code>supabase/schema.sql</code> in your Supabase SQL
                        Editor once to start capturing checkout leads automatically.
                      </p>
                    </div>
                  )}

                  {filteredLeads.length === 0 ? (
                    <div className="rounded-3xl border border-espresso/10 bg-ivory-pure py-14 text-center">
                      <p className="font-display text-2xl font-bold text-espresso">
                        {leadsFilter === 'unpaid'
                          ? 'No pending checkout leads yet'
                          : 'No checkout leads found'}
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-sm text-espresso-muted">
                        Whenever a shopper enters their full delivery address and clicks Pay Now,
                        their details and payment status will appear here in real time.
                      </p>
                    </div>
                  ) : (
                    filteredLeads.map((lead) => {
                      const statusMeta =
                        LEAD_STATUS_META[lead.status] || LEAD_STATUS_META.ready_to_pay
                      const ts = lead.updated_at || lead.created_at
                      const formattedTime = ts
                        ? new Date(ts).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''
                      return (
                        <div
                          key={lead.order_ref}
                          className="rounded-3xl border border-zari/30 bg-ivory-pure p-5 shadow-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-espresso/10 pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="price-num text-base font-bold text-espresso">
                                  {lead.order_ref}
                                </p>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.className}`}
                                >
                                  {statusMeta.label}
                                </span>
                                {formattedTime && (
                                  <span className="text-[11px] text-espresso-muted">
                                    {formattedTime}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs font-semibold text-espresso-soft">
                                {lead.customer_name} · {lead.customer_phone}
                                {lead.customer_email ? ` · ${lead.customer_email}` : ''}
                              </p>
                              <p className="text-xs text-espresso-muted">
                                {lead.address}, {lead.city}, {lead.state} - {lead.pincode}
                              </p>
                              {lead.failure_reason && lead.status === 'failed' && (
                                <p className="mt-1 text-[11px] font-medium text-red-700">
                                  Reason: {lead.failure_reason}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="price-num text-lg font-extrabold text-emerald-silk">
                                {formatINR(lead.total || 0)}
                              </p>
                              {lead.razorpay_order_id && (
                                <p className="price-num text-[11px] text-espresso-muted">
                                  {lead.razorpay_order_id}
                                </p>
                              )}
                            </div>
                          </div>

                          {Array.isArray(lead.items) && lead.items.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {lead.items.map((it, idx) => (
                                <span
                                  key={`${lead.order_ref}-it-${idx}`}
                                  className="rounded-full border border-espresso/10 bg-ivory px-3 py-1 text-[11px] font-semibold text-espresso-soft"
                                >
                                  {it.name} ({it.code}) × {it.qty} · {formatINR((it.price || 0) * (it.qty || 1))}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-4 flex flex-wrap gap-2">
                            {lead.status !== 'paid' && lead.customer_phone && (
                              <a
                                href={buildLeadFollowUpWhatsApp(lead)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure hover:bg-emerald-deep"
                              >
                                <MessageCircle className="h-3.5 w-3.5 text-zari-bright" />
                                Follow Up on WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteLead(lead)}
                              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete Lead
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              )}

              {tab === 'stock' && (
                <div className="space-y-6">
                  {/* Excel Bulk Stock Upload Card */}
                  <div className="flex flex-col justify-between gap-4 rounded-3xl border border-zari/40 bg-gradient-to-br from-ivory-pure via-ivory-warm to-ivory-pure p-6 shadow-sm md:flex-row md:items-center">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-silk text-zari-bright">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="font-display text-2xl font-bold text-espresso">
                          Bulk Stock Upload via Excel
                        </h2>
                        <p className="mt-0.5 text-xs text-espresso-muted">
                          Download the Excel template, update the <strong>stock</strong> column for
                          all sarees at once, and upload your <strong>.xlsx</strong> or{' '}
                          <strong>.csv</strong> file to sync straight to Supabase!
                        </p>
                        {bulkStatus && (
                          <p className="mt-2 inline-block rounded-full bg-emerald-soft px-3 py-1 text-xs font-bold text-emerald-silk">
                            {bulkStatus}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="inline-flex items-center gap-1.5 rounded-full border-2 border-espresso px-4 py-2.5 text-xs font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                      >
                        <Download className="h-4 w-4" />
                        Download Template (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure shadow-md transition hover:bg-emerald-deep"
                      >
                        <Upload className="h-4 w-4 text-zari-bright" />
                        Upload Excel / CSV
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleExcelUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Category Tabs + Search Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setStockCategory('all')}
                        className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                          stockCategory === 'all'
                            ? 'bg-espresso text-ivory-pure shadow'
                            : 'border border-espresso/15 bg-ivory-pure text-espresso-soft hover:border-zari hover:text-espresso'
                        }`}
                      >
                        All ({SAREE_SHADES.length})
                      </button>
                      {COLLECTIONS.map((col) => {
                        const count = SAREE_SHADES.filter((s) => s.collectionId === col.id).length
                        const active = stockCategory === col.id
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => setStockCategory(col.id)}
                            className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                              active
                                ? 'bg-emerald-silk text-ivory-pure shadow'
                                : 'border border-espresso/15 bg-ivory-pure text-espresso-soft hover:border-zari hover:text-espresso'
                            }`}
                          >
                            {col.shortName} ({count})
                          </button>
                        )
                      })}
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-espresso-muted" />
                      <input
                        type="search"
                        value={stockSearch}
                        onChange={(e) => setStockSearch(e.target.value)}
                        placeholder="Search code (KPS-01) or name..."
                        className="w-full rounded-full border border-espresso/15 bg-ivory-pure py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-silk"
                      />
                    </div>
                  </div>

                  {/* Category-wise Live Stock Sections */}
                  <div className="space-y-6">
                    {COLLECTIONS.filter(
                      (col) => stockCategory === 'all' || col.id === stockCategory
                    ).map((col) => {
                      const q = stockSearch.trim().toLowerCase()
                      const colItems = SAREE_SHADES.filter(
                        (s) =>
                          s.collectionId === col.id &&
                          (!q ||
                            s.code.toLowerCase().includes(q) ||
                            s.name.toLowerCase().includes(q))
                      )
                      if (colItems.length === 0) return null
                      const totalUnits = colItems.reduce(
                        (sum, s) =>
                          sum + (Number.isFinite(draftStock[s.code]) ? draftStock[s.code] : s.stock),
                        0
                      )
                      const outCount = colItems.filter(
                        (s) =>
                          (Number.isFinite(draftStock[s.code]) ? draftStock[s.code] : s.stock) === 0
                      ).length

                      return (
                        <section key={col.id} className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zari/30 bg-ivory-warm px-4 py-3">
                            <div>
                              <h3 className="font-display text-lg font-bold text-espresso">
                                {col.name}
                              </h3>
                              <p className="text-[11px] font-semibold text-espresso-muted">
                                {colItems.length} shades · {formatINR(col.offerPrice)} each
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                              <span className="price-num rounded-full bg-ivory-pure px-3 py-1 text-emerald-silk shadow-sm">
                                {totalUnits} pcs in stock
                              </span>
                              {outCount > 0 && (
                                <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">
                                  {outCount} sold out
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {colItems.map((s) => {
                              const val = Number.isFinite(draftStock[s.code])
                                ? draftStock[s.code]
                                : s.stock
                              return (
                                <div
                                  key={s.id}
                                  className="flex flex-col gap-2.5 rounded-2xl border border-espresso/10 bg-ivory-pure p-3.5 shadow-sm"
                                >
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={s.image}
                                      alt={s.name}
                                      className="h-14 w-12 rounded-lg object-cover"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-[10px] font-bold uppercase text-zari-deep">
                                        {s.code} · {formatINR(getSareePrice(s))}
                                      </p>
                                      <p className="truncate font-display text-sm font-bold text-espresso">
                                        {s.name}
                                      </p>
                                      <p className="truncate text-[10px] text-espresso-muted">
                                        {s.category}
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
                                            [s.code]: Math.max(
                                              0,
                                              Math.floor(Number(e.target.value) || 0)
                                            ),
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
                                      className="inline-flex items-center gap-1 rounded-full bg-emerald-silk px-3.5 py-1.5 text-[11px] font-bold text-ivory-pure hover:bg-emerald-deep"
                                    >
                                      <Save className="h-3 w-3" />
                                      Save
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </section>
                      )
                    })}
                  </div>
                </div>
              )}

              {tab === 'reviews' && (
                <div className="space-y-6">
                  {/* Shareable Review Link Card */}
                  <section className="rounded-3xl border border-zari/30 bg-gradient-to-br from-ivory-pure via-ivory-warm to-emerald-soft/20 p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep">
                          <Star className="h-3.5 w-3.5 fill-zari text-zari" />
                          Shareable Customer Review Link
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-bold text-espresso">
                          Collect Photo Reviews on WhatsApp
                        </h3>
                        <p className="mt-1 max-w-2xl text-xs text-espresso-soft">
                          Share this link with friends and past buyers. Reviews with photos appear directly below the Categories slider on your homepage.
                        </p>
                        <code className="mt-3 inline-block rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-xs font-semibold text-emerald-silk">
                          {REVIEW_SHARE_URL}
                        </code>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleCopyReviewLink}
                          className="inline-flex items-center gap-2 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure shadow-md transition hover:bg-emerald-deep"
                        >
                          {reviewLinkCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Review Link
                            </>
                          )}
                        </button>
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Vanakkam! Thank you for purchasing a saree from Ramya Fashions & Products. We would love to hear your feedback — please share a quick review and photo here: ${REVIEW_SHARE_URL}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-emerald-silk/30 bg-ivory-pure px-5 py-2.5 text-xs font-bold text-emerald-silk transition hover:bg-emerald-soft"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Share on WhatsApp
                        </a>
                      </div>
                    </div>
                  </section>

                  {/* Reviews Moderation List */}
                  <section className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-display text-xl font-bold text-espresso">
                        Submitted Reviews ({reviewsList.length})
                      </h3>
                      <span className="text-xs font-semibold text-espresso-soft">
                        {reviewsList.filter((r) => r.approved !== false).length} live ·{' '}
                        {reviewsList.filter((r) => r.approved === false).length} hidden
                      </span>
                    </div>

                    {reviewsList.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-espresso/15 bg-ivory-warm/60 px-6 py-12 text-center">
                        <Star className="mx-auto h-8 w-8 text-zari/70" />
                        <p className="mt-3 text-sm font-semibold text-espresso">
                          No customer reviews yet
                        </p>
                        <p className="mt-1 text-xs text-espresso-soft">
                          Copy the review link above and send it to your customers to start collecting photo reviews.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
                        {reviewsList.map((rev) => {
                          const isLive = rev.approved !== false
                          return (
                            <article
                              key={rev.id}
                              className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition ${
                                isLive
                                  ? 'border-espresso/10 bg-ivory-warm/40'
                                  : 'border-amber-300/70 bg-amber-50/40 opacity-85'
                              }`}
                            >
                              <div className="flex gap-3.5">
                                {rev.photo_data && (
                                  <a
                                    href={rev.photo_data}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-espresso/10 bg-ivory-pure"
                                    title="Open full photo"
                                  >
                                    <img
                                      src={rev.photo_data}
                                      alt={`Review by ${rev.customer_name}`}
                                      className="h-full w-full object-cover"
                                    />
                                  </a>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <p className="truncate text-sm font-bold text-espresso">
                                        {rev.customer_name}
                                      </p>
                                      <p className="text-[11px] text-espresso-soft">
                                        {[rev.city, rev.collection_name].filter(Boolean).join(' · ') ||
                                          'Verified Buyer'}
                                      </p>
                                    </div>
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                        isLive
                                          ? 'bg-emerald-soft text-emerald-silk'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {isLive ? 'Live' : 'Hidden'}
                                    </span>
                                  </div>

                                  <div className="mt-1.5 flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                      <Star
                                        key={n}
                                        className={`h-3.5 w-3.5 ${
                                          n <= (Number(rev.rating) || 5)
                                            ? 'fill-zari text-zari'
                                            : 'text-espresso/20'
                                        }`}
                                      />
                                    ))}
                                    {rev.created_at && (
                                      <span className="ml-2 text-[10px] text-espresso-soft">
                                        {new Date(rev.created_at).toLocaleDateString('en-IN', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                        })}
                                      </span>
                                    )}
                                  </div>

                                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-espresso/90">
                                    {rev.comment}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-2 border-t border-espresso/10 pt-3">
                                <button
                                  type="button"
                                  onClick={() => handleToggleReview(rev)}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                                    isLive
                                      ? 'border border-amber-300 bg-ivory-pure text-amber-800 hover:bg-amber-50'
                                      : 'bg-emerald-silk text-ivory-pure hover:bg-emerald-deep'
                                  }`}
                                >
                                  {isLive ? (
                                    <>
                                      <EyeOff className="h-3 w-3" />
                                      Hide
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="h-3 w-3" />
                                      Show
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteReview(rev.id)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-ivory-pure px-3.5 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Delete
                                </button>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {tab === 'social' && (
                <AdminSocialTab adminHeaders={adminHeaders} flashNotice={flashNotice} />
              )}
            </div>
          </main>
        </div>
      )}
    </div>
  )
}
