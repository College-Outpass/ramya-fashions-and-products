import { ShieldCheck, PackageCheck, Sparkles, Instagram, MessageCircle, HeartHandshake } from 'lucide-react'
import { STORE_CONFIG, buildWhatsAppUrl } from '../data/sarees'

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Direct from Loom',
    desc: 'Every saree is sourced directly from our manufacturing network — no middleman or boutique markups.',
  },
  {
    icon: PackageCheck,
    title: 'Hand-Checked & Protected',
    desc: 'Each order is inspected before folding into a protective saree cover for safe pan-India delivery.',
  },
  {
    icon: HeartHandshake,
    title: 'Real WhatsApp Support',
    desc: 'Quick human help for shade matching, group/wedding bulk quantities, and live courier tracking.',
  },
]

export default function CustomerTrustSection() {
  return (
    <section className="relative bg-ivory-warm/60 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-zari-deep">
            <Sparkles className="h-3.5 w-3.5" />
            Happy Drapes &amp; Promise
          </span>
          <h2 className="mt-2 font-display text-4xl font-bold leading-tight text-espresso md:text-5xl">
            Why shoppers trust <span className="zari-text italic">Ramya.</span>
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {TRUST_PILLARS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-[1.6rem] border border-zari/25 bg-ivory-pure p-6 shadow-md shadow-espresso/5 transition hover:-translate-y-1 hover:border-zari/55"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-silk text-zari-bright shadow">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold text-espresso">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-espresso-muted">{item.desc}</p>
              </div>
            )
          })}
        </div>

        {/* Community / Share Your Drape banner */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[1.8rem] border border-espresso/12 bg-ivory-pure p-6 text-center shadow-sm sm:flex-row sm:text-left">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-zari-deep">
              Share Your Drape
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-espresso">
              Received your saree? Tag us or send your photo!
            </p>
            <p className="mt-1 text-xs text-espresso-muted">
              See real draped videos &amp; latest shade drops daily on Instagram{' '}
              <strong className="text-espresso">{STORE_CONFIG.instagramHandle}</strong>.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-2.5">
            <a
              href={STORE_CONFIG.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-espresso bg-ivory px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-espresso transition hover:bg-espresso hover:text-ivory-pure"
            >
              <Instagram className="h-4 w-4" />
              Follow Us
            </a>
            <a
              href={buildWhatsAppUrl(
                `Hi ${STORE_CONFIG.brandName}! Sharing my feedback / saree drape photo:`
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-ivory-pure shadow transition hover:bg-emerald-deep"
            >
              <MessageCircle className="h-4 w-4 text-zari-bright" />
              Send Feedback
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
