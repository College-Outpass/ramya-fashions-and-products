import { useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'

const FAQS = [
  {
    q: 'What are the saree prices at Ramya Fashions and Products?',
    a: 'All prices are direct from manufacturer and inclusive of all taxes (GST): Kubera Pattu Sarees ₹899, Kubera Soft Silk Sarees ₹999, Semi Soft Silk Sarees ₹999, Kubera Silk Fancy Sarees ₹1,099, and Soft Silk Sarees ₹1,099. 3D printed devotional & return gifts start at ₹80 per piece (min. 4 pieces).',
  },
  {
    q: 'Do all silk sarees come with a blouse piece?',
    a: 'Yes. Every saree arrives with a richly woven pallu and an unstitched matching or contrast blouse piece, exactly as shown in the product photos.',
  },
  {
    q: 'What are your pan-India shipping charges and delivery time?',
    a: 'Orders are delivered pan-India within 5–7 working days. Flat shipping for sarees is ₹100 (1–2 sarees) and ₹150 (3+ sarees). For 3D printed products, shipping is ₹50 (4–10 pcs), ₹100 (11–20 pcs), and ₹150 (21+ pcs).',
  },
  {
    q: 'Do you accept bulk or uniform wedding saree orders?',
    a: 'Yes! We specialize in matching uniform sarees and bulk 3D return gifts (Kumkum Bharana, Hanuman keychains, LED tea light holders) for weddings, festivals, and temple events. Message us on WhatsApp at +91 95151 89060 for quick availability.',
  },
  {
    q: 'What is your return and refund policy?',
    a: 'Returns are accepted strictly for damaged or defective items only. An uncut, continuous start-to-end unboxing video without pause, cuts, or blur is mandatory as proof.',
  },
]

export default function FaqSeoSection() {
  const [openIdx, setOpenIdx] = useState(0)

  return (
    <section
      id="faq"
      className="border-t border-zari/20 bg-ivory px-5 py-16 text-espresso md:px-8 md:py-20"
    >
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zari/35 bg-ivory-pure px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-zari-deep">
            <HelpCircle className="h-3.5 w-3.5" />
            Quick Answers
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-espresso sm:text-4xl md:text-5xl">
            Frequently Asked <span className="zari-text italic">Questions</span>
          </h2>
          <p className="mt-2.5 text-sm text-espresso-muted md:text-base">
            Everything you need to know about our Kubera Soft Silk, Fancy, Pattu sarees, 3D return
            gifts, GST-inclusive pricing, and pan-India delivery.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx
            return (
              <div
                key={item.q}
                className={`overflow-hidden rounded-2xl border bg-ivory-pure transition ${
                  isOpen ? 'border-zari/60 shadow-md shadow-espresso/5' : 'border-espresso/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <h3 className="font-display text-base font-bold text-espresso sm:text-lg">
                    {item.q}
                  </h3>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-zari-deep transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-espresso/5 px-5 pb-4 pt-3 text-sm leading-relaxed text-espresso-muted">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
