import { useState, useEffect, useMemo } from 'react'
import {
  Instagram,
  Share2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Search,
  RefreshCw,
  Check,
  X,
} from 'lucide-react'
import { STORE_CONFIG, COLLECTIONS, SAREE_SHADES, formatINR, getSareePrice } from '../data/sarees'

function hashString(str = '') {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

function summarizeShades(selectedSarees) {
  const names = selectedSarees.map((s) => s.name).filter(Boolean)
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names[0]}, ${names[1]} & ${names[2]}`
}

function summarizeBorders(selectedSarees) {
  const borders = [
    ...new Set(
      selectedSarees
        .map((s) => String(s.borderFamily || '').replace(/\s*border$/i, '').trim())
        .filter(Boolean)
    ),
  ]
  if (borders.length === 0) return 'contrast zari'
  if (borders.length === 1) return borders[0].toLowerCase()
  return `${borders.slice(0, 2).join(' & ').toLowerCase()}`
}

function pickSeoHashtags(selectedSarees, seedNum = 0) {
  const colText = selectedSarees
    .map((s) => `${s.collectionName || ''} ${s.collectionId || ''}`.toLowerCase())
    .join(' ')

  if (colText.includes('pattu')) {
    const sets = [
      '#SilkSarees #KuberaPattu #PattuSarees #SouthIndianSarees #RamyaFashions',
      '#KuberaPattu #WeddingSarees #ZariBorderSaree #IndianEthnicWear #RamyaFashions',
      '#PattuSarees #FestiveSarees #TraditionalSilk #SareeLoveIndia #RamyaFashions',
    ]
    return sets[seedNum % sets.length]
  }
  if (colText.includes('fancy')) {
    const sets = [
      '#SilkSarees #KuberaSilkSaree #DesignerSilkSaree #SouthIndianSarees #RamyaFashions',
      '#FancySilkSaree #PartyWearSaree #GoldZariWeave #EthnicFashionIndia #RamyaFashions',
      '#KuberaSilkFancy #FestiveLook #SareeCollection #IndianBoutique #RamyaFashions',
    ]
    return sets[seedNum % sets.length]
  }
  if (colText.includes('semi')) {
    const sets = [
      '#SilkSarees #SemiSoftSilk #SoftSilkSaree #SouthIndianSarees #RamyaFashions',
      '#SemiSoftSilk #LightweightSilk #FestiveSarees #ZariWorkSaree #RamyaFashions',
      '#SoftSilkSarees #WeddingGuestLook #KolamButta #SareeShoppingIndia #RamyaFashions',
    ]
    return sets[seedNum % sets.length]
  }
  const sets = [
    '#SilkSarees #KuberaSilkSaree #SoftSilkSaree #SouthIndianSarees #RamyaFashions',
    '#SoftSilkSarees #PartyWearSilk #ZariPuttaSaree #EthnicWearIndia #RamyaFashions',
    '#KuberaSoftSilk #FestiveDrape #SouthIndianBride #BoutiqueSarees #RamyaFashions',
  ]
  return sets[seedNum % sets.length]
}

function buildAutoCaption(selectedSarees, seedOffset = 0) {
  if (!selectedSarees || selectedSarees.length === 0) return ''
  const colNames = [...new Set(selectedSarees.map((s) => s.collectionName || 'Soft Silk Sarees'))]
  const colLabel = colNames.join(' & ')
  const shippingFee = STORE_CONFIG.shippingFeeUpTo2 || 100
  const getTotalWithShipping = (s) => getSareePrice(s) + (s?.is3DProduct ? 50 : shippingFee)
  const prices = selectedSarees.map((s) => getTotalWithShipping(s)).filter(Boolean)
  const minPrice = prices.length ? Math.min(...prices) : null
  const maxPrice = prices.length ? Math.max(...prices) : null
  const priceHeadline =
    minPrice && maxPrice
      ? minPrice === maxPrice
        ? `at just ${formatINR(minPrice)} (shipping included)`
        : `from ${formatINR(minPrice)} – ${formatINR(maxPrice)} (shipping included)`
      : ''

  const first = selectedSarees[0]
  const count = selectedSarees.length
  const shadeList = summarizeShades(selectedSarees)
  const borderHint = summarizeBorders(selectedSarees)
  const seedKey = `${selectedSarees.map((s) => s.code).join(',')}|${seedOffset}`
  const h = hashString(seedKey)

  const multiHeadings = [
    `✨ Just Dropped: ${colLabel} (${count} Shades) ${priceHeadline}`,
    `💫 Handpicked ${colLabel} — Featuring ${first.name || first.code} & More ${priceHeadline}`,
    `🌸 Festive Favourite: ${count} New ${colLabel} Picks ${priceHeadline}`,
    `👑 Direct From Loom: ${colLabel} in ${borderHint} Hues ${priceHeadline}`,
    `🎀 Party-Ready ${colLabel} — ${count} Rich Color Combinations ${priceHeadline}`,
    `✨ Spotlight on ${first.name || first.code} + ${count - 1} More ${colLabel} Shades`,
    `💛 Timeless Grace: ${count} ${colLabel} Designs ${priceHeadline}`,
    `🌺 Wedding Season Special: ${colLabel} ${priceHeadline}`,
  ]

  const singleHeadings = [
    `✨ ${first.name || first.code} — ${colLabel} ${priceHeadline}`,
    `💫 Spotlight Shade: ${first.name || first.code} (${first.code}) ${priceHeadline}`,
    `🌸 Drape Perfection: ${first.name || first.code} in ${colLabel}`,
    `👑 Back in Focus: ${first.name || first.code} — Only ${formatINR(getTotalWithShipping(first))} (shipping included)`,
    `🎀 Stand Out in ${first.name || first.code} | ${colLabel}`,
  ]

  const multiIntros = [
    `Meet our latest edit starring ${shadeList}. Each saree brings together shimmering zari woven borders, a rich contrast pallu, and a soft lightweight fall — made to turn heads at weddings and family celebrations.`,
    `Looking for effortless silk elegance without the showroom markup? These ${count} handpicked ${colLabel} picks highlight ${shadeList} with intricate zari detailing and matching contrast blouse pieces.`,
    `From temple mornings to evening receptions, ${shadeList} bring vibrant colour and timeless South Indian charm. Woven with smooth drape and radiant finish across all ${count} shades shown here.`,
    `A closer look at ${count} buyer-favourite ${colLabel} combinations — led by ${shadeList}. Featuring ${borderHint} border accents, rich pallu shine, and direct manufacturer pricing.`,
    `Style meets comfort in this ${colLabel} showcase! Swipe through ${shadeList} and pick your signature festive shade — complete with grand zari work and crisp boutique finishing.`,
    `Freshly curated for brides, bridesmaids, and festive gifting: ${count} radiant shades including ${shadeList}. Lightweight to carry all day, yet grand enough for every big occasion.`,
    `Rich hues, luminous zari, and an easy soft drape — that's what makes these ${colLabel} beauties special. Featured in this set: ${shadeList}.`,
    `Can't pick just one colour? We've paired ${count} standout ${colLabel} shades together — starting with ${shadeList}. Each comes ready with a matching contrast blouse piece.`,
  ]

  const singleIntros = [
    `Make a graceful entrance in ${first.name || first.code} from our ${colLabel} line. Designed with ${borderHint} charm, crisp zari weaving, and a soft, comfortable fall for long festive hours.${first.description ? `\n\n${first.description}` : ''}`,
    `If classic elegance is your vibe, ${first.name || first.code} deserves a spot in your wardrobe. Smooth texture, radiant pallu sheen, and direct manufacturer pricing at ${formatINR(getTotalWithShipping(first))} (shipping included).${first.description ? `\n\n${first.description}` : ''}`,
    `A true showstopper for weddings, poojas, and special gatherings — ${first.name || first.code} (${first.code}) pairs rich traditional motifs with an easy lightweight drape.${first.description ? `\n\n${first.description}` : ''}`,
    `One shade that never goes out of style: ${first.name || first.code}. Complete with lustrous zari border detailing and a matching contrast blouse piece, ready to ship across India.${first.description ? `\n\n${first.description}` : ''}`,
  ]

  const ctas = [
    'Which shade is your favourite? Comment its code below or tap the link to order!',
    'Save this post for your next festive look — limited pieces ready per shade.',
    'DM or WhatsApp us your saree code to book before your favourite shade sells out!',
    'Tell us your top pick (1–10) in the comments! Bulk & single orders welcome.',
    'Love a shade? Screenshot & WhatsApp us for instant booking assistance.',
  ]

  const heading = (
    count === 1
      ? singleHeadings[h % singleHeadings.length]
      : multiHeadings[h % multiHeadings.length]
  ).trim()

  const intro =
    count === 1
      ? singleIntros[(h >> 3) % singleIntros.length]
      : multiIntros[(h >> 3) % multiIntros.length]

  const cta = ctas[(h >> 6) % ctas.length]

  const lines = selectedSarees.slice(0, 10).map((s) => {
    const price = formatINR(getTotalWithShipping(s))
    return `• ${s.code}${s.name ? ` — ${s.name}` : ''} | ${price} (shipping included)`
  })

  const orderLink =
    count === 1
      ? `https://www.ramyafashionsandproducts.in/?saree=${encodeURIComponent(first.code)}`
      : 'https://www.ramyafashionsandproducts.in'

  const whatsapp = STORE_CONFIG.whatsappDisplay || '+91 95151 89060'

  return [
    heading,
    '',
    intro,
    '',
    ...lines,
    '',
    cta,
    '🚚 Shipping included · Delivery in 5–7 working days across India',
    `🛍️ Order online: ${orderLink}`,
    `📲 WhatsApp enquiry: ${whatsapp}`,
    '',
    pickSeoHashtags(selectedSarees, h >> 2),
  ].join('\n')
}

