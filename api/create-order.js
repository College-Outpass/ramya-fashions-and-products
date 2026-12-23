export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET

  if (!keyId || !keySecret) {
    return res.status(503).json({
      error: 'RAZORPAY_NOT_CONFIGURED',
      message: 'Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel Environment Variables.',
    })
  }

  try {
    const { items = [], customer = {}, receipt } = req.body || {}
    const UNIT_PRICE_INR = 950 // Authoritative server-side offer price

    const totalQty = items.reduce((sum, item) => sum + Math.max(0, Number(item.qty) || 0), 0)
    if (totalQty <= 0) {
      return res.status(400).json({ error: 'Your order bag is empty.' })
    }

    // Authoritative server-side shipping: ₹100 for 1–2 sarees, ₹150 for 3+ sarees
    const safeShipping = totalQty > 2 ? 150 : 100
    const totalInr = totalQty * UNIT_PRICE_INR + safeShipping
    const amountPaise = Math.round(totalInr * 100)

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: String(receipt || `RF-${Date.now()}`).slice(0, 40),
        notes: {
          customer_name: String(customer.name || '').slice(0, 80),
          customer_phone: String(customer.phone || '').slice(0, 20),
          pincode: String(customer.pincode || '').slice(0, 10),
          items_count: String(totalQty),
        },
      }),
    })

    const data = await rzpRes.json()
    if (!rzpRes.ok) {
      return res.status(rzpRes.status).json({
        error: data?.error?.description || 'Failed to create Razorpay order.',
      })
    }

    return res.status(200).json({
      keyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      totalInr,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error creating order.' })
  }
}
