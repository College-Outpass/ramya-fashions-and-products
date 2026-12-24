import { useState, useEffect, useRef } from 'react'
import { ShoppingBag, Heart, Menu, X, User, ChevronDown, ArrowRight } from 'lucide-react'
import { COLLECTIONS, SAREE_SHADES, formatINR } from '../data/sarees'

const NAV_LINKS = [
  { label: 'Spotlight', href: '#compare' },
  { label: 'Shade Studio', href: '#shade-studio' },
  { label: 'Collection', href: '#collection', hasDropdown: true },
  { label: 'Craft', href: '#craft' },
]

export default function Navbar({
  bagCount,
  wishlistCount = 0,
  onOpenBag,
  onOpenWishlist,
  onOpenTracking,
  onSelectCategory,
  onOpenCategories,
  customerName,
}) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [desktopCatOpen, setDesktopCatOpen] = useState(false)
  const [mobileCatOpen, setMobileCatOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close desktop dropdown when clicking outside
  useEffect(() => {
    if (!desktopCatOpen) return
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDesktopCatOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [desktopCatOpen])

  const getCoverAndCount = (col) => {
    const items = SAREE_SHADES.filter((s) => s.collectionId === col.id)
    return {
      cover: items[0]?.image || col.coverImage,
      count: items.length || col.count || 0,
    }
  }

  const handlePickCategory = (colId) => {
    setDesktopCatOpen(false)
    setMenuOpen(false)
    setMobileCatOpen(false)
    if (onSelectCategory) {
      onSelectCategory(colId)
    } else {
      window.location.hash = '#collection'
    }
  }

  const handlePickAllCategories = () => {
    setDesktopCatOpen(false)
    setMenuOpen(false)
    setMobileCatOpen(false)
    if (onOpenCategories) {
      onOpenCategories()
    } else {
      window.location.hash = '#collection'
    }
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4">
      <nav
        className={`flex w-full max-w-6xl items-center justify-between rounded-full border px-4 py-2.5 transition-all duration-300 md:px-6 ${
          scrolled
            ? 'border-zari/30 bg-espresso/95 text-ivory-pure shadow-2xl shadow-espresso/20 backdrop-blur-lg'
            : 'border-espresso/12 bg-ivory-pure/90 text-espresso shadow-lg shadow-espresso/8 backdrop-blur-md'
        }`}
      >
        <a href="#top" className="group flex min-w-0 items-center gap-2 sm:gap-3">
          <img
            src="/brand-logo.jpg"
            alt="Ramya Fashions Logo"
            className={`h-9 w-9 shrink-0 rounded-full object-cover ring-2 transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10 ${
              scrolled
                ? 'ring-zari-bright/75 shadow-md shadow-zari/20'
                : 'ring-zari/65 shadow-md shadow-espresso/15'
            }`}
          />
          <div className="min-w-0 leading-none">
            <span
              className={`block font-brand text-[1rem] font-bold tracking-[0.12em] sm:text-[1.15rem] sm:tracking-[0.14em] ${
                scrolled ? 'text-zari-soft' : 'text-espresso'
              }`}
            >
              RAMYA
            </span>
            <span
              className={`mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[7.5px] font-semibold uppercase tracking-[0.12em] sm:text-[8.5px] sm:tracking-[0.22em] ${
                scrolled ? 'text-zari-bright/85' : 'text-zari-deep'
              }`}
            >
              <span className="hidden h-px w-3 bg-current opacity-60 sm:inline-block" />
              Fashions &amp; Products
              <span className="hidden h-px w-3 bg-current opacity-60 sm:inline-block" />
            </span>
          </div>
        </a>

        <div className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) =>
            link.hasDropdown ? (
              <div
                key={link.href}
                ref={dropdownRef}
                className="relative"
                onMouseEnter={() => setDesktopCatOpen(true)}
                onMouseLeave={() => setDesktopCatOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setDesktopCatOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${
                    scrolled
                      ? 'text-ivory-sand/90 hover:text-zari-bright'
                      : 'text-espresso-soft hover:text-zari-deep'
                  }`}
                  aria-expanded={desktopCatOpen}
                  aria-haspopup="menu"
                >
                  {link.label}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      desktopCatOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {desktopCatOpen && (
                  <div className="absolute left-1/2 top-full z-50 w-80 -translate-x-1/2 pt-3">
                    <div className="overflow-hidden rounded-3xl border border-zari/30 bg-ivory-pure p-2.5 text-espresso shadow-2xl shadow-espresso/20">
                      <button
                        type="button"
                        onClick={handlePickAllCategories}
                        className="mb-1.5 flex w-full items-center justify-between rounded-2xl bg-ivory-warm px-3.5 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-espresso transition hover:bg-emerald-silk hover:text-ivory-pure"
                      >
                        <span>All Categories ({COLLECTIONS.length})</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      <div className="max-h-72 space-y-1 overflow-y-auto pr-0.5">
                        {COLLECTIONS.map((col) => {
                          const { cover, count } = getCoverAndCount(col)
                          return (
                            <button
                              key={col.id}
                              type="button"
                              onClick={() => handlePickCategory(col.id)}
                              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-ivory-warm"
                            >
                              <img
                                src={cover}
                                alt={col.name}
                                className="h-11 w-11 shrink-0 rounded-xl object-cover object-top ring-1 ring-espresso/10"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-display text-sm font-bold text-espresso">
                                  {col.name}
                                </p>
                                <p className="text-[11px] font-medium text-espresso-muted">
                                  {count} shades ·{' '}
                                  <span className="price-num font-bold text-emerald-silk">
                                    {formatINR(col.offerPrice)}
                                  </span>
                                </p>
                              </div>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-espresso-muted/60" />
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <a
                key={link.href}
                href={link.href}
                className={`text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${
                  scrolled
                    ? 'text-ivory-sand/90 hover:text-zari-bright'
                    : 'text-espresso-soft hover:text-zari-deep'
                }`}
              >
                {link.label}
              </a>
            )
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onOpenTracking}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-[1.04] sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-wider ${
              scrolled
                ? 'border-ivory/25 text-ivory-sand hover:border-zari-bright hover:text-zari-bright'
                : 'border-espresso/20 text-espresso hover:border-emerald-silk hover:text-emerald-silk'
            }`}
            title="Track Order / Login"
            aria-label="Track Order"
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {customerName && customerName !== 'Guest' ? customerName.split(' ')[0] : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWishlist}
            className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition hover:scale-[1.04] ${
              scrolled
                ? 'border-ivory/25 text-ivory-sand hover:border-rose-400 hover:text-rose-300'
                : 'border-espresso/20 text-espresso hover:border-rose-500 hover:text-rose-600'
            }`}
            title="Saved Wishlist"
            aria-label={`Saved Wishlist (${wishlistCount})`}
          >
            <Heart
              className={`h-4 w-4 ${wishlistCount > 0 ? 'fill-rose-500 text-rose-500' : ''}`}
            />
            {wishlistCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9.5px] font-bold text-white shadow">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenBag}
            className={`relative flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition-all hover:scale-[1.03] active:scale-[0.98] sm:gap-2 sm:px-4 sm:text-xs ${
              scrolled
                ? 'bg-zari-bright text-espresso-deep hover:bg-zari-soft'
                : 'bg-emerald-silk text-ivory-pure shadow-md shadow-emerald-silk/25 hover:bg-emerald-deep'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Order Bag</span>
            <span className="sm:hidden">Bag</span>
            {bagCount > 0 && (
              <span
                className={`ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold ${
                  scrolled
                    ? 'bg-espresso-deep text-zari-bright'
                    : 'bg-zari-bright text-espresso-deep'
                }`}
              >
                {bagCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setMenuOpen((v) => !v)
              if (menuOpen) setMobileCatOpen(false)
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-current/20 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Three-Line Menu with Expandable Collection Categories Dropdown */}
      {menuOpen && (
        <div className="absolute inset-x-4 top-20 max-h-[75dvh] overflow-y-auto rounded-3xl border border-zari/25 bg-espresso p-4 text-ivory-pure shadow-2xl md:hidden">
          <div className="flex flex-col gap-1.5">
            {NAV_LINKS.map((link) =>
              link.hasDropdown ? (
                <div key={link.href} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => setMobileCatOpen((v) => !v)}
                    className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] transition-colors ${
                      mobileCatOpen
                        ? 'bg-emerald-silk text-zari-soft'
                        : 'text-ivory-sand hover:bg-emerald-silk hover:text-zari-soft'
                    }`}
                    aria-expanded={mobileCatOpen}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        mobileCatOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {mobileCatOpen && (
                    <div className="mt-1.5 space-y-1.5 rounded-2xl bg-espresso-deep/80 p-2">
                      <button
                        type="button"
                        onClick={handlePickAllCategories}
                        className="flex w-full items-center justify-between rounded-xl bg-zari-bright/15 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zari-bright transition hover:bg-zari-bright/25"
                      >
                        <span>All Categories ({COLLECTIONS.length})</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      {COLLECTIONS.map((col) => {
                        const { cover, count } = getCoverAndCount(col)
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => handlePickCategory(col.id)}
                            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10"
                          >
                            <img
                              src={cover}
                              alt={col.name}
                              className="h-10 w-10 shrink-0 rounded-lg object-cover object-top ring-1 ring-white/20"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-display text-sm font-bold text-ivory-pure">
                                {col.name}
                              </p>
                              <p className="text-[11px] text-ivory-sand/75">
                                {count} shades ·{' '}
                                <span className="price-num font-bold text-zari-bright">
                                  {formatINR(col.offerPrice)}
                                </span>
                              </p>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ivory-sand/50" />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-sand transition-colors hover:bg-emerald-silk hover:text-zari-soft"
                >
                  {link.label}
                </a>
              )
            )}
          </div>
        </div>
      )}
    </header>
  )
}
