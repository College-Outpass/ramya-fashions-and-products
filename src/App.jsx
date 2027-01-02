import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  MessageCircle,
  Plus,
  Layers,
  Award,
  Truck,
  Users,
  Box,
  Check,
  Instagram,
  Mail,
  MapPin,
  Eye,
  Heart,
  Search,
  X,
  Clock,
} from 'lucide-react'
import SilkBackground3D from './components/SilkBackground3D'
import Tilt3DCard from './components/Tilt3DCard'
import Navbar from './components/Navbar'
import ScrollProgressRail from './components/ScrollProgressRail'
import CategorySlider from './components/CategorySlider'
import CollectionCarousel, { getCollectionTheme } from './components/CollectionCarousel'
import HeroSpotlightDeck from './components/HeroSpotlightDeck'
import ScrollDropJourney from './components/ScrollDropJourney'
import ShadeStudio3D from './components/ShadeStudio3D'
import OrderBagDrawer from './components/OrderBagDrawer'
import WishlistDrawer from './components/WishlistDrawer'
import CheckoutModal from './components/CheckoutModal'
import LightboxModal from './components/LightboxModal'
import PolicyModal from './components/PolicyModal'
import WhatsAppChatbot from './components/WhatsAppChatbot'
import CustomerAccountModal, { getActiveCustomer } from './components/CustomerAccountModal'
import CustomerTrustSection from './components/CustomerTrustSection'
import CustomerReviewsSection from './components/CustomerReviewsSection'
import FaqSeoSection from './components/FaqSeoSection'
import Products3DSection from './components/Products3DSection'
import auto3dData from './data/autoProducts3d.generated.json'

const PRODUCTS_3D_LIST = Array.isArray(auto3dData?.products) ? auto3dData.products : []
import ReviewSubmitModal from './components/ReviewSubmitModal'
import { useHorizontalScroll } from './utils/useHorizontalScroll'
import { trackEvent } from './utils/analytics'

const AdminDashboardModal = lazy(() => import('./components/AdminDashboardModal'))
import { supabase } from './utils/supabaseClient'
import {
  STORE_CONFIG,
  COLLECTIONS,
  CATEGORIES,
  SAREE_SHADES,
  LATEST_COLLECTION_ID,
  BORDER_FILTERS,
  MIN_3D_QTY,
  formatINR,
  buildWhatsAppUrl,
  getSareePrice,
  getSareeMrp,
  getSareeDiscountPercent,
} from './data/sarees'

