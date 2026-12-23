/**
 * Cloud-ready Store Analytics endpoint (Supabase persistence).
 * Returns live summary counts, top viewed sarees, and recent activity feed.
 */
export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({ configured: false, summary: null, topSarees: [], recentEvents: [] })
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
        `${supabaseUrl}/rest/v1/analytics_events?select=event_type,saree_code,saree_name,created_at&order=created_at.desc&limit=1000`,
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
      const viewCounts = {}
      const recentEvents = []

      if (Array.isArray(rows)) {
        rows.forEach((row, idx) => {
          if (row.event_type === 'page_view') summary.pageViews += 1
          if (row.event_type === 'product_view') {
            summary.productViews += 1
            if (row.saree_code) {
              const prev = viewCounts[row.saree_code] || {
                code: row.saree_code,
                name: row.saree_name || row.saree_code,
                count: 0,
              }
              prev.count += 1
              viewCounts[row.saree_code] = prev
            }
          }
          if (row.event_type === 'add_to_cart') summary.addToCart += 1
          if (row.event_type === 'checkout_start') summary.checkoutStart += 1
          if (row.event_type === 'order_paid') summary.ordersPaid += 1

          if (idx < 25) {
            recentEvents.push({
              type: row.event_type,
              saree_code: row.saree_code || '',
              saree_name: row.saree_name || '',
              ts: row.created_at,
            })
          }
        })
      }

      const topSarees = Object.values(viewCounts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)

      return res.status(200).json({ configured: true, summary, topSarees, recentEvents })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Analytics API error' })
  }
}
