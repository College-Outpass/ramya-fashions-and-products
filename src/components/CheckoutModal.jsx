import { useState, useEffect } from 'react'
import {
  X,
  ArrowRight,
  Check,
  ShieldCheck,
  MessageCircle,
  MapPin,
  Loader2,
  Lock,
} from 'lucide-react'
import {
  STORE_CONFIG,
  formatINR,
  calculateBagShipping,
  buildWhatsAppUrl,
  getSareePrice,
} from '../data/sarees'
import { saveLocalOrder, trackEvent } from '../utils/analytics'
import { getActiveCustomer } from './CustomerAccountModal'

function generateOrderRef() {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `RF-${dd}${mm}-${rand}`
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export default function CheckoutModal({ isOpen, onClose, items, onOrderComplete, onOpenPolicy }) {
  const [step, setStep] = useState('address') // 'address' | 'confirmed'
  const [orderRef, setOrderRef] = useState(() => generateOrderRef())
  const [paymentId, setPaymentId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notConfigured, setNotConfigured] = useState(false)
  const [policyAccepted, setPolicyAccepted] = useState(false)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })

  // Auto-fill saved delivery address & email for signed-in customers + fresh Order ID per checkout
  useEffect(() => {
    if (!isOpen) return
    if (step === 'address') {
      setOrderRef(generateOrderRef())
    }
    const customer = getActiveCustomer()
    if (customer) {
      setForm((prev) => ({
        name: prev.name || customer.savedAddress?.name || customer.name || '',
        phone: prev.phone || customer.savedAddress?.phone || customer.phone || '',
        email: prev.email || customer.email || '',
        address: prev.address || customer.savedAddress?.address || '',
        city: prev.city || customer.savedAddress?.city || '',
        state: prev.state || customer.savedAddress?.state || '',
        pincode: prev.pincode || customer.savedAddress?.pincode || '',
      }))
    }
  }, [isOpen])

  if (!isOpen) return null

  const totalQty = items.reduce((sum, item) => sum + item.qty, 0)
  const subtotal = items.reduce((sum, item) => sum + item.qty * getSareePrice(item.saree), 0)
  const shippingInfo = calculateBagShipping(items)
  const shipping = shippingInfo.total
  const grandTotal = subtotal + shipping

  const handleClose = () => {
    if (step === 'confirmed') {
      onOrderComplete()
    }
    setStep('address')
    setError('')
    setNotConfigured(false)
    onClose()
  }

  const buildOrderText = (verifiedPayId = '') => {
    const lines = [
      verifiedPayId ? `*VERIFIED RAZORPAY ORDER — ${orderRef}*` : `*NEW ORDER — ${orderRef}*`,
      `${STORE_CONFIG.brandName}`,
      '',
      '*Items:*',
      ...items.map(
        (item, idx) =>
          `${idx + 1}. ${item.saree.name} (${item.saree.code}) × ${item.qty} = ${formatINR(item.qty * getSareePrice(item.saree))}`
      ),
      '',
      `Subtotal: ${formatINR(subtotal)}`,
      shipping > 0 ? `Shipping: ${formatINR(shipping)}` : 'Shipping: Free / To be confirmed',
      `*Total: ${formatINR(grandTotal)}*`,
      ...(verifiedPayId ? [`Razorpay Payment ID: *${verifiedPayId}*`] : []),
      '',
      '*Delivery Address:*',
      `${form.name} (${form.phone})`,
      `${form.address}`,
      `${form.city}, ${form.state} - ${form.pincode}`,
    ]
    return lines.join('\n')
  }

  const handlePayNow = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Please enter your full name.')
    const cleanPhone = form.phone.replace(/\D/g, '').slice(-10)
    if (!/^\d{10}$/.test(cleanPhone)) {
      return setError('Please enter a valid 10-digit mobile number.')
    }
    const cleanEmail = form.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return setError('Please enter a valid email address to receive your order receipt.')
    }
    if (form.address.trim().length < 8) {
      return setError('Please enter your complete delivery address.')
    }
    if (!form.city.trim() || !form.state.trim()) {
      return setError('Please enter your city and state.')
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      return setError('Please enter a valid 6-digit pincode.')
    }
    if (!policyAccepted) {
      return setError('Please agree to the Shipping & Return Policy and Terms & Conditions.')
    }

    setError('')
    setNotConfigured(false)
    setLoading(true)

    // Save checkout intent lead (address + bag) immediately so owner can follow up if payment isn't completed
    fetch('/api/checkout-leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_ref: orderRef,
        customer_name: form.name.trim(),
        customer_phone: cleanPhone,
        customer_email: cleanEmail,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        items: items.map((i) => ({
          code: i.saree.code,
          name: i.saree.name,
          qty: i.qty,
          price: getSareePrice(i.saree),
        })),
        subtotal,
        shipping,
        total: grandTotal,
        status: 'ready_to_pay',
      }),
    }).catch(() => {})

    try {
      const sdkLoaded = await loadRazorpayScript()
      if (!sdkLoaded) {
        setLoading(false)
        return setError('Could not load Razorpay checkout. Please check your internet connection.')
      }

      const createRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.saree.id, code: i.saree.code, qty: i.qty })),
          customer: { name: form.name.trim(), phone: cleanPhone, pincode: form.pincode.trim() },
          shippingFee: shipping,
          receipt: orderRef,
        }),
      })

      const orderData = await createRes.json()
      if (createRes.status === 503 && orderData?.error === 'RAZORPAY_NOT_CONFIGURED') {
        setNotConfigured(true)
        setLoading(false)
        return
      }
      if (!createRes.ok) {
        setLoading(false)
        return setError(orderData?.error || 'Could not start Razorpay payment.')
      }

      fetch('/api/checkout-leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_ref: orderRef,
          status: 'razorpay_opened',
          razorpay_order_id: orderData.orderId || '',
        }),
      }).catch(() => {})

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: STORE_CONFIG.brandName,
        description: `${totalQty} × Ramya Fashions ${shippingInfo.itemWord}`,
        image: `${window.location.origin}/brand-logo.jpg`,
        order_id: orderData.orderId,
        prefill: {
          name: form.name.trim(),
          email: cleanEmail,
          contact: `+91${cleanPhone}`,
        },
        notes: {
          order_ref: orderRef,
          address: `${form.address}, ${form.city}, ${form.state} - ${form.pincode}`.slice(0, 200),
        },
        theme: { color: '#164633' },
        handler: async (response) => {
          try {
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            })
            const verifyData = await verifyRes.json()
            if (verifyRes.ok && verifyData.verified) {
              const verifiedOrder = {
                order_ref: orderRef,
                razorpay_payment_id: verifyData.paymentId,
                razorpay_order_id: verifyData.orderId || orderData.orderId,
                customer_name: form.name.trim(),
                customer_phone: cleanPhone,
                customer_email: cleanEmail,
                address: form.address.trim(),
                city: form.city.trim(),
                state: form.state.trim(),
                pincode: form.pincode.trim(),
                items: items.map((i) => ({
                  code: i.saree.code,
                  name: i.saree.name,
                  qty: i.qty,
                  price: getSareePrice(i.saree),
                })),
                subtotal,
                shipping,
                total: grandTotal,
                status: 'Confirmed',
                courier_name: '',
                tracking_id: '',
                created_at: new Date().toISOString(),
              }
              saveLocalOrder(verifiedOrder)
              trackEvent('order_paid', { code: orderRef, name: form.name.trim() })
              // Report verified purchase to Google Ads / Google Tag
              if (typeof window.gtag === 'function') {
                window.gtag('event', 'conversion', {
                  send_to: 'AW-18654459754/wLQmCPPz5dMdEOrukb9F',
                  value: grandTotal,
                  currency: 'INR',
                  transaction_id: orderRef,
                })
                window.gtag('event', 'purchase', {
                  transaction_id: orderRef,
                  value: grandTotal,
                  currency: 'INR',
                  shipping,
                  items: verifiedOrder.items.map((it) => ({
                    item_id: it.code,
                    item_name: it.name,
                    price: it.price,
                    quantity: it.qty,
                  })),
                })
              }
              fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(verifiedOrder),
              }).catch(() => {})

              fetch('/api/checkout-leads', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  order_ref: orderRef,
                  status: 'paid',
                  razorpay_order_id: verifyData.orderId || orderData.orderId || '',
                }),
              }).catch(() => {})

              // Auto-send branded confirmation receipt email to customer & owner copy
              fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'order_confirmation', order: verifiedOrder }),
              }).catch(() => {})

              // Auto-deduct ordered stock in Supabase
              fetch('/api/stock', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  deductions: items.map((i) => ({ code: i.saree.code, qty: i.qty })),
                }),
              }).catch(() => {})

              setPaymentId(verifyData.paymentId)
              setStep('confirmed')
            } else {
              setError(verifyData?.error || 'Payment verification failed. Contact us on WhatsApp.')
            }
          } catch {
            setError('Could not verify payment right now. Please share your payment ID on WhatsApp.')
          } finally {
            setLoading(false)
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false)
            fetch('/api/checkout-leads', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ order_ref: orderRef, status: 'dismissed' }),
            }).catch(() => {})
          },
        },
      })

      rzp.on('payment.failed', (resp) => {
        setLoading(false)
        const desc = resp?.error?.description || 'Payment failed or cancelled. Please try again.'
        fetch('/api/checkout-leads', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order_ref: orderRef, status: 'failed', failure_reason: desc }),
        }).catch(() => {})
        setError(desc)
      })

      rzp.open()
    } catch {
      setLoading(false)
      setError('Unable to reach payment server. Please try again or order on WhatsApp.')
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5">
      <div className="absolute inset-0 bg-espresso-deep/75 backdrop-blur-md" onClick={handleClose} />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[2rem] border border-zari/35 bg-ivory text-espresso shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-pure px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-xl font-bold leading-none sm:text-2xl">
              {step === 'address' ? 'Secure Razorpay Checkout' : 'Payment Verified!'}
            </h2>
            <p className="mt-1 text-[11px] font-medium text-espresso-muted">
              Order Ref: <span className="price-num font-bold text-espresso">{orderRef}</span>
            </p>
          </div>
          <button
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 text-espresso transition hover:bg-espresso hover:text-ivory-pure"
            aria-label="Close checkout"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {step === 'address' && (
            <form onSubmit={handlePayNow} className="space-y-3.5">
              {/* Summary Strip */}
              <div className="flex items-center justify-between rounded-2xl border border-zari/30 bg-ivory-warm/80 px-4 py-3">
                <div className="text-xs text-espresso-soft">
                  <span className="font-bold text-espresso">
                    {totalQty} {shippingInfo.itemWord}
                  </span>
                  {shipping > 0 && <span> · incl. {formatINR(shipping)} shipping</span>}
                  <span className="block text-[10.5px] text-espresso-muted">
                    Incl. of all taxes (GST included)
                  </span>
                </div>
                <span className="price-num text-lg font-extrabold text-espresso">
                  {formatINR(grandTotal)}
                </span>
              </div>

              {error && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800">
                  {error}
                </div>
              )}

              {notConfigured && (
                <div className="rounded-2xl border border-zari/50 bg-zari-soft/45 p-4 text-center">
                  <p className="font-display text-lg font-bold text-espresso">
                    Razorpay Activation Pending
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-espresso-soft">
                    Razorpay KYC keys aren&apos;t added to Vercel yet. Once ready, add{' '}
                    <code className="font-bold">RAZORPAY_KEY_ID</code> &amp;{' '}
                    <code className="font-bold">RAZORPAY_KEY_SECRET</code> in Vercel Environment
                    Variables to go live automatically.
                  </p>
                  <a
                    href={buildWhatsAppUrl(buildOrderText())}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-silk px-5 py-2.5 text-xs font-bold text-ivory-pure"
                  >
                    <MessageCircle className="h-4 w-4 text-zari-bright" />
                    Place Order on WhatsApp Meanwhile
                  </a>
                </div>
              )}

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
                  Email for Receipt &amp; Tracking *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-silk focus:ring-2 focus:ring-emerald-silk/15"
                />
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

              {/* Clean Short Policy Acceptance Checkbox */}
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-zari/30 bg-ivory-warm/60 px-3.5 py-2.5 text-left text-xs text-espresso-soft transition hover:border-emerald-silk/50">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => {
                    setPolicyAccepted(e.target.checked)
                    if (e.target.checked && error.includes('Policy')) setError('')
                  }}
                  className="h-4 w-4 shrink-0 cursor-pointer rounded accent-emerald-silk"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      onOpenPolicy?.('returns')
                    }}
                    className="font-semibold text-emerald-silk underline underline-offset-2 hover:text-emerald-deep"
                  >
                    Shipping &amp; Return Policy
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      onOpenPolicy?.('terms')
                    }}
                    className="font-semibold text-emerald-silk underline underline-offset-2 hover:text-emerald-deep"
                  >
                    Terms &amp; Conditions
                  </button>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-3.5 text-sm font-bold text-ivory-pure shadow-lg shadow-emerald-silk/20 transition hover:bg-emerald-deep disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening Razorpay...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-zari-bright" />
                    Pay {formatINR(grandTotal)} Securely via UPI / Card
                    <ArrowRight className="h-4 w-4 text-zari-bright" />
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-espresso-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-silk" />
                Secured by Razorpay · GPay, PhonePe, Paytm, Cards &amp; NetBanking
              </p>
            </form>
          )}

          {step === 'confirmed' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-silk text-zari-bright shadow-xl">
                <Check className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display text-3xl font-bold text-espresso">
                  Payment Successful!
                </h3>
                <p className="mt-1 text-sm text-espresso-muted">
                  Thank you, {form.name.split(' ')[0]}. Your order is confirmed and payment is
                  cryptographically verified by Razorpay.
                </p>
              </div>

              <div className="rounded-2xl border border-zari/30 bg-ivory-pure p-4 text-left text-xs">
                <div className="flex justify-between border-b border-espresso/10 pb-2">
                  <span className="text-espresso-muted">Order Ref</span>
                  <span className="price-num font-bold text-espresso">{orderRef}</span>
                </div>
                <div className="flex justify-between border-b border-espresso/10 py-2">
                  <span className="text-espresso-muted">Razorpay Payment ID</span>
                  <span className="price-num font-bold text-emerald-silk">{paymentId}</span>
                </div>
                <div className="flex justify-between border-b border-espresso/10 py-2">
                  <span className="text-espresso-muted">Amount Paid</span>
                  <span className="price-num font-bold text-espresso">{formatINR(grandTotal)}</span>
                </div>
                <div className="flex items-start gap-2 pt-2.5 text-espresso-soft">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zari-deep" />
                  <span>
                    {form.address}, {form.city}, {form.state} - {form.pincode} ({form.phone})
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(buildOrderText(paymentId))}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-silk px-6 py-4 text-sm font-bold text-ivory-pure shadow-xl transition hover:bg-emerald-deep"
              >
                <MessageCircle className="h-4 w-4 text-zari-bright" />
                Send Receipt on WhatsApp for Fast Tracking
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
