import { useState, useEffect, useMemo } from 'react'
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
} from 'lucide-react'
import SilkBackground3D from './components/SilkBackground3D'
import Tilt3DCard from './components/Tilt3DCard'
import Navbar from './components/Navbar'
import ScrollProgressRail from './components/ScrollProgressRail'
import CategorySlider from './components/CategorySlider'
import HeroSpotlightDeck from './components/HeroSpotlightDeck'
import ScrollDropJourney from './components/ScrollDropJourney'
import ShadeStudio3D from './components/ShadeStudio3D'
import OrderBagDrawer from './components/OrderBagDrawer'
import CheckoutModal from './components/CheckoutModal'
import LightboxModal from './components/LightboxModal'
import PolicyModal from './components/PolicyModal'
import WhatsAppChatbot from './components/WhatsAppChatbot'
import CustomerAccountModal, { getActiveCustomer } from './components/CustomerAccountModal'
import AdminDashboardModal from './components/AdminDashboardModal'
import { trackEvent } from './utils/analytics'
import { supabase } from './utils/supabaseClient'
import {
  STORE_CONFIG,
  COLLECTIONS,
  CATEGORIES,
  SAREE_SHADES,
  BORDER_FILTERS,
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
  const [bagItems, setBagItems] = useState([])
  const [bagOpen, setBagOpen] = useState(false)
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

  // Support direct /admin OR #admin bookmark URL + load live stock from /api/stock
  useEffect(() => {
    const checkAdminRoute = () => {
      if (window.location.hash === '#admin' || window.location.pathname === '/admin') {
        setAdminOpen(true)
      }
    }
    checkAdminRoute()
    window.addEventListener('hashchange', checkAdminRoute)
    window.addEventListener('popstate', checkAdminRoute)

    fetch('/api/stock')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.configured && data.stockMap) {
          setStockMap(data.stockMap)
        }
      })
      .catch(() => {})

    return () => {
      window.removeEventListener('hashchange', checkAdminRoute)
      window.removeEventListener('popstate', checkAdminRoute)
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

  // Record product view whenever a saree preview is opened
  useEffect(() => {
    if (lightboxSaree) {
      trackEvent('product_view', { code: lightboxSaree.code, name: lightboxSaree.name })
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
    if (maxStock <= 0) {
      showToast(`${saree.name} is currently out of stock`)
      return
    }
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
      showToast(`Added ${saree.name} to Order Bag`)
      trackEvent('add_to_cart', { code: saree.code, name: saree.name })
      return [...prev, { saree, qty: 1 }]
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

  // Top 5 striking colors across both collections for the hero spotlight deck
  const spotlightSarees = useMemo(
    () =>
      ['KBR-01', 'KBF-01', 'KBR-03', 'KBF-13', 'KBF-04']
        .map((code) => liveSarees.find((s) => s.code === code))
        .filter(Boolean),
    [liveSarees]
  )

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

  const openCollection = (collectionId) => {
    setActiveCollection(collectionId)
    setActiveFilter('All')
    const el = document.getElementById('collection')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const openCategoriesView = () => {
    setActiveCollection(null)
    setActiveFilter('All')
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
    'CONTRAST BLOUSE',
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
      title: 'Contrast Rich Pallu & Blouse',
      desc: 'Every saree arrives with a richly patterned contrasting temple pallu and a matching contrast blouse piece.',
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
        onOpenBag={() => setBagOpen(true)}
        onOpenTracking={() => setTrackingOpen(true)}
        customerName={customer?.name}
      />

      {/* ============================================
          SECTION 1: HERO — RAW IVORY & ANTIQUE ZARI SILK
          (Heritage Silk House editorial aesthetic)
      ============================================= */}
      <section className="relative flex min-h-screen items-center overflow-hidden bg-ivory pt-24 pb-16">
        <SilkBackground3D variant="hero" />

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
              Every saree is more than fabric — it is timeless beauty, quiet confidence, and
              tradition woven for the modern woman. Find the shade that feels uniquely{' '}
              <strong className="text-espresso">yours.</strong>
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
      <section id="compare" className="reveal-section relative bg-ivory py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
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
                  alt="Draped editorial look"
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
      <section id="collection" className="reveal-section scroll-mt-24 bg-ivory py-24 md:py-32">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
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
              </div>

              <div
                className={`mt-12 grid gap-6 md:grid-cols-2 md:gap-8 ${
                  COLLECTIONS.length >= 3 ? 'lg:grid-cols-3' : ''
                }`}
              >
                {COLLECTIONS.map((col, idx) => {
                  const colItems = liveSarees.filter((s) => s.collectionId === col.id)
                  const coverImage = colItems[0]?.image
                  const colDiscount = Math.round(((col.mrp - col.offerPrice) / col.mrp) * 100)
                  const previewSwatches = colItems.slice(0, 6)

                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => openCollection(col.id)}
                      className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-zari/30 bg-ivory-pure p-3 text-left shadow-xl shadow-espresso/8 transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-silk/60 hover:shadow-2xl hover:shadow-espresso/15 sm:p-4"
                    >
                      <div className="relative overflow-hidden rounded-[1.5rem] bg-ivory-warm">
                        <img
                          src={coverImage}
                          alt={col.name}
                          className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-silk px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-ivory-pure shadow">
                            {idx === COLLECTIONS.length - 1 ? 'New · Live Now' : 'Live Now'}
                          </span>
                          <span className="zari-shimmer rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-espresso-deep shadow">
                            {colDiscount}% Off
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 rounded-full bg-espresso/90 px-3.5 py-1 text-[11px] font-bold text-ivory-pure backdrop-blur-sm">
                          {colItems.length} Shades Available
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between px-2 pb-2 pt-5">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep">
                            {col.tag}
                          </span>
                          <h3 className="mt-1.5 font-display text-3xl font-bold leading-tight text-espresso transition group-hover:text-emerald-silk sm:text-4xl">
                            {col.name}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-espresso-muted">
                            {col.description}
                          </p>

                          <div className="mt-4 flex items-center gap-2">
                            <div className="flex -space-x-1.5">
                              {previewSwatches.map((s) => (
                                <span
                                  key={s.id}
                                  className="h-5 w-5 rounded-full border-2 border-ivory-pure shadow-sm"
                                  style={{
                                    background: `linear-gradient(135deg, ${s.bodyColor} 55%, ${s.borderColor} 55%)`,
                                  }}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-semibold text-espresso-muted">
                              +{Math.max(0, colItems.length - previewSwatches.length)} more shades
                            </span>
                          </div>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-espresso/10 pt-4">
                          <div className="flex items-baseline gap-2">
                            <span className="price-num text-3xl font-extrabold text-espresso">
                              {formatINR(col.offerPrice)}
                            </span>
                            <span className="price-num text-sm font-medium text-espresso-muted/55 line-through">
                              {formatINR(col.mrp)}
                            </span>
                            <span className="text-[11px] font-semibold text-espresso-muted">
                              {STORE_CONFIG.shippingNote}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-ivory-pure shadow-md transition group-hover:bg-emerald-deep">
                            View Sarees
                            <ArrowRight className="h-3.5 w-3.5 text-zari-bright transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>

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
              const filteredItems = collectionSareesPool.filter(
                (s) => activeFilter === 'All' || s.borderFamily === activeFilter
              )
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

                    <div className="flex flex-wrap gap-2">
                      {COLLECTIONS.map((c) => {
                        const count = liveSarees.filter((s) => s.collectionId === c.id).length
                        const isSelected = c.id === col.id
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => openCollection(c.id)}
                            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                              isSelected
                                ? 'bg-emerald-silk text-ivory-pure shadow-md'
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
                    </div>
                  </div>

                  {/* Border filter chips for this category */}
                  {availableBorderFilters.length > 1 && (
                    <div className="mt-7 flex flex-wrap gap-2">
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
                              <span className="rounded-full bg-espresso/88 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-ivory-pure backdrop-blur-sm sm:px-2.5 sm:text-[10px]">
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
              Special new trending party wear Kubera Soft Silk Sarees with grand zari putta,
              contrasting rich pallu &amp; contrast blouse — direct manufacturer price.
            </p>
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
                    `Hi ${STORE_CONFIG.brandName}! I'm interested in your Kubera Soft Silk Sarees collection.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 transition hover:text-zari-bright"
                >
                  <MessageCircle className="h-4 w-4 text-zari-bright" />
                  <span className="price-num">{STORE_CONFIG.whatsappDisplay}</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-zari-bright" />
                <span>{STORE_CONFIG.location}</span>
              </li>
            </ul>
            <a
              href={buildWhatsAppUrl(
                `Hi ${STORE_CONFIG.brandName}! I'm interested in your Kubera Soft Silk Sarees collection.`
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
            <button
              onClick={() => setPolicyTab('shipping')}
              className="transition hover:text-zari-bright"
            >
              Shipping &amp; Delivery
            </button>
            <button
              onClick={() => setPolicyTab('returns')}
              className="transition hover:text-zari-bright"
            >
              Return &amp; Refund Policy
            </button>
            <button
              onClick={() => setPolicyTab('privacy')}
              className="transition hover:text-zari-bright"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => setPolicyTab('terms')}
              className="transition hover:text-zari-bright"
            >
              Terms &amp; Conditions
            </button>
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

      <LightboxModal
        saree={lightboxSaree}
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