export default function AdminSocialTab({ adminHeaders, flashNotice }) {
  const [status, setStatus] = useState(null) // { hasToken, hasInstagram, hasFacebook, igProfile, fbPage }
  const [postedMap, setPostedMap] = useState({})
  const [checking, setChecking] = useState(true)
  const [category, setCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedCodes, setSelectedCodes] = useState([])
  const [postToInstagram, setPostToInstagram] = useState(true)
  const [postToFacebook, setPostToFacebook] = useState(true)
  const [caption, setCaption] = useState('')
  const [captionTouched, setCaptionTouched] = useState(false)
  const [captionSeed, setCaptionSeed] = useState(0)
  const [posting, setPosting] = useState(false)
  const [postResult, setPostResult] = useState(null)

  const verifyConnection = async () => {
    setChecking(true)
    try {
      const r = await fetch('/api/social-post?verify=1', { headers: adminHeaders() })
      const data = await r.json().catch(() => ({}))
      if (r.ok) {
        setStatus(data)
        if (data.postedMap) setPostedMap(data.postedMap)
      } else {
        setStatus({ error: data.error || `HTTP ${r.status}` })
      }
    } catch {
      setStatus({ error: 'Network error checking Meta connection.' })
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    verifyConnection()
  }, [])

  const filteredSarees = useMemo(() => {
    const q = search.trim().toLowerCase()
    return SAREE_SHADES.filter((s) => {
      if (category !== 'all' && s.collectionId !== category) return false
      if (!q) return true
      return (
        String(s.code || '').toLowerCase().includes(q) ||
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.collectionName || '').toLowerCase().includes(q)
      )
    })
  }, [category, search])

  const selectedSarees = useMemo(
    () =>
      selectedCodes
        .map((code) => SAREE_SHADES.find((s) => s.code === code))
        .filter(Boolean),
    [selectedCodes]
  )

  useEffect(() => {
    if (!captionTouched) {
      setCaption(buildAutoCaption(selectedSarees, captionSeed))
    }
  }, [selectedSarees, captionTouched, captionSeed])

  const toggleCode = (code) => {
    setPostResult(null)
    setSelectedCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code)
      if (prev.length >= 10) {
        flashNotice?.('Instagram carousels allow up to 10 photos per post.')
        return prev
      }
      return [...prev, code]
    })
  }

  const selectUnpostedTen = () => {
    const unposted = filteredSarees
      .filter((s) => !postedMap[s.code])
      .slice(0, 10)
      .map((s) => s.code)
    if (unposted.length === 0) {
      flashNotice?.('All sarees in this filter are already posted!')
      return
    }
    setCaptionTouched(false)
    setPostResult(null)
    setSelectedCodes(unposted)
  }

  const handlePublish = async () => {
    if (selectedSarees.length === 0) {
      flashNotice?.('Select at least 1 saree to post.')
      return
    }
    if (!postToInstagram && !postToFacebook) {
      flashNotice?.('Turn on Instagram and/or Facebook Page.')
      return
    }

    setPosting(true)
    setPostResult(null)
    try {
      const images = selectedSarees.map((s) => s.image).filter(Boolean)
      const codes = selectedSarees.map((s) => s.code)
      const r = await fetch('/api/social-post', {
        method: 'POST',
        headers: adminHeaders(undefined, true),
        body: JSON.stringify({
          images,
          codes,
          caption,
          postToInstagram,
          postToFacebook,
        }),
      })
      const data = await r.json().catch(() => ({}))
      setPostResult(data)
      if (data.postedMap) setPostedMap(data.postedMap)
      if (data.ok) {
        flashNotice?.('Published to social media!')
        setSelectedCodes([])
        setCaptionTouched(false)
        setCaptionSeed((n) => n + 1)
      } else {
        flashNotice?.(data.error || 'Could not publish — check details below.')
      }
    } catch {
      setPostResult({ ok: false, error: 'Network error while posting.' })
    } finally {
      setPosting(false)
    }
  }

  const igConnected = status?.hasInstagram && status?.igProfile && !status.igProfile.error
  const fbConnected = status?.hasFacebook && status?.fbPage && !status.fbPage.error

  return (
    <div className="space-y-6">
      {/* Connection Status Card */}
      <section className="rounded-3xl border border-zari/30 bg-gradient-to-br from-ivory-pure via-ivory-warm to-emerald-soft/20 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep">
              <Share2 className="h-3.5 w-3.5" />
              1-Click Social Publisher
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-espresso">
              Post Sarees to Instagram &amp; Facebook Page
            </h3>
            <p className="mt-1 text-xs text-espresso-soft">
              Select 1 saree for a single post, or up to 10 sarees for a carousel. Your website photos and auto-caption are used directly.
            </p>
          </div>

          <button
            type="button"
            onClick={verifyConnection}
            disabled={checking}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-espresso/15 bg-ivory-pure px-4 py-2 text-xs font-bold text-espresso transition hover:bg-ivory-warm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            Check Connection
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
          {checking ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ivory-pure px-3.5 py-1.5 font-semibold text-espresso-soft">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Verifying Meta tokens...
            </span>
          ) : (
            <>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold ${
                  igConnected
                    ? 'bg-emerald-soft text-emerald-silk'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {igConnected ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Instagram: @{status.igProfile.username || status.igProfile.name || 'Connected'}
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    Instagram: {status?.igProfile?.error || (!status?.hasInstagram ? 'Not configured in Vercel' : 'Check token')}
                  </>
                )}
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold ${
                  fbConnected
                    ? 'bg-emerald-soft text-emerald-silk'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {fbConnected ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Facebook: {status.fbPage.name || 'Connected'}
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    Facebook: {status?.fbPage?.error || (!status?.hasFacebook ? 'Not configured in Vercel' : 'Check token')}
                  </>
                )}
              </span>
            </>
          )}
        </div>
      </section>

      {/* Main Composer Grid */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        {/* Left: Saree Picker */}
        <section className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="font-display text-xl font-bold text-espresso">
              1. Pick Sarees ({selectedCodes.length}/10)
            </h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={selectUnpostedTen}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-soft px-3 py-1.5 text-[11px] font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
              >
                <Sparkles className="h-3 w-3" />
                Select Next 10 Unposted
              </button>
              {selectedCodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCodes([])
                    setCaptionTouched(false)
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-espresso/15 px-3 py-1.5 text-[11px] font-bold text-espresso-soft hover:bg-ivory-warm"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-espresso-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saree code, name or color..."
                className="w-full rounded-full border border-espresso/15 bg-ivory py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-silk"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-full border border-espresso/15 bg-ivory px-3.5 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
            >
              <option value="all">All Collections ({SAREE_SHADES.length})</option>
              {COLLECTIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 grid max-h-[520px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
            {filteredSarees.map((s) => {
              const selectedIdx = selectedCodes.indexOf(s.code)
              const isSelected = selectedIdx !== -1
              const posted = postedMap[s.code]
              return (
                <button
                  key={s.code}
                  type="button"
                  onClick={() => toggleCode(s.code)}
                  className={`group relative overflow-hidden rounded-2xl border text-left transition ${
                    isSelected
                      ? 'border-emerald-silk bg-emerald-soft/40 ring-2 ring-emerald-silk/30'
                      : 'border-espresso/10 bg-ivory-warm/40 hover:border-zari'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-ivory-warm">
                    <img
                      src={s.image}
                      alt={s.name || s.code}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {isSelected && (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-silk text-xs font-bold text-ivory-pure shadow">
                        {selectedIdx + 1}
                      </span>
                    )}
                    {posted && (
                      <div className="absolute bottom-1.5 left-1.5 flex gap-1">
                        {posted.instagram_id && (
                          <span className="rounded-full bg-emerald-silk/90 px-1.5 py-0.5 text-[9px] font-bold text-ivory-pure">
                            IG ✓
                          </span>
                        )}
                        {posted.facebook_id && (
                          <span className="rounded-full bg-blue-700/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                            FB ✓
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-bold text-espresso">{s.code}</p>
                    <p className="truncate text-[10px] text-espresso-muted">
                      {formatINR(getSareePrice(s))}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* Right: Caption & Publish */}
        <section className="flex flex-col gap-4 rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
          <h4 className="font-display text-xl font-bold text-espresso">
            2. Caption &amp; Publish
          </h4>

          {/* Selected Strip */}
          {selectedSarees.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {selectedSarees.map((s, idx) => (
                <div key={s.code} className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-zari/40">
                  <img src={s.image} alt={s.code} className="h-full w-full object-cover" />
                  <span className="absolute left-0.5 top-0.5 rounded-full bg-espresso/85 px-1 text-[9px] font-bold text-ivory-pure">
                    {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-espresso/15 bg-ivory-warm/50 px-4 py-6 text-center text-xs text-espresso-muted">
              Select 1–10 sarees on the left to build your Instagram / Facebook post.
            </div>
          )}

          {/* Platform Toggles */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPostToInstagram((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                postToInstagram
                  ? 'border-emerald-silk bg-emerald-silk text-ivory-pure'
                  : 'border-espresso/15 bg-ivory text-espresso-soft'
              }`}
            >
              {postToInstagram && <Check className="h-3.5 w-3.5" />}
              <Instagram className="h-3.5 w-3.5" />
              Instagram
            </button>
            <button
              type="button"
              onClick={() => setPostToFacebook((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                postToFacebook
                  ? 'border-emerald-silk bg-emerald-silk text-ivory-pure'
                  : 'border-espresso/15 bg-ivory text-espresso-soft'
              }`}
            >
              {postToFacebook && <Check className="h-3.5 w-3.5" />}
              <Share2 className="h-3.5 w-3.5" />
              Facebook Page
            </button>
          </div>

          {/* Caption Editor */}
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                Caption
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={selectedSarees.length === 0}
                  onClick={() => {
                    const nextSeed = captionSeed + 1
                    setCaptionSeed(nextSeed)
                    setCaptionTouched(false)
                    setCaption(buildAutoCaption(selectedSarees, nextSeed))
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-silk/30 bg-emerald-soft/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure disabled:opacity-40"
                >
                  <Sparkles className="h-3 w-3" />
                  New Unique Caption
                </button>
                {captionTouched && (
                  <button
                    type="button"
                    onClick={() => {
                      setCaptionTouched(false)
                      setCaption(buildAutoCaption(selectedSarees, captionSeed))
                    }}
                    className="text-[10px] font-bold text-emerald-silk underline"
                  >
                    Reset auto-caption
                  </button>
                )}
              </div>
            </div>
            <textarea
              rows={9}
              value={caption}
              onChange={(e) => {
                setCaptionTouched(true)
                setCaption(e.target.value)
              }}
              placeholder="Select sarees to auto-generate a caption with prices, codes & link..."
              className="w-full rounded-2xl border border-espresso/15 bg-ivory p-3 text-xs leading-relaxed outline-none focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
            />
            <p className="mt-1 text-right text-[10px] text-espresso-muted">
              {caption.length}/2200 characters
            </p>
          </div>

          {/* Publish Button */}
          <button
            type="button"
            disabled={posting || selectedSarees.length === 0}
            onClick={handlePublish}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg shadow-emerald-silk/20 transition hover:bg-emerald-deep disabled:opacity-50"
          >
            {posting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Publishing {selectedSarees.length === 1 ? 'photo' : `${selectedSarees.length}-photo carousel`}...
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-zari-bright" />
                Post Now ({selectedSarees.length}{' '}
                {selectedSarees.length === 1 ? 'photo' : 'photos'})
              </>
            )}
          </button>

          {/* Publish Result */}
          {postResult && (
            <div className="space-y-2 rounded-2xl border border-espresso/10 bg-ivory-warm p-3.5 text-xs">
              {postResult.error && (
                <p className="font-semibold text-red-700">{postResult.error}</p>
              )}
              {postResult.instagram && (
                <p
                  className={`flex items-start gap-2 font-semibold ${
                    postResult.instagram.ok ? 'text-emerald-silk' : 'text-red-700'
                  }`}
                >
                  {postResult.instagram.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>
                    Instagram:{' '}
                    {postResult.instagram.ok
                      ? `Published! (ID: ${postResult.instagram.id})`
                      : postResult.instagram.error}
                  </span>
                </p>
              )}
              {postResult.facebook && (
                <p
                  className={`flex items-start gap-2 font-semibold ${
                    postResult.facebook.ok ? 'text-emerald-silk' : 'text-red-700'
                  }`}
                >
                  {postResult.facebook.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>
                    Facebook Page:{' '}
                    {postResult.facebook.ok
                      ? `Published! (ID: ${postResult.facebook.id})`
                      : postResult.facebook.error}
                  </span>
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