export default function App() {
  const [selectedSaree, setSelectedSaree] = useState(SAREE_SHADES[0])
  const [activeCollection, setActiveCollection] = useState(null) // null = Categories grid first
  const [activeFilter, setActiveFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('featured') // 'featured' | 'price-asc' | 'price-desc'
  const [inStockOnly, setInStockOnly] = useState(false)
  const [bagItems, setBagItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rf_bag_v1') || '[]')
      if (!Array.isArray(saved)) return []
      return saved
        .map((entry) => {
          const found =
            SAREE_SHADES.find((s) => s.id === entry?.id) ||
            PRODUCTS_3D_LIST.find((p) => p.id === entry?.id)
          const minQty = found?.is3DProduct ? MIN_3D_QTY : 1
          const qty = Math.max(minQty, Math.floor(Number(entry?.qty) || 0))
          return found && qty > 0 ? { saree: found, qty } : null
        })
        .filter(Boolean)
    } catch {
      return []
    }
  })
  const [bagOpen, setBagOpen] = useState(false)
  const [recentIds, setRecentIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rf_recent_v1') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const recentRailRef = useHorizontalScroll()
  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('rf_wishlist_v1') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [trackingOpen, setTrackingOpen] = useState(false)
  const [customer, setCustomer] = useState(() => getActiveCustomer())
  const [adminOpen, setAdminOpen] = useState(false)
  const [policyTab, setPolicyTab] = useState(null)
  const [lightboxSaree, setLightboxSaree] = useState(null)
  const [toast, setToast] = useState(null)
  const [compareSide, setCompareSide] = useState('draped')
  const [scrollY, setScrollY] = useState(0)
  const [stockMap, setStockMap] = useState({})
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)

  // Merge live cloud stock overrides into catalog
  const liveSarees = useMemo(
    () =>
      SAREE_SHADES.map((s) => ({
        ...s,
        stock: Number.isFinite(stockMap[s.code]) ? stockMap[s.code] : s.stock,
      })),
    [stockMap]
  )

  const liveSelectedSaree = useMemo(
    () => liveSarees.find((s) => s.id === selectedSaree.id) || liveSarees[0],
    [liveSarees, selectedSaree.id]
  )

  // Keep browser history synced with active collection & modals so mobile Back navigates back instead of closing Chrome
  const historyReadyRef = useRef(false)
  const restoringFromHistoryRef = useRef(false)
  const lastSnapKeyRef = useRef('')
  const liveSareesRef = useRef(liveSarees)
  liveSareesRef.current = liveSarees

  useEffect(() => {
    const snap = {
      activeCollection,
      lightboxId: lightboxSaree?.id || null,
      bagOpen,
      wishlistOpen,
      checkoutOpen,
      trackingOpen,
      policyTab,
      reviewModalOpen,
      adminOpen,
    }
    const snapKey = JSON.stringify(snap)

    if (!historyReadyRef.current) {
      historyReadyRef.current = true
      lastSnapKeyRef.current = snapKey
      try {
        window.history.replaceState({ ...(window.history.state || {}), rfSnap: snap }, '')
      } catch {
        // ignore history API restriction
      }
      return
    }

    if (restoringFromHistoryRef.current) {
      restoringFromHistoryRef.current = false
      lastSnapKeyRef.current = snapKey
      return
    }

    if (snapKey === lastSnapKeyRef.current) return
    lastSnapKeyRef.current = snapKey
    try {
      window.history.pushState({ ...(window.history.state || {}), rfSnap: snap }, '')
    } catch {
      // ignore history API restriction
    }
  }, [
    activeCollection,
    lightboxSaree,
    bagOpen,
    wishlistOpen,
    checkoutOpen,
    trackingOpen,
    policyTab,
    reviewModalOpen,
    adminOpen,
  ])

  useEffect(() => {
    const onPopState = (e) => {
      const snap = e.state?.rfSnap
      if (!snap) return
      const snapKey = JSON.stringify(snap)
      if (snapKey === lastSnapKeyRef.current) return
      restoringFromHistoryRef.current = true
      lastSnapKeyRef.current = snapKey
      setActiveCollection(snap.activeCollection || null)
      setLightboxSaree(
        snap.lightboxId
          ? liveSareesRef.current.find((s) => s.id === snap.lightboxId) || null
          : null
      )
      setBagOpen(Boolean(snap.bagOpen))
      setWishlistOpen(Boolean(snap.wishlistOpen))
      setCheckoutOpen(Boolean(snap.checkoutOpen))
      setTrackingOpen(Boolean(snap.trackingOpen))
      setPolicyTab(snap.policyTab || null)
      setReviewModalOpen(Boolean(snap.reviewModalOpen))
      setAdminOpen(Boolean(snap.adminOpen))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Support direct /admin, #admin, /review, #review, ?review=1 + load live stock & reviews
  useEffect(() => {
    const checkSpecialRoutes = () => {
      const path = window.location.pathname
      const hash = window.location.hash
      const params = new URLSearchParams(window.location.search)
      if (hash === '#admin' || path === '/admin') {
        setAdminOpen(true)
      }
      if (hash === '#review' || path === '/review' || params.get('review') === '1') {
        setReviewModalOpen(true)
      }
    }
    checkSpecialRoutes()
    window.addEventListener('hashchange', checkSpecialRoutes)
    window.addEventListener('popstate', checkSpecialRoutes)

    fetch('/api/stock')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.configured && data.stockMap) {
          setStockMap(data.stockMap)
        }
      })
      .catch(() => {})

    fetch('/api/reviews')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.reviews)) {
          setReviews(data.reviews)
        }
      })
      .catch(() => {})
      .finally(() => setReviewsLoading(false))

    return () => {
      window.removeEventListener('hashchange', checkSpecialRoutes)
      window.removeEventListener('popstate', checkSpecialRoutes)
    }
  }, [])

  // Record page view once per load & sync Google OAuth session if signed in
  useEffect(() => {
    trackEvent('page_view')
    if (!supabase) return
    const syncSession = (session) => {
      const u = session?.user
      if (!u) return
      const existing = getActiveCustomer()
      const merged = {
        name: u.user_metadata?.full_name || u.user_metadata?.name || existing?.name || 'Customer',
        email: u.email,
        phone: existing?.phone || '',
        avatar: u.user_metadata?.avatar_url || '',
        savedAddress: existing?.savedAddress || {
          name: u.user_metadata?.full_name || '',
          phone: existing?.phone || '',
          address: '',
          city: '',
          state: '',
          pincode: '',
        },
        provider: 'google',
      }
      try {
        localStorage.setItem('rf_active_user_v1', JSON.stringify(merged))
      } catch {
        // ignore
      }
      setCustomer(merged)
    }
    supabase.auth.getSession().then(({ data }) => syncSession(data?.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      syncSession(session)
    })
    return () => sub?.subscription?.unsubscribe()
  }, [])

  // Support shared saree deep links (?saree=KBR-01, /product/KBR-01), collection links (/collections/kubera-soft), and policy links (?policy=returns) on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const pathname = window.location.pathname.replace(/\/+$/, '')

    const policy = params.get('policy')
    if (policy && ['shipping', 'returns', 'privacy', 'terms'].includes(policy.toLowerCase())) {
      setPolicyTab(policy.toLowerCase())
    }

    const colMatch = pathname.match(/^\/collections\/([^/]+)$/i)
    if (colMatch) {
      const colId = decodeURIComponent(colMatch[1])
      if (colId === '3d-products') {
        setTimeout(() => {
          document.getElementById('products-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 250)
      } else if (COLLECTIONS.some((c) => c.id === colId)) {
        setActiveCollection(colId)
        setTimeout(() => {
          document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 250)
      }
      return
    }

    const prodMatch = pathname.match(/^\/product\/([^/]+)$/i)
    const code = prodMatch ? decodeURIComponent(prodMatch[1]) : params.get('saree')
    if (!code) return
    const normalized = code.trim().toLowerCase()
    const target = liveSarees.find((s) => s.code.toLowerCase() === normalized)
    if (target) {
      setLightboxSaree(target)
      setSelectedSaree(target)
      return
    }
    const target3D = PRODUCTS_3D_LIST.find((p) => p.code.toLowerCase() === normalized)
    if (target3D) {
      setLightboxSaree(target3D)
      setTimeout(() => {
        document.getElementById('products-3d')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 250)
    }
  }, [liveSarees])

  // Dynamically update document title & meta description for SPA navigation & SEO hygiene
  useEffect(() => {
    const defaultTitle =
      'Ramya Fashions & Products — Kubera Soft Silk, Fancy, Pattu Sarees & 3D Gifts'
    const defaultDesc =
      'Buy direct manufacturer silk sarees online from ₹899 (incl. GST): Kubera Pattu (₹899), Kubera Soft Silk (₹999), Semi Soft Silk (₹999), Kubera Fancy & Soft Silk (₹1,099) + 3D printed return gifts (₹80). Pan-India delivery.'
    const setMetaDesc = (content) => {
      const el = document.querySelector('meta[name="description"]')
      if (el) el.setAttribute('content', content)
    }

    if (lightboxSaree) {
      const price = getSareePrice(lightboxSaree)
      document.title = `${lightboxSaree.name} (₹${price}) | Ramya Fashions`
      setMetaDesc(
        `${lightboxSaree.description || lightboxSaree.name} Price: ₹${price} (incl. GST). Code: ${lightboxSaree.code}. Pan-India shipping from Ramya Fashions and Products.`
      )
    } else if (activeCollection) {
      const col = COLLECTIONS.find((c) => c.id === activeCollection)
      if (col) {
        document.title = `${col.name} (₹${col.offerPrice}) — Ramya Fashions & Products`
        setMetaDesc(
          col.description ||
            `Shop ${col.name} starting at ₹${col.offerPrice} (incl. GST) directly from Ramya Fashions and Products.`
        )
      }
    } else {
      document.title = defaultTitle
      setMetaDesc(defaultDesc)
    }
  }, [lightboxSaree, activeCollection])

  // Persist Order Bag in localStorage so customers never lose their cart on refresh
  useEffect(() => {
    try {
      localStorage.setItem(
        'rf_bag_v1',
        JSON.stringify(bagItems.map((i) => ({ id: i.saree.id, qty: i.qty })))
      )
    } catch {
      // ignore
    }
  }, [bagItems])

  // Record product view & save to Recently Viewed whenever a saree preview is opened
  useEffect(() => {
    if (lightboxSaree) {
      trackEvent('product_view', { code: lightboxSaree.code, name: lightboxSaree.name })
      setRecentIds((prev) => {
        const next = [lightboxSaree.id, ...prev.filter((id) => id !== lightboxSaree.id)].slice(0, 8)
        try {
          localStorage.setItem('rf_recent_v1', JSON.stringify(next))
        } catch {
          // ignore
        }
        return next
      })
    }
  }, [lightboxSaree])

  // Continuous 60fps scroll tracking for Yolk & Co.-style scroll storytelling
  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrollY(window.scrollY)
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Reveal-on-scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
          }
        })
      },
      { threshold: 0.1 }
    )
    document.querySelectorAll('.reveal-section').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const showToast = (msg) => {
    setToast(msg)
    clearTimeout(window.__ramyaToastTimer)
    window.__ramyaToastTimer = setTimeout(() => setToast(null), 2400)
  }

  const handleAddToBag = (saree) => {
    const maxStock = saree.stock ?? 10
    const minQty = saree.is3DProduct ? MIN_3D_QTY : 1
    if (maxStock <= 0) {
      showToast(`${saree.name} is currently out of stock`)
      return
    }
    const addQty = Math.min(minQty, maxStock)
    setBagItems((prev) => {
      const existing = prev.find((item) => item.saree.id === saree.id)
      if (existing) {
        if (existing.qty >= maxStock) {
          showToast(`Only ${maxStock} available for ${saree.name}`)
          return prev
        }
        showToast(`Added ${saree.name} to Order Bag`)
        return prev.map((item) =>
          item.saree.id === saree.id ? { ...item, qty: item.qty + 1 } : item
        )
      }
      showToast(
        saree.is3DProduct
          ? `Added ${addQty} pcs of ${saree.name} (min. ${MIN_3D_QTY} pcs)`
          : `Added ${saree.name} to Order Bag`
      )
      trackEvent('add_to_cart', { code: saree.code, name: saree.name })
      return [...prev, { saree, qty: addQty }]
    })
  }

  const handleUpdateQty = (id, qty) => {
    if (qty <= 0) {
      setBagItems((prev) => prev.filter((item) => item.saree.id !== id))
      return
    }
    setBagItems((prev) =>
      prev.map((item) => {
        if (item.saree.id !== id) return item
        const maxStock = item.saree.stock ?? 10
        const minQty = item.saree.is3DProduct ? Math.min(MIN_3D_QTY, maxStock) : 1
        if (qty < minQty) {
          showToast(`Minimum order for ${item.saree.name} is ${MIN_3D_QTY} pieces`)
          return { ...item, qty: minQty }
        }
        if (qty > maxStock) {
          showToast(`Only ${maxStock} in stock for ${item.saree.name}`)
          return { ...item, qty: maxStock }
        }
        return { ...item, qty }
      })
    )
  }

  const handleRemoveItem = (id) => {
    setBagItems((prev) => prev.filter((item) => item.saree.id !== id))
  }

  const bagCount = bagItems.reduce((sum, item) => sum + item.qty, 0)

  // Persist wishlist favorites in localStorage so customers can return and order later
  useEffect(() => {
    try {
      localStorage.setItem('rf_wishlist_v1', JSON.stringify(wishlistIds))
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds])

  const wishlistItems = useMemo(
    () =>
      wishlistIds
        .map((id) => liveSarees.find((s) => s.id === id))
        .filter(Boolean),
    [wishlistIds, liveSarees]
  )

  const handleToggleWishlist = (saree) => {
    setWishlistIds((prev) => {
      if (prev.includes(saree.id)) {
        showToast(`Removed ${saree.name} from Wishlist`)
        return prev.filter((id) => id !== saree.id)
      }
      showToast(`Saved ${saree.name} to Wishlist`)
      return [saree.id, ...prev]
    })
  }

  const handleRemoveWishlist = (id) => {
    setWishlistIds((prev) => prev.filter((itemId) => itemId !== id))
  }

  const handleMoveWishlistToBag = (saree) => {
    handleAddToBag(saree)
    setWishlistIds((prev) => prev.filter((id) => id !== saree.id))
  }

  const handleMoveAllWishlistToBag = (items) => {
    items.forEach((saree) => handleAddToBag(saree))
    const movedIds = new Set(items.map((s) => s.id))
    setWishlistIds((prev) => prev.filter((id) => !movedIds.has(id)))
    setBagOpen(true)
  }

  // Always show only the latest posted saree collection in the main hero spotlight deck
  const spotlightSarees = useMemo(() => {
    if (LATEST_COLLECTION_ID) {
      const latest = liveSarees.filter((s) => s.collectionId === LATEST_COLLECTION_ID)
      if (latest.length > 0) return latest
    }
    return ['KBR-01', 'KBF-01', 'KBR-03', 'KBF-13', 'KBF-04']
      .map((code) => liveSarees.find((s) => s.code === code))
      .filter(Boolean)
  }, [liveSarees])

  const activeCollectionMeta = useMemo(
    () => (activeCollection ? COLLECTIONS.find((c) => c.id === activeCollection) || null : null),
    [activeCollection]
  )

  const collectionSareesPool = useMemo(() => {
    if (!activeCollection) return []
    return liveSarees.filter((s) => s.collectionId === activeCollection)
  }, [activeCollection, liveSarees])

  const comingSoonCategories = useMemo(
    () => CATEGORIES.filter((c) => c.status !== 'live'),
    []
  )

  const recentItems = useMemo(
    () => recentIds.map((id) => liveSarees.find((s) => s.id === id)).filter(Boolean),
    [recentIds, liveSarees]
  )

  const trimmedSearch = searchQuery.trim().toLowerCase()
  const searchResults = useMemo(() => {
    if (!trimmedSearch) return []
    return liveSarees.filter((s) =>
      `${s.code} ${s.name} ${s.category || ''} ${s.collectionName || ''} ${s.borderFamily || ''}`
        .toLowerCase()
        .includes(trimmedSearch)
    )
  }, [trimmedSearch, liveSarees])

  const openCollection = (collectionId) => {
    setActiveCollection(collectionId)
    setActiveFilter('All')
    setSearchQuery('')
    const el = document.getElementById('collection')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openCategoriesView = () => {
    setActiveCollection(null)
    setActiveFilter('All')
    setSearchQuery('')
    const el = document.getElementById('collection')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const availableBorderFilters = useMemo(
    () =>
      BORDER_FILTERS.filter(
        (f) => f === 'All' || collectionSareesPool.some((s) => s.borderFamily === f)
      ),
    [collectionSareesPool]
  )

  const marqueeItems = [
    ...COLLECTIONS.map((c) => `${c.shortName.toUpperCase()} · ${formatINR(c.offerPrice)}`),
    'GRAND ZARI PUTTA',
    'GOLD ZARI 110 CHARISMA',
    'RICH CONTRAST PALLU',
    'BLOUSE INCLUDED',
    'DIRECT MANUFACTURER PRICE',
  ]

  const craftFeatures = [
    {
      icon: Sparkles,
      title: 'Grand Zari Work Putta',
      desc: 'Woven all-over floral putta motifs in lustrous antique gold & copper zari that catch the light from every angle.',
    },
    {
      icon: Layers,
      title: 'Rich Pallu & Blouse',
      desc: 'Every saree arrives with a richly woven pallu and an unstitched blouse piece (same-color or contrast, as shown).',
    },
    {
      icon: Award,
      title: 'Direct Manufacturer Price',
      desc: `Skip retail markups — ${COLLECTIONS.map((c) => `${c.shortName} at ${formatINR(c.offerPrice)}`).join(', ')}.`,
    },
    {
      icon: Users,
      title: 'Uniform & Group Ready',
      desc: `Curated in ${SAREE_SHADES.length} shades across ${COLLECTIONS.length} live collections — ideal for weddings, festivals, and matching group events.`,
    },
  ]

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-ivory pb-20 text-espresso md:pb-0">
      <ScrollProgressRail />
      <Navbar
        bagCount={bagCount}
        wishlistCount={wishlistItems.length}
        onOpenBag={() => setBagOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenTracking={() => setTrackingOpen(true)}
        onSelectCategory={openCollection}
        onOpenCategories={openCategoriesView}
        customerName={customer?.name}
      />

      {/* ============================================
          SECTION 1: HERO — RAW IVORY & ANTIQUE ZARI SILK
          (Heritage Silk House editorial aesthetic)
      ============================================= */}
      <section className="relative flex min-h-screen items-center overflow-hidden bg-ivory pt-24 pb-16">
        <SilkBackground3D
          variant="hero"
          src="/silk-gold.jpg"
          waveSide="right"
          veilOpacity={0}
          borderOpacity={1}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-5 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div
            style={{
              transform: `translate3d(0, ${Math.min(scrollY * 0.14, 90).toFixed(1)}px, 0)`,
              opacity: Math.max(1 - scrollY / 780, 0.2),
            }}
            className="will-change-transform"
          >
            {/* Ornate Royal Brand Signature */}
            <div className="flex items-center gap-3.5">
              <img
                src="/brand-logo.jpg"
                alt="Ramya Fashions Logo"
                className="h-12 w-12 rounded-full object-cover shadow-lg shadow-espresso/20 ring-2 ring-zari/70 sm:h-14 sm:w-14"
              />
              <div>
                <p className="font-brand text-xl font-bold tracking-[0.16em] text-espresso sm:text-2xl">
                  RAMYA <span className="zari-text">FASHIONS</span>
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.26em] text-zari-deep">
                  <span className="h-px w-6 bg-zari/70" />
                  <span>Sarees · Style · Elegance</span>
                  <span className="h-px w-6 bg-zari/70" />
                </div>
              </div>
            </div>

            <h1 className="mt-5 font-display text-5xl font-bold leading-[0.95] tracking-tight text-espresso sm:text-6xl md:text-[4.9rem]">
              Grace in <br />
              <span className="zari-text italic">Every Drape.</span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-espresso-muted md:text-lg">
              <strong className="text-espresso">Ramya Fashions</strong> brings together heritage{' '}
              <strong className="text-espresso">Kubera Soft Silk, Pattu, Fancy &amp; Semi Soft Silk Sarees</strong>,
              chosen for their pure finish and effortless drape, along with thoughtfully crafted{' '}
              <strong className="text-espresso">3D printed pooja &amp; return gifts</strong>. Find the shade that
              feels uniquely <strong className="text-espresso">yours.</strong>
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={openCategoriesView}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-silk px-7 py-4 text-xs font-bold uppercase tracking-[0.18em] text-ivory-pure shadow-xl shadow-emerald-silk/25 transition hover:scale-[1.03] hover:bg-emerald-deep"
              >
                Explore Sarees
                <ArrowRight className="h-4 w-4 text-zari-bright" />
              </button>
              <a
                href="#products-3d"
                className="inline-flex items-center gap-2 rounded-full border-2 border-zari bg-zari-soft/85 px-7 py-4 text-xs font-bold uppercase tracking-[0.18em] text-espresso shadow-md shadow-zari/15 transition hover:scale-[1.03] hover:bg-zari hover:text-espresso-deep"
              >
                Explore 3D Products
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#shade-studio"
                className="inline-flex items-center gap-2 rounded-full border-2 border-espresso/80 bg-ivory-pure/70 px-7 py-4 text-xs font-bold uppercase tracking-[0.18em] text-espresso backdrop-blur-sm transition hover:bg-espresso hover:text-ivory-pure"
              >
                Try Shade Studio
              </a>
            </div>
          </div>

          {/* Right: Auto-Sliding 5-Color Spotlight Saree Flash Deck */}
          <div
            className="relative flex justify-center will-change-transform lg:justify-end"
            style={{
              transform: `perspective(1200px) translate3d(0, ${(-Math.min(scrollY * 0.08, 48)).toFixed(1)}px, 0) rotateY(${(-Math.min(scrollY * 0.018, 7)).toFixed(2)}deg)`,
            }}
          >
            <HeroSpotlightDeck
              sarees={spotlightSarees}
              onSelectSaree={(saree) => {
                setSelectedSaree(saree)
                setLightboxSaree(saree)
              }}
            />
          </div>
        </div>
      </section>

      {/* ============================================
          COLLECTIONS / CATEGORIES SLIDER (Swipeable)
      ============================================= */}
      <CategorySlider
        onComingSoon={(name) => showToast(`${name} — coming soon! Follow us on Instagram.`)}
        onSelectCategory={(collectionId) => openCollection(collectionId)}
      />

      {/* ============================================
          SCROLLING MARQUEE STRIP
      ============================================= */}
      <div className="overflow-hidden border-y border-zari/30 bg-espresso py-3.5 text-ivory-pure">
        <div className="animate-marquee flex items-center gap-8">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <div key={i} className="flex items-center gap-8 whitespace-nowrap">
              <span className="text-xs font-bold uppercase tracking-[0.26em] text-ivory-sand">
                {item}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-zari-bright" />
            </div>
          ))}
        </div>
      </div>

      {/* ============================================
          SCROLL-DROP JOURNEY (Yolk & Co.-style physical stage drop!)
      ============================================= */}
      <ScrollDropJourney />

      {/* ============================================
          SECTION 2: DUAL SPOTLIGHT
      ============================================= */}
      <section id="compare" className="reveal-section relative overflow-hidden bg-ivory py-24 md:py-32">
        <SilkBackground3D
          variant="hero"
          src="/silk-ivory.jpg?v=2"
          waveSide="right"
          veilOpacity={0}
          borderOpacity={1}
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.24em] text-zari-deep">
              Signature Spotlight
            </span>
            <h2 className="mt-3 font-display text-5xl font-bold leading-[0.95] text-espresso md:text-7xl">
              Two views. <span className="zari-text italic">Same royal silk.</span>
            </h2>
            <p className="mt-4 text-base text-espresso-muted md:text-lg">
              See how the graceful drape and the intricate open zari pallu come together on our
              featured <strong className="text-espresso">Lotus Rose &amp; Bottle Green</strong>{' '}
              saree.
            </p>

            <div className="mt-7 inline-flex rounded-full border border-espresso/12 bg-ivory-pure p-1.5 shadow-sm">
              <button
                onClick={() => setCompareSide('draped')}
                className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  compareSide === 'draped'
                    ? 'bg-emerald-silk text-ivory-pure shadow'
                    : 'text-espresso-soft hover:text-espresso'
                }`}
              >
                Draped Look
              </button>
              <button
                onClick={() => setCompareSide('pallu')}
                className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  compareSide === 'pallu'
                    ? 'bg-emerald-silk text-ivory-pure shadow'
                    : 'text-espresso-soft hover:text-espresso'
                }`}
              >
                Open Zari Pallu
              </button>
            </div>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-2">
            <Tilt3DCard
              maxTilt={8}
              onClick={() => setLightboxSaree(SAREE_SHADES[0])}
              className={`cursor-pointer overflow-hidden rounded-[2rem] border bg-ivory-pure p-3 shadow-xl transition-all duration-500 ${
                compareSide === 'draped'
                  ? 'scale-[1.01] border-zari/60 shadow-espresso/15 ring-2 ring-emerald-silk/25'
                  : 'border-espresso/10 opacity-90'
              }`}
            >
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <img
                  src="/sarees/Kubera Silk Soft Sarees/8.jpeg"
                  alt="Lotus Rose and Bottle Green Kubera Soft Silk Saree draped editorial look"
                  className="aspect-[4/5] w-full object-cover object-left"
                />
                <div className="absolute bottom-4 left-4 rounded-full bg-espresso/90 px-4 py-1.5 text-xs font-semibold text-ivory-pure backdrop-blur-sm">
                  01 · Model Draped View
                </div>
              </div>
              <div className="px-3 pb-2 pt-4">
                <h3 className="font-display text-2xl font-bold text-espresso">
                  Effortless Party Drape
                </h3>
                <p className="mt-1 text-sm text-espresso-muted">
                  Lightweight soft silk that pleats cleanly and falls gracefully for weddings,
                  receptions, and festive celebrations.
                </p>
              </div>
            </Tilt3DCard>

            <Tilt3DCard
              maxTilt={8}
              onClick={() => setLightboxSaree(SAREE_SHADES[0])}
              className={`cursor-pointer overflow-hidden rounded-[2rem] border bg-ivory-pure p-3 shadow-xl transition-all duration-500 ${
                compareSide === 'pallu'
                  ? 'scale-[1.01] border-zari/60 shadow-espresso/15 ring-2 ring-emerald-silk/25'
                  : 'border-espresso/10 opacity-90'
              }`}
            >
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <img
                  src={
                    compareSide === 'pallu'
                      ? '/sarees/Kubera Silk Soft Sarees/7.jpeg'
                      : '/sarees/Kubera Silk Soft Sarees/2.jpeg'
                  }
                  alt="Open zari pallu detail"
                  className="aspect-[4/5] w-full object-cover transition-all duration-500"
                />
                <div className="absolute bottom-4 left-4 rounded-full bg-espresso/90 px-4 py-1.5 text-xs font-semibold text-ivory-pure backdrop-blur-sm">
                  02 · Open Zari Pallu &amp; Blouse
                </div>
              </div>
              <div className="px-3 pb-2 pt-4">
                <h3 className="font-display text-2xl font-bold text-espresso">
                  Rich Woven Zari Geometry
                </h3>
                <p className="mt-1 text-sm text-espresso-muted">
                  Dense geometric antique-zari pallu framed in bottle green with a matching folded
                  blouse piece included.
                </p>
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      {/* ============================================
          SECTION 3: INTERACTIVE 3D SHADE STUDIO
      ============================================= */}
      <ShadeStudio3D
        sarees={liveSarees}
        selectedSaree={liveSelectedSaree}
        wishlistIds={wishlistIds}
        onToggleWishlist={handleToggleWishlist}
        onSelectSaree={setSelectedSaree}
        onAddToBag={handleAddToBag}
        onBuyNow={(saree) => {
          handleAddToBag(saree)
          trackEvent('checkout_start')
          setCheckoutOpen(true)
        }}
        onInspect={setLightboxSaree}
      />

      {/* ============================================
          SECTION 4: CATEGORIES FIRST -> SAREE GALLERY
      ============================================= */}
      <section id="collection" className="reveal-section relative scroll-mt-24 overflow-hidden bg-ivory py-24 md:py-32">
        <SilkBackground3D
          variant="hero"
          src="/silk-ivory.jpg?v=2"
          waveSide="right"
          veilOpacity={0}
          borderOpacity={1}
        />
        <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
          {!activeCollectionMeta ? (
            <>
              <div className="mx-auto max-w-2xl text-center">
                <span className="text-xs font-bold uppercase tracking-[0.24em] text-zari-deep">
                  {COLLECTIONS.length} Live Collections · {liveSarees.length} Sarees
                </span>
                <h2 className="mt-2 font-display text-5xl font-bold leading-[0.95] text-espresso md:text-6xl">
                  Choose your <span className="zari-text italic">category.</span>
                </h2>
                <p className="mt-3 text-sm text-espresso-muted md:text-base">
                  Tap any saree category below to view all available shades, descriptions, and
                  direct manufacturer prices.
                </p>

                {/* Global Search Bar across all collections */}
                <div className="relative mx-auto mt-6 max-w-md">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by saree code (KPS-12), color, or category..."
                    className="w-full rounded-full border border-espresso/15 bg-ivory-pure py-3 pl-11 pr-10 text-sm text-espresso shadow-sm outline-none transition placeholder:text-espresso-muted/70 focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-espresso/10 text-espresso hover:bg-espresso hover:text-ivory-pure"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {trimmedSearch ? (
                <div className="mt-10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-espresso">
                      {searchResults.length} result{searchResults.length === 1 ? '' : 's'} for{' '}
                      <span className="text-emerald-silk">&ldquo;{searchQuery.trim()}&rdquo;</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-bold text-zari-deep underline hover:text-espresso"
                    >
                      Back to categories
                    </button>
                  </div>
                  {searchResults.length === 0 ? (
                    <p className="mt-8 rounded-3xl border border-espresso/10 bg-ivory-pure p-8 text-center text-sm text-espresso-muted">
                      No sarees matched your search. Try a code like <strong>KBR-01</strong>,{' '}
                      <strong>KBF-05</strong>, <strong>Pattu</strong>, or <strong>Green</strong>.
                    </p>
                  ) : (
                    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                      {searchResults.map((saree) => {
                        const offer = getSareePrice(saree)
                        const mrp = getSareeMrp(saree)
                        return (
                          <div
                            key={saree.id}
                            className="group flex flex-col overflow-hidden rounded-[1.25rem] border border-espresso/10 bg-ivory-pure p-1.5 shadow-md transition hover:-translate-y-1 hover:border-zari/55 sm:rounded-[1.8rem] sm:p-3"
                          >
                            <div
                              onClick={() => setLightboxSaree(saree)}
                              className="relative cursor-pointer overflow-hidden rounded-[1rem] bg-ivory-warm sm:rounded-[1.35rem]"
                            >
                              <img
                                src={saree.image}
                                alt={saree.name}
                                loading="lazy"
                                className="aspect-[4/5] w-full object-cover object-top transition duration-500 group-hover:scale-105"
                              />
                              <span className="absolute left-2 top-2 rounded-full bg-espresso/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ivory-pure sm:left-3 sm:top-3 sm:px-2.5 sm:text-[10px]">
                                {saree.code}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleToggleWishlist(saree)
                                }}
                                aria-label={
                                  wishlistIds.includes(saree.id)
                                    ? `Remove ${saree.name} from wishlist`
                                    : `Save ${saree.name} to wishlist`
                                }
                                className={`absolute bottom-2.5 left-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition hover:scale-110 ${
                                  wishlistIds.includes(saree.id)
                                    ? 'bg-rose-600 text-white ring-2 ring-white'
                                    : 'bg-white text-rose-600 ring-1 ring-espresso/15 hover:bg-rose-50'
                                }`}
                              >
                                <Heart
                                  className={`h-4 w-4 ${
                                    wishlistIds.includes(saree.id) ? 'fill-white text-white' : ''
                                  }`}
                                />
                              </button>
                            </div>
                            <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-2.5 sm:px-2 sm:pb-2 sm:pt-3.5">
                              <div>
                                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-zari-deep">
                                  {saree.category || saree.collectionName}
                                </p>
                                <h3
                                  onClick={() => setLightboxSaree(saree)}
                                  className="mt-1 line-clamp-2 cursor-pointer font-display text-[15px] font-bold leading-snug text-espresso sm:text-xl"
                                >
                                  {saree.name}
                                </h3>
                              </div>
                              <div className="mt-2.5 flex items-center justify-between border-t border-espresso/10 pt-2.5">
                                <div className="flex items-baseline gap-1.5">
                                  <span className="price-num text-base font-extrabold text-espresso sm:text-lg">
                                    {formatINR(offer)}
                                  </span>
                                  <span className="price-num text-[10px] text-espresso-muted/60 line-through sm:text-xs">
                                    {formatINR(mrp)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleAddToBag(saree)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-silk text-ivory-pure hover:bg-emerald-deep"
                                  aria-label={`Add ${saree.name} to bag`}
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <CollectionCarousel
                    collections={COLLECTIONS}
                    sarees={liveSarees}
                    onOpenCollection={openCollection}
                  />

                  {/* Recently Viewed Sarees strip */}
                  {recentItems.length > 0 && (
                    <div className="mt-12">
                      <div className="mb-3 flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-zari-deep" />
                        <h3 className="text-[11px] font-bold uppercase tracking-[0.22em] text-espresso">
                          Recently Viewed
                        </h3>
                      </div>
                      <div
                        ref={recentRailRef}
                        className="flex cursor-grab gap-3 overflow-x-auto overscroll-contain pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                      >
                        {recentItems.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setLightboxSaree(s)}
                            className="group flex w-36 shrink-0 flex-col overflow-hidden rounded-2xl border border-espresso/10 bg-ivory-pure p-1.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zari/60 sm:w-40"
                          >
                            <img
                              src={s.image}
                              alt={s.name}
                              className="aspect-[4/5] w-full rounded-xl object-cover object-top"
                            />
                            <p className="mt-1.5 truncate px-1 text-[10px] font-bold uppercase tracking-wider text-zari-deep">
                              {s.code}
                            </p>
                            <p className="truncate px-1 font-display text-xs font-bold text-espresso">
                              {s.name}
                            </p>
                            <p className="price-num px-1 pb-0.5 text-xs font-extrabold text-emerald-silk">
                              {formatINR(getSareePrice(s))}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {comingSoonCategories.length > 0 && (
                <div className="mt-12">
                  <p className="mb-4 text-center text-[11px] font-bold uppercase tracking-[0.22em] text-espresso-muted">
                    Coming Soon Collections
                  </p>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {comingSoonCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => showToast(`${cat.name} — coming soon! Follow us on Instagram.`)}
                        className="group flex items-center gap-3.5 rounded-2xl border border-espresso/10 bg-ivory-pure p-3 text-left opacity-85 transition hover:border-zari/50 hover:opacity-100"
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover grayscale-[25%] transition group-hover:grayscale-0"
                        />
                        <div className="min-w-0">
                          <span className="inline-block rounded-full bg-zari-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-espresso-soft">
                            {cat.badge}
                          </span>
                          <p className="mt-1 truncate font-display text-lg font-bold text-espresso">
                            {cat.name}
                          </p>
                          <p className="truncate text-xs text-espresso-muted">{cat.subtitle}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            (() => {
              const col = activeCollectionMeta
              const filteredItems = collectionSareesPool
                .filter((s) => activeFilter === 'All' || s.borderFamily === activeFilter)
                .filter((s) => !inStockOnly || (s.stock ?? 0) > 0)
                .filter((s) =>
                  !trimmedSearch
                    ? true
                    : `${s.code} ${s.name} ${s.borderFamily || ''}`
                        .toLowerCase()
                        .includes(trimmedSearch)
                )
                .sort((a, b) => {
                  if (sortBy === 'price-asc') return getSareePrice(a) - getSareePrice(b)
                  if (sortBy === 'price-desc') return getSareePrice(b) - getSareePrice(a)
                  return 0
                })
              const colDiscount = Math.round(((col.mrp - col.offerPrice) / col.mrp) * 100)

              return (
                <>
                  {/* Top navigation back to categories + quick category switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={openCategoriesView}
                      className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-ivory-pure px-4 py-2 text-xs font-bold uppercase tracking-wider text-espresso shadow-sm transition hover:border-emerald-silk hover:bg-emerald-silk hover:text-ivory-pure"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Categories
                    </button>

                    <div className="flex max-w-full snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {COLLECTIONS.map((c, idx) => {
                        const count = liveSarees.filter((s) => s.collectionId === c.id).length
                        const isSelected = c.id === col.id
                        const cTheme = getCollectionTheme(idx)
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => openCollection(c.id)}
                            className={`shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${
                              isSelected
                                ? `${cTheme.badgeBg} shadow-md`
                                : 'border border-espresso/15 bg-ivory-pure text-espresso-soft hover:border-zari hover:text-espresso'
                            }`}
                          >
                            {c.shortName} ({count}) · {formatINR(c.offerPrice)}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Active category header banner with full description & price */}
                  <div className="mt-6 flex flex-col justify-between gap-5 rounded-[2rem] border border-zari/35 bg-ivory-warm p-6 shadow-md shadow-espresso/5 sm:flex-row sm:items-center sm:p-8">
                    <div className="max-w-2xl">
                      <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-zari-deep">
                        {col.tag} · {collectionSareesPool.length} Shades
                      </span>
                      <h2 className="mt-1.5 font-display text-4xl font-bold leading-tight text-espresso md:text-5xl">
                        {col.name}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-espresso-muted md:text-base">
                        {col.description}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                      <div className="flex items-baseline gap-2">
                        <span className="price-num text-3xl font-extrabold text-espresso md:text-4xl">
                          {formatINR(col.offerPrice)}
                        </span>
                        <span className="price-num text-sm font-medium text-espresso-muted/55 line-through">
                          {formatINR(col.mrp)}
                        </span>
                      </div>
                      <span className="zari-shimmer rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-espresso-deep">
                        {colDiscount}% Off · Save {formatINR(col.mrp - col.offerPrice)}
                      </span>
                      <span className="text-[11px] font-semibold text-espresso-muted">
                        {STORE_CONFIG.shippingNote}
                      </span>
                    </div>
                  </div>

                  {/* Search + Sort + In Stock controls inside category */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-espresso-muted" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Search in ${col.shortName}...`}
                        className="w-full rounded-full border border-espresso/15 bg-ivory-pure py-2 pl-9 pr-8 text-xs text-espresso outline-none transition focus:border-emerald-silk"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-espresso-muted hover:text-espresso"
                          aria-label="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInStockOnly((v) => !v)}
                        className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                          inStockOnly
                            ? 'bg-emerald-silk text-ivory-pure shadow'
                            : 'border border-espresso/15 bg-ivory-pure text-espresso-soft hover:border-zari'
                        }`}
                      >
                        In Stock Only
                      </button>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        aria-label="Sort sarees"
                        className="rounded-full border border-espresso/15 bg-ivory-pure px-3.5 py-2 text-xs font-bold text-espresso outline-none focus:border-emerald-silk"
                      >
                        <option value="featured">Sort: Featured</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                      </select>
                    </div>
                  </div>

                  {/* Border filter chips for this category */}
                  {availableBorderFilters.length > 1 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {availableBorderFilters.map((filter) => (
                        <button
                          key={filter}
                          onClick={() => setActiveFilter(filter)}
                          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                            activeFilter === filter
                              ? 'bg-espresso text-ivory-pure shadow-md'
                              : 'border border-espresso/12 bg-ivory-pure text-espresso-soft hover:border-zari hover:text-espresso'
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Sarees grid inside selected category */}
                  <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                    {filteredItems.map((saree) => {
                      const offer = getSareePrice(saree)
                      const mrp = getSareeMrp(saree)
                      const discountPct = getSareeDiscountPercent(saree)
                      return (
                        <div
                          key={saree.id}
                          className="group flex flex-col overflow-hidden rounded-[1.25rem] border border-espresso/10 bg-ivory-pure p-1.5 shadow-md shadow-espresso/6 transition-all duration-300 hover:-translate-y-1.5 hover:border-zari/55 hover:shadow-2xl hover:shadow-espresso/15 sm:rounded-[1.8rem] sm:p-3 sm:shadow-lg"
                        >
                          <div
                            onClick={() => setLightboxSaree(saree)}
                            className="relative cursor-pointer overflow-hidden rounded-[1rem] bg-ivory-warm sm:rounded-[1.35rem]"
                          >
                            <img
                              src={saree.image}
                              alt={saree.name}
                              loading="lazy"
                              className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1 sm:inset-x-3 sm:top-3">
                              <span className="rounded-full bg-espresso/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ivory-pure backdrop-blur-sm sm:px-2.5 sm:text-[10px]">
                                {saree.code}
                              </span>
                              {saree.badge ? (
                                <span className="zari-shimmer hidden rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-deep shadow sm:inline-block">
                                  {saree.badge}
                                </span>
                              ) : discountPct > 0 ? (
                                <span className="zari-shimmer hidden rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso-deep shadow sm:inline-block">
                                  {discountPct}% Off
                                </span>
                              ) : null}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleWishlist(saree)
                              }}
                              aria-label={
                                wishlistIds.includes(saree.id)
                                  ? `Remove ${saree.name} from wishlist`
                                  : `Save ${saree.name} to wishlist`
                              }
                              title={
                                wishlistIds.includes(saree.id)
                                  ? 'Saved in Wishlist'
                                  : 'Save for later'
                              }
                              className={`absolute bottom-2.5 left-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-lg transition hover:scale-110 sm:bottom-3 sm:left-3 sm:h-10 sm:w-10 ${
                                wishlistIds.includes(saree.id)
                                  ? 'bg-rose-600 text-white ring-2 ring-white'
                                  : 'bg-white text-rose-600 ring-1 ring-espresso/15 hover:bg-rose-50'
                              }`}
                            >
                              <Heart
                                className={`h-4 w-4 sm:h-[18px] sm:w-[18px] ${
                                  wishlistIds.includes(saree.id) ? 'fill-white text-white' : ''
                                }`}
                              />
                            </button>
                            <div className="absolute bottom-3 right-3 hidden h-9 w-9 items-center justify-center rounded-full bg-ivory-pure/95 text-espresso opacity-0 shadow-md transition group-hover:opacity-100 sm:flex">
                              <Eye className="h-4 w-4" />
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-2.5 sm:px-2 sm:pb-2 sm:pt-4">
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex -space-x-1.5">
                                  <span
                                    className="h-4 w-4 rounded-full border-2 border-ivory-pure shadow-sm sm:h-5 sm:w-5"
                                    style={{ backgroundColor: saree.bodyColor }}
                                  />
                                  <span
                                    className="h-4 w-4 rounded-full border-2 border-ivory-pure shadow-sm sm:h-5 sm:w-5"
                                    style={{ backgroundColor: saree.borderColor }}
                                  />
                                </div>
                                <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-espresso-muted/75 sm:inline">
                                  {saree.borderFamily}
                                </span>
                              </div>

                              <h3
                                onClick={() => setLightboxSaree(saree)}
                                className="mt-1.5 line-clamp-2 cursor-pointer font-display text-[15px] font-bold leading-snug text-espresso transition hover:text-emerald-silk sm:mt-2.5 sm:text-2xl"
                              >
                                {saree.name}
                              </h3>
                              <p className="price-num mt-1 text-[10px] font-semibold text-emerald-silk sm:text-xs">
                                {(saree.stock ?? 0) === 0 ? (
                                  <span className="text-red-600">Out of stock</span>
                                ) : (
                                  `${saree.stock} in stock`
                                )}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between border-t border-espresso/10 pt-2.5 sm:mt-4 sm:pt-3.5">
                              <div className="flex flex-col leading-tight sm:flex-row sm:items-baseline sm:gap-1.5">
                                <span className="price-num text-base font-extrabold text-espresso sm:text-xl">
                                  {formatINR(offer)}
                                </span>
                                <span className="price-num text-[10px] font-medium text-espresso-muted/55 line-through sm:text-xs">
                                  {formatINR(mrp)}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 sm:gap-1.5">
                                <button
                                  onClick={() => handleAddToBag(saree)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full border border-espresso/20 bg-ivory text-espresso transition hover:bg-espresso hover:text-ivory-pure sm:h-9 sm:w-9"
                                  title="Add to Order Bag"
                                  aria-label={`Add ${saree.name} to bag`}
                                >
                                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleAddToBag(saree)
                                    trackEvent('checkout_start')
                                    setCheckoutOpen(true)
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-silk px-3 text-[11px] font-bold text-ivory-pure transition hover:bg-emerald-deep sm:h-auto sm:px-3.5 sm:py-2 sm:text-xs"
                                >
                                  Buy
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )
            })()
          )}
        </div>
      </section>

      {/* ============================================
          SECTION 4B: 3D PRINTED PRODUCTS (SECOND CATEGORY)
      ============================================= */}
      <Products3DSection
        reviews={reviews}
        onWriteReview={() => setReviewModalOpen(true)}
        onAddToBag={handleAddToBag}
        onAddToBagAndOpen={(product) => {
          handleAddToBag(product)
          setBagOpen(true)
        }}
        onBuyNow={(product) => {
          handleAddToBag(product)
          trackEvent('checkout_start')
          setCheckoutOpen(true)
        }}
      />

      {/* ============================================
          CUSTOMER REVIEWS (Below Categories)
      ============================================= */}
      <CustomerReviewsSection
        reviews={reviews}
        loading={reviewsLoading}
        onWriteReview={() => setReviewModalOpen(true)}
      />

      {/* ============================================
          SECTION 5: CRAFT STORY — DEEP ESPRESSO & BRONZE ZARI SILK
      ============================================= */}
      <section
        id="craft"
        className="relative overflow-hidden bg-espresso-deep py-24 text-ivory-pure md:py-32"
      >
        <SilkBackground3D variant="dark" />

        <div className="relative z-10 mx-auto max-w-6xl px-5 md:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-zari/35 bg-espresso-deep/75 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em] text-zari-soft backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-zari-bright" />
              Craft &amp; Promise
            </span>
            <h2 className="mt-4 font-display text-5xl font-bold leading-[0.95] md:text-7xl">
              Crafted to <span className="italic text-zari-bright">shine.</span>
            </h2>
            <p className="mt-4 text-base text-ivory-sand/85 md:text-lg">
              Every saree in our Uniform Kubera Silk range is finished directly from the loom so
              you get boutique heritage quality without boutique prices.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {craftFeatures.map((feat) => {
              const Icon = feat.icon
              return (
                <div
                  key={feat.title}
                  className="rounded-3xl border border-zari/20 bg-espresso-deep/65 p-6 backdrop-blur-md transition hover:-translate-y-1 hover:border-zari-bright/60"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-silk text-zari-bright">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-bold">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ivory-sand/80">{feat.desc}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-14">
            <div className="flex flex-col justify-between rounded-[2rem] border border-zari/35 bg-ivory p-8 text-espresso shadow-2xl md:flex-row md:items-center md:gap-8">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ivory-pure">
                  <Truck className="h-3.5 w-3.5 text-zari-bright" />
                  Bulk &amp; Group Orders Welcome
                </span>
                <h3 className="mt-4 font-display text-3xl font-bold leading-tight md:text-4xl">
                  Ordering for a wedding, temple event, or group celebration?
                </h3>
                <p className="mt-2 max-w-2xl text-sm text-espresso-muted md:text-base">
                  Add multiple shades or quantities to your Order Bag and send us one WhatsApp
                  message for direct manufacturer bulk pricing &amp; fast dispatch.
                </p>
              </div>
              <div className="mt-6 flex shrink-0 flex-wrap gap-3 md:mt-0 md:flex-col">
                <a
                  href={buildWhatsAppUrl(
                    `Hi ${STORE_CONFIG.brandName}! I would like to enquire about *Bulk / Group Order* pricing for the *${STORE_CONFIG.collectionName}*.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure transition hover:bg-emerald-deep"
                >
                  <MessageCircle className="h-4 w-4 text-zari-bright" />
                  Enquire for Bulk Orders
                </a>
                <button
                  onClick={() => setBagOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-espresso px-6 py-3.5 text-sm font-bold text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                >
                  Open Order Bag ({bagCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CustomerTrustSection />

      <FaqSeoSection />

      {/* ============================================
          SECTION 6: FOOTER
      ============================================= */}
      {/* Compact Store Policy Trust Strip */}
      <div className="border-t border-zari/25 bg-ivory-warm px-5 py-6 text-espresso">
        <div className="mx-auto grid max-w-6xl gap-4 text-center sm:grid-cols-3 sm:text-left">
          <button
            onClick={() => setPolicyTab('shipping')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-espresso/10 bg-ivory-pure p-4 transition hover:border-zari sm:items-start"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-silk">
              Delivery Time
            </span>
            <span className="font-display text-lg font-bold text-espresso">
              5–7 Working Days
            </span>
            <span className="text-[11px] text-espresso-muted">
              Pan-India · ₹100 (1–2) / ₹150 (3+)
            </span>
          </button>

          <button
            onClick={() => setPolicyTab('returns')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-espresso/10 bg-ivory-pure p-4 transition hover:border-zari sm:items-start"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-silk">
              Return Policy
            </span>
            <span className="font-display text-lg font-bold text-espresso">
              Damage / Defect Only
            </span>
            <span className="text-[11px] text-espresso-muted">
              Strict — no return for dislike or color
            </span>
          </button>

          <button
            onClick={() => setPolicyTab('returns')}
            className="flex flex-col items-center gap-1 rounded-2xl border border-espresso/10 bg-ivory-pure p-4 transition hover:border-zari sm:items-start"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-silk">
              Mandatory Proof
            </span>
            <span className="font-display text-lg font-bold text-espresso">
              Uncut Unboxing Video
            </span>
            <span className="text-[11px] text-espresso-muted">
              Start-to-end, no pause/cuts/blur
            </span>
          </button>
        </div>
      </div>

      <footer className="border-t border-zari/20 bg-espresso-deep text-ivory-pure">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
          <div>
            <div className="flex items-center gap-4">
              <img
                src="/brand-logo.jpg"
                alt="Ramya Fashions Logo"
                className="h-16 w-16 rounded-full object-cover shadow-xl shadow-zari/15 ring-2 ring-zari-bright/70"
              />
              <div>
                <p className="font-brand text-xl font-bold tracking-[0.14em] text-zari-soft md:text-2xl">
                  RAMYA
                </p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.26em] text-zari-bright">
                  — Fashions &amp; Products —
                </p>
                <p className="mt-0.5 text-[11px] italic text-ivory-sand/75">
                  Sarees · Style · Elegance
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory-sand/75">
              Direct manufacturer sarees across{' '}
              {COLLECTIONS.map((c) => c.shortName).join(', ')} — grand zari weave, rich contrast
              pallu &amp; blouse with pan-India delivery.
            </p>
            {STORE_CONFIG.gstin && (
              <p className="price-num mt-3 inline-flex items-center rounded-full border border-zari/30 bg-ivory/5 px-3 py-1 text-[11px] font-semibold tracking-wider text-zari-soft">
                GSTIN: {STORE_CONFIG.gstin}
              </p>
            )}
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.22em] text-zari-bright">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-ivory-sand/85">
              <li>
                <a href="#compare" className="transition hover:text-zari-bright">
                  Dual View Spotlight
                </a>
              </li>
              <li>
                <a href="#shade-studio" className="transition hover:text-zari-bright">
                  3D Shade Studio
                </a>
              </li>
              <li>
                <a href="#collection" className="transition hover:text-zari-bright">
                  All {SAREE_SHADES.length} Kubera Shades
                </a>
              </li>
              <li>
                <a href="#craft" className="transition hover:text-zari-bright">
                  Craft &amp; Uniform Orders
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.22em] text-zari-bright">
              Say Hello
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-ivory-sand/85">
              <li>
                <a
                  href={STORE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 transition hover:text-zari-bright"
                >
                  <Instagram className="h-4 w-4 text-zari-bright" />
                  <span>{STORE_CONFIG.instagramHandle}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE_CONFIG.email}`}
                  className="flex items-center gap-2.5 transition hover:text-zari-bright"
                >
                  <Mail className="h-4 w-4 text-zari-bright" />
                  <span className="break-all">{STORE_CONFIG.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={buildWhatsAppUrl(
                    `Hi ${STORE_CONFIG.brandName}! I'm interested in your saree collections (${COLLECTIONS.map((c) => c.shortName).join(', ')}).`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 transition hover:text-zari-bright"
                >
                  <MessageCircle className="h-4 w-4 text-zari-bright" />
                  <span className="price-num">{STORE_CONFIG.whatsappDisplay}</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zari-bright" />
                <span>
                  {STORE_CONFIG.address}
                  <span className="mt-1 block text-xs text-ivory-sand/65">
                    {STORE_CONFIG.supportHours}
                  </span>
                </span>
              </li>
            </ul>
            <a
              href={buildWhatsAppUrl(
                `Hi ${STORE_CONFIG.brandName}! I'm interested in your saree collections (${COLLECTIONS.map((c) => c.shortName).join(', ')}).`
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-zari-bright px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-espresso-deep transition hover:bg-zari-soft"
            >
              <MessageCircle className="h-4 w-4" />
              Order on WhatsApp
            </a>
          </div>
        </div>

        <div className="border-t border-ivory/10 px-5 py-5 text-center text-xs text-ivory-sand/55">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-medium text-ivory-sand/75">
            <a
              href="/contact/"
              className="transition hover:text-zari-bright"
            >
              Contact Us
            </a>
            <a
              href="/shipping-policy/"
              className="transition hover:text-zari-bright"
            >
              Shipping &amp; Delivery
            </a>
            <a
              href="/return-policy/"
              className="transition hover:text-zari-bright"
            >
              Return &amp; Refund Policy
            </a>
            <a
              href="/privacy-policy/"
              className="transition hover:text-zari-bright"
            >
              Privacy Policy
            </a>
            <a
              href="/terms-and-conditions/"
              className="transition hover:text-zari-bright"
            >
              Terms &amp; Conditions
            </a>
            <button
              onClick={() => setTrackingOpen(true)}
              className="transition hover:text-zari-bright"
            >
              Track Order
            </button>
            <button
              onClick={() => setAdminOpen(true)}
              className="opacity-70 transition hover:text-zari-bright hover:opacity-100"
            >
              Admin
            </button>
          </div>
          © {new Date().getFullYear()} {STORE_CONFIG.brandName}. All rights reserved.
        </div>
      </footer>

      <OrderBagDrawer
        isOpen={bagOpen}
        onClose={() => setBagOpen(false)}
        items={bagItems}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onClear={() => setBagItems([])}
        onCheckout={() => {
          trackEvent('checkout_start')
          setCheckoutOpen(true)
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={bagItems}
        onOpenPolicy={(tab) => setPolicyTab(tab)}
        onOrderComplete={() => {
          setBagItems([])
          setCheckoutOpen(false)
          showToast('Order receipt ready — thank you!')
        }}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        items={wishlistItems}
        onRemove={handleRemoveWishlist}
        onClear={() => setWishlistIds([])}
        onMoveToBag={handleMoveWishlistToBag}
        onMoveAllToBag={handleMoveAllWishlistToBag}
        onInspect={setLightboxSaree}
      />

      <LightboxModal
        saree={lightboxSaree}
        reviews={reviews}
        onWriteReview={() => setReviewModalOpen(true)}
        isWishlisted={lightboxSaree ? wishlistIds.includes(lightboxSaree.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setLightboxSaree(null)}
        onAddToBag={handleAddToBag}
        onBuyNow={(saree) => {
          handleAddToBag(saree)
          trackEvent('checkout_start')
          setCheckoutOpen(true)
        }}
      />

      <PolicyModal
        activeTab={policyTab}
        onChangeTab={setPolicyTab}
        onClose={() => setPolicyTab(null)}
      />

      <CustomerAccountModal
        isOpen={trackingOpen}
        onClose={() => setTrackingOpen(false)}
        onAuthChange={setCustomer}
      />

      <ReviewSubmitModal
        isOpen={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false)
          const params = new URLSearchParams(window.location.search)
          if (
            window.location.hash === '#review' ||
            window.location.pathname === '/review' ||
            params.get('review') === '1'
          ) {
            window.history.replaceState(null, '', '/')
          }
        }}
        onReviewSubmitted={(rev) => {
          setReviews((prev) => [rev, ...prev])
          showToast('Thank you! Your review is now live.')
        }}
      />

      {adminOpen && (
        <Suspense fallback={null}>
          <AdminDashboardModal
            isOpen={adminOpen}
            onClose={() => {
              setAdminOpen(false)
              if (window.location.hash === '#admin' || window.location.pathname === '/admin') {
                window.history.replaceState(null, '', '/')
              }
            }}
            stockMap={stockMap}
            onStockChange={setStockMap}
          />
        </Suspense>
      )}

      <WhatsAppChatbot onOpenTracking={() => setTrackingOpen(true)} />

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-zari/45 bg-espresso px-5 py-3 text-xs font-semibold text-ivory-pure shadow-2xl md:bottom-6">
          <Check className="h-4 w-4 text-zari-bright" />
          <span>{toast}</span>
        </div>
      )}

      {/* Clean Sticky Mobile Checkout Bar — only shows when bag has items */}
      {bagCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-zari/30 bg-ivory-pure/95 px-4 py-3 shadow-[0_-10px_30px_-10px_rgba(34,23,19,0.22)] backdrop-blur-lg md:hidden">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex w-full items-center justify-between rounded-full bg-emerald-silk px-5 py-3 text-sm font-bold text-ivory-pure shadow-lg"
          >
            <span>
              View Order Bag ({bagCount} {bagCount === 1 ? 'item' : 'items'})
            </span>
            <span className="inline-flex items-center gap-1 text-zari-bright">
              Checkout <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
