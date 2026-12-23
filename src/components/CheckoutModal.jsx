import { useState, useMemo } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  X,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Smartphone,
  ShieldCheck,
  MessageCircle,
  MapPin,
} from 'lucide-react'
import { STORE_CONFIG, formatINR, buildWhatsAppUrl } from '../data/sarees'

function generateOrderId() {
  const d = new Date()
  const yy = String(d.getFullYear()).slice(-2)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `RF-${yy}${mm}${dd}-${rand}`
}

export default function CheckoutModal({ isOpen, onClose, items, onOrderComplete }) {
  const [step, setStep] = useState('address') // 'address' | 'payment' | 'confirmed'
  const [orderId] = useState(() => generateOrderId())
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })
  const [utr, setUtr] = useState('')
  const [error, setError] = useState('')

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = totalQty * STORE_CONFIG.offerPrice
  const shipping = totalQty > 0 ? STORE_CONFIG.flatShippingFee : 0
  const grandTotal = subtotal + shipping

  const upiConfigured = Boolean(STORE_CONFIG.upiId && STORE_CONFIG.upiId.includes('@'))

  const upiUri = useMemo(() => {
    const params = new URLSearchParams({
      pa: STORE_CONFIG.upiId || 'YOUR_UPI_ID@upi',
      pn: STORE_CONFIG.upiPayeeName || STORE_CONFIG.brandName,
      am: grandTotal.toFixed(2),
      cu: 'INR',
      tn: `Order ${orderId} - ${STORE_CONFIG.shortName}`,
    })
    return `upi://pay?${params.toString()}`
  }, [grandTotal, orderId])

  if (!isOpen) return null

  const handleClose = () => {
    if (step === 'confirmed') {
      onOrderComplete()
    }
    setStep('address')
    setError('')
    onClose()
  }

  const handleAddressNext = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Please enter your full name.')
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, '').slice(-10))) {
      return setError('Please enter a valid 10-digit mobile number.')
    }
    if (form.address.trim().length < 8) return setError('Please enter your complete delivery address.')
    if (!form.city.trim() || !form.state.trim()) return setError('Please enter your city and state.')
    if (!/^\d{6}$/.test(form.pincode.trim())) return setError('Please enter a valid 6-digit pincode.')
    setError('')
    setStep('payment')
  }

  const handleCopyUpi = async () => {
    if (!upiConfigured) return
    try {
      await navigator.clipboard.writeText(STORE_CONFIG.upiId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Fallback ignored
    }
  }

  const handleConfirmOrder = (e) => {
    e.preventDefault()
    const cleanUtr = utr.trim()
    if (cleanUtr.length < 8) {
      return setError('Please enter your 12-digit UPI UTR / Transaction Reference ID after payment.')
    }
    setError('')
    setStep('confirmed')
  }

  const buildReceiptMessage = () => {
    const lines = [
      `*NEW PAID ORDER — ${orderId}*`,
      `${STORE_CONFIG.brandName}`,
      '',
      '*Items:*',
      ...items.map(
        (item, idx) =>
          `${idx + 1}. ${item.saree.name} (${item.saree.code}) × ${item.qty} = ${formatINR(item.qty * STORE_CONFIG.offerPrice)}`
      ),
      '',
      `Subtotal: ${formatINR(subtotal)}`,
      shipping > 0 ? `Shipping: ${formatINR(shipping)}` : 'Shipping: Confirmed separately',
      `*Total Paid: ${formatINR(grandTotal)}*`,
      `UPI UTR / Ref ID: *${utr.trim()}*`,
      '',
      '*Delivery Address:*',
      `${form.name} (${form.phone})`,
      `${form.address}`,
      `${form.city}, ${form.state} - ${form.pincode}`,
      '',
      'Please confirm payment receipt and share dispatch tracking!',
    ]
    return lines.join('\n')
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={handleClose} />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {step === 'payment' && (
              <button
                onClick={() => {
                  setError('')
                  setStep('address')
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
                aria-label="Back to address"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
                {step === 'address' && 'Delivery Details'}
                {step === 'payment' && 'Pay via UPI (0% Fee)'}
                {step === 'confirmed' && 'Order Submitted!'}
              </h2>
              <p className="mt-1 text-[11px] font-medium text-espresso-muted">
                Order ID: <span className="price-num font-bold text-espresso">{orderId}</span>
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close checkout"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Compact Order Summary Strip */}
          {step !== 'confirmed' && (
            <div className="mb-5 flex items-center justify-between rounded-2xl border border-zari/30 bg-ivory-warm/80 px-4 py-3">
              <div className="text-xs text-espresso-soft">
                <span className="font-bold text-espresso">{totalQty} Saree{totalQty > 1 ? 's' : ''}</span>
                {shipping > 0 && <span> · incl. {formatINR(shipping)} shipping</span>}
              </div>
              <span className="price-num text-lg font-extrabold text-espresso">
                {formatINR(grandTotal)}
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
              {error}
            </div>
          )}

          {/* STEP 1: ADDRESS */}
          {step === 'address' && (
            <form onSubmit={handleAddressNext} className="space-y-3.5">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Lakshmi Devi"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    Mobile / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit number"
                    className="price-num w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                  Full Delivery Address *
                </label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="House no., street, landmark, area"
                  className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    City *
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="City"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    State *
                  </label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="State"
                    className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="6 digits"
                    className="price-num w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg shadow-emerald-silk/20 transition hover:bg-emerald-deep"
              >
                Continue to UPI Payment
                <ArrowRight className="h-4 w-4 text-zari-bright" />
              </button>
            </form>
          )}

          {/* STEP 2: DIRECT UPI + QR PAYMENT */}
          {step === 'payment' && (
            <form onSubmit={handleConfirmOrder} className="space-y-4">
              {!upiConfigured ? (
                <div className="rounded-2xl border border-zari/50 bg-zari-soft/45 p-4 text-center">
                  <p className="font-display text-xl font-bold text-espresso">
                    UPI ID Setup Pending
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-espresso-soft">
                    Add your real UPI ID in <code className="font-bold">src/data/sarees.js</code>{' '}
                    (<code className="font-bold">upiId</code>) to activate the live QR code &amp;
                    one-tap GPay / PhonePe / Paytm payment.
                  </p>
                  <a
                    href={buildWhatsAppUrl(buildReceiptMessage().replace('NEW PAID ORDER', 'NEW ORDER (UPI Pending)'))}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure"
                  >
                    <MessageCircle className="h-4 w-4 text-zari-bright" />
                    Send Order on WhatsApp Instead
                  </a>
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-2xl border border-zari/35 bg-ivory-pure p-5 text-center shadow-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-soft px-3 py-1 text-[11px] font-bold text-emerald-silk">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Scan with GPay, PhonePe, Paytm or Any UPI App
                  </span>

                  <div className="mt-4 rounded-2xl border border-espresso/10 bg-white p-3 shadow-inner">
                    <QRCodeSVG value={upiUri} size={172} level="M" includeMargin={false} />
                  </div>

                  <p className="price-num mt-3 text-2xl font-extrabold text-espresso">
                    {formatINR(grandTotal)}
                  </p>
                  <p className="text-[11px] text-espresso-muted">
                    Paying to <strong>{STORE_CONFIG.upiPayeeName}</strong>
                  </p>

                  {/* Copy UPI ID */}
                  <div className="mt-3 flex items-center gap-2 rounded-full border border-espresso/15 bg-ivory px-3.5 py-1.5">
                    <span className="text-xs font-semibold text-espresso">{STORE_CONFIG.upiId}</span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="flex items-center gap-1 rounded-full bg-espresso px-2.5 py-1 text-[10px] font-bold text-ivory-pure transition hover:bg-emerald-silk"
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  {/* Mobile One-Tap UPI App Launcher */}
                  <a
                    href={upiUri}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-zari-bright px-5 py-3 text-xs font-bold uppercase tracking-wider text-espresso-deep shadow transition hover:bg-zari-soft sm:w-auto sm:px-7"
                  >
                    <Smartphone className="h-4 w-4" />
                    Open UPI App to Pay {formatINR(grandTotal)}
                  </a>
                </div>
              )}

              {/* UTR Input */}
              <div className="rounded-2xl border border-espresso/10 bg-ivory-pure p-4">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-espresso-soft">
                  Enter 12-Digit UPI UTR / Transaction ID *
                </label>
                <input
                  type="text"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. 435812349876"
                  className="price-num w-full rounded-xl border border-espresso/15 bg-ivory px-3.5 py-2.5 text-sm font-semibold outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                />
                <p className="mt-1.5 text-[11px] text-espresso-muted">
                  Find this inside your GPay / PhonePe / Paytm payment receipt after completing
                  transfer.
                </p>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg transition hover:bg-emerald-deep"
              >
                <Check className="h-4 w-4 text-zari-bright" />
                Confirm Order &amp; Generate Receipt
              </button>
            </form>
          )}

          {/* STEP 3: ORDER CONFIRMED */}
          {step === 'confirmed' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-silk text-zari-bright shadow-xl">
                <Check className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display text-3xl font-bold text-espresso">
                  Thank you, {form.name.split(' ')[0]}!
                </h3>
                <p className="mt-1 text-sm text-espresso-muted">
                  Your order receipt is ready. Please tap below to send your confirmed receipt &amp;
                  UTR to Ramya Fashions so we can verify &amp; dispatch quickly!
                </p>
              </div>

              <div className="rounded-2xl border border-zari/30 bg-ivory-pure p-4 text-left text-xs">
                <div className="flex justify-between border-b border-espresso/10 pb-2">
                  <span className="text-espresso-muted">Order ID</span>
                  <span className="price-num font-bold text-espresso">{orderId}</span>
                </div>
                <div className="flex justify-between border-b border-espresso/10 py-2">
                  <span className="text-espresso-muted">Amount Paid</span>
                  <span className="price-num font-bold text-emerald-silk">
                    {formatINR(grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-espresso/10 py-2">
                  <span className="text-espresso-muted">UPI UTR / Ref</span>
                  <span className="price-num font-bold text-espresso">{utr.trim()}</span>
                </div>
                <div className="flex items-start gap-2 pt-2.5 text-espresso-soft">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zari-deep" />
                  <span>
                    {form.address}, {form.city}, {form.state} - {form.pincode} ({form.phone})
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(buildReceiptMessage())}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-4 text-sm font-bold text-ivory-pure shadow-xl transition hover:bg-emerald-deep"
              >
                <MessageCircle className="h-4 w-4 text-zari-bright" />
                Send Paid Receipt on WhatsApp
              </a>

              <button
                onClick={handleClose}
                className="w-full rounded-full border border-espresso/20 py-2.5 text-xs font-bold text-espresso-soft transition hover:bg-ivory-warm"
              >
                Continue Shopping
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
