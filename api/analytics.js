/**
 * Cloud-ready Store Analytics endpoint (optional Supabase persistence).
 */
export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({ configured: false, summary: null })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'POST') {
      await fetch(`${supabaseUrl}/rest/v1/analytics_events`, {
        method: 'POST',
        headers,
        body: JSON.stringify(req.body || {}),
      })
      return res.status(201).json({ configured: true, ok: true })
    }

    if (req.method === 'GET') {
      const r = await fetch(
        `${supabaseUrl}/rest/v1/analytics_events?select=event_type,saree_code,saree_name&limit=1000`,
        { headers }
      )
      const rows = await r.json()
      const summary = {
        pageViews: 0,
        productViews: 0,
        addToCart: 0,
        checkoutStart: 0,
        ordersPaid: 0,
      }
      if (Array.isArray(rows)) {
        rows.forEach((row) => {
          if (row.event_type === 'page_view') summary.pageViews += 1
          if (row.event_type === 'product_view') summary.productViews += 1
          if (row.event_type === 'add_to_cart') summary.addToCart += 1
          if (row.event_type === 'checkout_start') summary.checkoutStart += 1
          if (row.event_type === 'order_paid') summary.ordersPaid += 1
        })
      }
      return res.status(200).json({ configured: true, summary })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Analytics API error' })
  }
}
