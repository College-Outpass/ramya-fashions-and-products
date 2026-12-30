import { useEffect } from 'react'
import { X, Truck, ShieldAlert, Lock, FileText, MessageCircle, Mail } from 'lucide-react'
import { STORE_CONFIG, buildWhatsAppUrl } from '../data/sarees'

const TABS = [
  { id: 'shipping', label: 'Shipping & Delivery', icon: Truck },
  { id: 'returns', label: 'Return & Refund', icon: ShieldAlert },
  { id: 'privacy', label: 'Privacy Policy', icon: Lock },
  { id: 'terms', label: 'Terms & Conditions', icon: FileText },
]

export default function PolicyModal({ activeTab, onChangeTab, onClose }) {
  useEffect(() => {
    if (!activeTab) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeTab, onClose])

  if (!activeTab) return null

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none text-espresso">
              Store Policies
            </h2>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-zari-deep">
              {STORE_CONFIG.brandName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close policies"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-espresso/10 bg-ivory-warm/70 px-4 py-2.5 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  isActive
                    ? 'bg-emerald-silk text-ivory-pure shadow'
                    : 'bg-ivory-pure/80 text-espresso-soft hover:bg-ivory-pure hover:text-espresso'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-espresso-soft sm:px-6">
          {activeTab === 'shipping' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-silk/20 bg-emerald-soft/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-silk">
                  Estimated Delivery Time
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-espresso">
                  5 to 7 Working Days
                </p>
                <p className="mt-1 text-xs text-espresso-soft">
                  Across India after payment verification &amp; order dispatch (Sundays and public
                  holidays excluded).
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-lg font-bold text-espresso">Shipping Charges</h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-zari" />
                    <span>
                      <strong>1–2 Sarees:</strong> Flat <strong className="price-num">₹100</strong>{' '}
                      shipping across India.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-zari" />
                    <span>
                      <strong>3 or More Sarees:</strong> Flat{' '}
                      <strong className="price-num">₹150</strong> shipping across India.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-zari" />
                    <span>
                      <strong>3D Printed Products (Min. 4 pcs):</strong>{' '}
                      <strong className="price-num">₹50</strong> (4–10 pcs) ·{' '}
                      <strong className="price-num">₹100</strong> (11–20 pcs) ·{' '}
                      <strong className="price-num">₹150</strong> (21+ pcs).
                    </span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-espresso">
                  Packaging &amp; Tracking
                </h3>
                <p className="text-xs sm:text-sm">
                  Every saree is carefully inspected, neatly folded, and packed in a{' '}
                  <strong>protective saree cover</strong> to prevent transit dust or moisture. Once
                  dispatched, your courier tracking details will be shared on WhatsApp (
                  <span className="price-num font-semibold">{STORE_CONFIG.whatsappDisplay}</span>).
                </p>
                <p className="text-xs text-espresso-muted">
                  Please ensure your complete delivery address, landmark, and active 10-digit
                  mobile number are entered correctly at checkout. Remote/rural pincodes may take
                  an extra 1–2 working days depending on courier transit.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-red-200 bg-red-50/90 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-red-800">
                  Strict Return &amp; Refund Policy
                </p>
                <p className="mt-1 font-display text-xl font-bold text-red-950">
                  Accepted ONLY for Damaged or Defective Products
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-lg font-bold text-espresso">
                  Strictly NO Returns / Refunds For:
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />
                    <span>
                      <strong>Disliking the product</strong> or personal preference after delivery.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />
                    <span>
                      <strong>Color / shade expectations</strong> — slight shade variation may occur
                      due to phone/monitor brightness and photography lighting.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />
                    <span>
                      <strong>Change of mind</strong> or wrong shade selected at checkout.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-zari/45 bg-zari-soft/35 p-4 space-y-2">
                <h3 className="font-display text-lg font-bold text-espresso">
                  Mandatory Unboxing Video Proof
                </h3>
                <p className="text-xs sm:text-sm">
                  To claim a return or refund for a damaged/defective saree, a{' '}
                  <strong>continuous parcel-opening (unboxing) video is strictly mandatory</strong>:
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-silk" />
                    <span>
                      Record from <strong>start to finish</strong> showing the sealed parcel and{' '}
                      <strong>shipping label clearly</strong> before opening.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-silk" />
                    <span>
                      <strong>No pauses, no cuts, no edits</strong> anywhere in the video.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-silk" />
                    <span>
                      Show the <strong>damaged / defective area clearly without blur</strong> in
                      good lighting.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-silk" />
                    <span>
                      Share the video within <strong>24 hours of delivery</strong> along with your
                      Order Ref &amp; Payment ID.
                    </span>
                  </li>
                </ul>
              </div>

              <p className="text-xs sm:text-sm">
                <strong>Approval &amp; Refund:</strong> Refunds or exchanges are processed{' '}
                <strong>only after our team reviews and approves</strong> the submitted unboxing
                video. Requests without a clear, uncut unboxing video cannot be accepted. Approved
                refunds are credited back to the original payment method within{' '}
                <strong>5 to 7 working days</strong>.
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={buildWhatsAppUrl(
                    `Hi ${STORE_CONFIG.brandName}, I need assistance regarding an order / unboxing video claim.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-4 py-2 text-xs font-bold text-ivory-pure"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-zari-bright" />
                  WhatsApp Support
                </a>
                <a
                  href={`mailto:${STORE_CONFIG.email}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-espresso/20 bg-ivory-pure px-4 py-2 text-xs font-bold text-espresso"
                >
                  <Mail className="h-3.5 w-3.5 text-zari-deep" />
                  {STORE_CONFIG.email}
                </a>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-3 text-xs sm:text-sm">
              <h3 className="font-display text-lg font-bold text-espresso">Privacy Policy</h3>
              <p>
                <strong>{STORE_CONFIG.brandName}</strong> respects your privacy. Information
                collected during checkout — including your name, mobile number, email address,
                delivery address, city, state, and pincode — is used{' '}
                <strong>strictly to process, ship, email order receipts/tracking updates, and</strong>{' '}
                provide support for your orders.
              </p>
              <p>
                All online payments are securely handled by <strong>Razorpay</strong> using
                industry-standard encryption. We do <strong>not</strong> store your UPI PIN, card
                details, CVV, or banking passwords on our servers.
              </p>
              <p>
                We use Google Tag / Google Ads measurement to understand site performance and
                measure completed orders from our ads. We never sell, rent, or trade your personal
                information with third-party marketers. For any privacy queries, contact us at{' '}
                <a
                  href={`mailto:${STORE_CONFIG.email}`}
                  className="font-semibold text-emerald-silk underline"
                >
                  {STORE_CONFIG.email}
                </a>
                .
              </p>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-3 text-xs sm:text-sm">
              <h3 className="font-display text-lg font-bold text-espresso">
                Terms &amp; Conditions
              </h3>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                  <span>
                    All saree prices are listed in Indian Rupees (INR),{' '}
                    <strong>inclusive of 5% GST (HSN: {STORE_CONFIG.hsnCode})</strong>, and
                    exclusive of flat shipping charges (<span className="price-num">₹100</span> for
                    1–2 sarees, <span className="price-num">₹150</span> for 3+ sarees). GSTIN:{' '}
                    <span className="price-num font-semibold">{STORE_CONFIG.gstin}</span>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                  <span>
                    Orders are confirmed only upon successful, verified payment through Razorpay.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                  <span>
                    Estimated delivery is <strong>5 to 7 working days</strong> across India.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                  <span>
                    By placing an order, you agree to our strict{' '}
                    <strong>Return &amp; Refund Policy</strong> (damage/defect only with mandatory
                    uncut unboxing video proof).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zari" />
                  <span>
                    Uniform / bulk order availability and dispatch timelines are confirmed directly
                    over WhatsApp before payment.
                  </span>
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
