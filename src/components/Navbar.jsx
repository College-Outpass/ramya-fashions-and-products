import { useState, useEffect } from 'react'
import { ShoppingBag, Heart, Menu, X, User } from 'lucide-react'
import { STORE_CONFIG } from '../data/sarees'

const NAV_LINKS = [
  { label: 'Spotlight', href: '#compare' },
  { label: 'Shade Studio', href: '#shade-studio' },
  { label: 'Collection', href: '#collection' },
  { label: 'Craft', href: '#craft' },
]

export default function Navbar({
  bagCount,
  wishlistCount = 0,
  onOpenBag,
  onOpenWishlist,
  onOpenTracking,
  customerName,
}) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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
          {NAV_LINKS.map((link) => (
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
          ))}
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
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-current/20 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="absolute inset-x-4 top-20 rounded-3xl border border-zari/25 bg-espresso p-5 text-ivory-pure shadow-2xl md:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-ivory-sand transition-colors hover:bg-emerald-silk hover:text-zari-soft"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
