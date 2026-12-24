import { useState } from 'react'
import { MessageCircle, X, PackageSearch, Send } from 'lucide-react'
import { STORE_CONFIG, COLLECTIONS, SAREE_SHADES, formatINR, buildWhatsAppUrl } from '../data/sarees'

const PRICE_SUMMARY = COLLECTIONS.map(
  (c) => `${c.shortName} (${formatINR(c.offerPrice)}, MRP ${formatINR(c.mrp)})`
).join(', ')

const QUICK_REPLIES = [
  {
    id: 'price',
    label: '💰 Price & Shipping',
    reply: `Our live collections: ${PRICE_SUMMARY} — direct manufacturer price! Shipping is flat ₹100 for 1–2 sarees and ₹150 for 3+ sarees across India.`,
  },
  {
    id: 'delivery',
    label: '🚚 Delivery Time',
    reply:
      'We dispatch orders via DTDC, ST Courier, The Professional Couriers, or India Post. Estimated delivery is 5 to 7 working days across India.',
  },
  {
    id: 'return',
    label: '🔄 Return Policy',
    reply:
      'Returns are accepted strictly ONLY for damaged or defective products with a continuous, uncut, unpaused unboxing video from start to finish (no returns for dislike or color expectations).',
  },
  {
    id: 'track',
    label: '📦 Track My Order',
    action: 'track',
  },
  {
    id: 'bulk',
    label: '👗 Bulk / Wedding Orders',
    reply: `Yes! We welcome wedding, temple & group bulk orders across all ${SAREE_SHADES.length} shades (${COLLECTIONS.length} live collections). Tap below to chat with our team on WhatsApp for bulk pricing.`,
  },
]

export default function WhatsAppChatbot({ onOpenTracking }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: `Namaste! Welcome to ${STORE_CONFIG.brandName}. How can we help you today?`,
    },
  ])
  const [input, setInput] = useState('')

  const handleQuick = (item) => {
    if (item.action === 'track') {
      setOpen(false)
      onOpenTracking?.()
      return
    }
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: item.label },
      { from: 'bot', text: item.reply },
    ])
  }

  const handleSend = (e) => {
    e.preventDefault()
    const text = input.trim()
    if (!text) return
    window.open(
      buildWhatsAppUrl(`Hi ${STORE_CONFIG.brandName}! ${text}`),
      '_blank',
      'noopener,noreferrer'
    )
    setInput('')
  }

  return (
    <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6">
      {open && (
        <div className="mb-3 flex w-[calc(100vw-2rem)] max-w-xs flex-col overflow-hidden rounded-[1.6rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-emerald-silk px-4 py-3 text-ivory-pure">
            <div className="flex items-center gap-2.5">
              <img
                src="/brand-logo.jpg"
                alt="Ramya Fashions"
                className="h-9 w-9 rounded-full object-cover ring-1 ring-zari-bright"
              />
              <div className="leading-tight">
                <p className="font-display text-sm font-bold">Ramya Assistant</p>
                <p className="flex items-center gap-1 text-[10px] text-ivory-sand/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  Online · Replies on WhatsApp
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-ivory-pure transition hover:bg-white/20"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="max-h-60 space-y-2.5 overflow-y-auto bg-ivory-warm/50 p-3.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[88%] rounded-2xl px-3.5 py-2 leading-relaxed shadow-sm ${
                  m.from === 'bot'
                    ? 'bg-ivory-pure text-espresso'
                    : 'ml-auto bg-emerald-silk text-ivory-pure'
                }`}
              >
                {m.text}
              </div>
            ))}

            {/* Quick Replies */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_REPLIES.map((q) => (
                <button
                  key={q.id}
                  onClick={() => handleQuick(q)}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-silk/30 bg-ivory-pure px-2.5 py-1 text-[11px] font-semibold text-emerald-silk transition hover:bg-emerald-silk hover:text-ivory-pure"
                >
                  {q.action === 'track' && <PackageSearch className="h-3 w-3" />}
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Send straight to WhatsApp */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-1.5 border-t border-espresso/10 bg-ivory-pure p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask on WhatsApp..."
              className="flex-1 rounded-full border border-espresso/15 bg-ivory px-3.5 py-2 text-xs outline-none focus:border-emerald-silk"
            />
            <button
              type="submit"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-silk text-ivory-pure transition hover:bg-emerald-deep"
              aria-label="Send message on WhatsApp"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="group ml-auto flex items-center gap-2 rounded-full bg-emerald-silk px-4 py-3 text-xs font-bold text-ivory-pure shadow-2xl shadow-emerald-silk/40 ring-2 ring-zari-bright/60 transition hover:scale-105 hover:bg-emerald-deep"
        aria-label="Open WhatsApp enquiry assistant"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <>
            <MessageCircle className="h-5 w-5 text-zari-bright" />
            <span className="hidden sm:inline">Enquire</span>
          </>
        )}
      </button>
    </div>
  )
}
