import { checkAdminAccess } from './_adminAuth.js'

/**
 * Cloud-ready Orders endpoint (optional Supabase persistence).
 * Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and ADMIN_SECRET in Vercel
 * Environment Variables to sync orders across devices and lock admin access.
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
    const { hasAdminAccess } = checkAdminAccess(req)

    if (req.method === 'GET') {
      const { query = '', all } = req.query || {}
      const clean = String(query || '').trim()

      // Listing all orders (or calling GET without a specific lookup query) requires Admin key
      if (all || !clean) {
        if (!hasAdminAccess) {
          return res.status(401).json({ error: 'Admin authorization required.' })
        }
      }

      let url = `${supabaseUrl}/rest/v1/orders?select=*&order=created_at.desc&limit=500`
      if (!all && clean) {
        const digits = clean.replace(/\D/g, '').slice(-10)
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
        if (/^RF-/i.test(clean)) {
          url = `${supabaseUrl}/rest/v1/orders?order_ref=eq.${encodeURIComponent(clean.toUpperCase())}&select=*`
        } else if (isEmail) {
          url = `${supabaseUrl}/rest/v1/orders?customer_email=ilike.${encodeURIComponent(clean.toLowerCase())}&select=*&order=created_at.desc`
        } else if (digits.length === 10 && /^\+?[\d\s\-()]+$/.test(clean)) {
          url = `${supabaseUrl}/rest/v1/orders?customer_phone=like.*${digits}&select=*&order=created_at.desc`
        } else if (!hasAdminAccess) {
          return res.status(400).json({ error: 'Enter a valid Order ID (RF-...), 10-digit mobile number, or email address.' })
        }
      }
      const r = await fetch(url, { headers })
      const orders = await r.json()
      return res.status(200).json({ configured: true, orders: Array.isArray(orders) ? orders : [] })
    }

    if (req.method === 'POST') {
      const payload = { ...(req.body || {}) }
      let r = await fetch(`${supabaseUrl}/rest/v1/orders`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      })
      let data = await r.json().catch(() => null)
      // Fallback: if Supabase table hasn't added customer_email column yet, retry without it
      if (!r.ok && String(data?.message || '').toLowerCase().includes('customer_email')) {
        delete payload.customer_email
        r = await fetch(`${supabaseUrl}/rest/v1/orders`, {
          method: 'POST',
          headers: { ...headers, Prefer: 'return=representation' },
          body: JSON.stringify(payload),
        })
        data = await r.json().catch(() => null)
      }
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

    if (req.method === 'DELETE') {
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const orderRef = String(req.query?.order_ref || req.body?.order_ref || '').trim()
      if (!orderRef) return res.status(400).json({ error: 'order_ref required' })
      const r = await fetch(
        `${supabaseUrl}/rest/v1/orders?order_ref=eq.${encodeURIComponent(orderRef)}`,
        {
          method: 'DELETE',
          headers,
        }
      )
      return res.status(r.ok ? 200 : r.status).json({ configured: true, deleted: r.ok })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Orders API error' })
  }
}
