/**
 * Cloud-ready Orders endpoint (optional Supabase persistence).
 * Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables
 * to automatically sync orders across all devices.
 */
export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({ configured: false, orders: [] })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    const adminSecret = process.env.ADMIN_SECRET
    const reqAdminKey = req.headers?.['x-admin-key'] || ''
    const hasAdminAccess = !adminSecret || reqAdminKey === adminSecret

    if (req.method === 'GET') {
      const { query = '', all } = req.query || {}
      if (all && !hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      let url = `${supabaseUrl}/rest/v1/orders?select=*&order=created_at.desc&limit=50`
      if (!all && query) {
        const clean = String(query).trim()
        const digits = clean.replace(/\D/g, '').slice(-10)
        if (/^RF-/i.test(clean)) {
          url = `${supabaseUrl}/rest/v1/orders?order_ref=eq.${encodeURIComponent(clean.toUpperCase())}&select=*`
        } else if (digits.length === 10) {
          url = `${supabaseUrl}/rest/v1/orders?customer_phone=like.*${digits}&select=*&order=created_at.desc`
        }
      }
      const r = await fetch(url, { headers })
      const orders = await r.json()
      return res.status(200).json({ configured: true, orders: Array.isArray(orders) ? orders : [] })
    }

    if (req.method === 'POST') {
      const r = await fetch(`${supabaseUrl}/rest/v1/orders`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify(req.body || {}),
      })
      const data = await r.json()
      return res.status(r.ok ? 201 : r.status).json({ configured: true, data })
    }

    if (req.method === 'PATCH') {
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const { order_ref, status, courier_name, tracking_id } = req.body || {}
      if (!order_ref) return res.status(400).json({ error: 'order_ref required' })
      const r = await fetch(
        `${supabaseUrl}/rest/v1/orders?order_ref=eq.${encodeURIComponent(order_ref)}`,
        {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=representation' },
          body: JSON.stringify({ status, courier_name, tracking_id }),
        }
      )
      const data = await r.json()
      return res.status(r.ok ? 200 : r.status).json({ configured: true, data })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Orders API error' })
  }
}
