import { checkAdminAccess } from './_adminAuth.js'

/**
 * Checkout Leads API backed by Supabase `public.checkout_leads` (service_role only).
 * Captures customers who filled their full delivery address and clicked Pay Now
 * (including abandoned / dismissed / failed payment attempts).
 *
 * GET    /api/checkout-leads              -> Admin: list recent checkout leads
 * POST   /api/checkout-leads              -> Public: upsert lead when clicking Pay Now
 * PATCH  /api/checkout-leads              -> Public: update payment status (razorpay_opened | dismissed | failed | paid)
 * DELETE /api/checkout-leads?order_ref=.. -> Admin: delete a lead
 */
const ALLOWED_STATUSES = new Set([
  'ready_to_pay',
  'razorpay_opened',
  'dismissed',
  'failed',
  'paid',
])

function isMissingTable(status, body) {
  const msg = String(body?.message || body?.error || '')
  return (
    status === 404 ||
    body?.code === 'PGRST205' ||
    body?.code === '42P01' ||
    (/checkout_leads/i.test(msg) && /does not exist|not found/i.test(msg))
  )
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    if (req.method === 'GET') {
      return res.status(200).json({ configured: false, leads: [] })
    }
    return res.status(200).json({ configured: false, ok: false })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'GET') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }

      const r = await fetch(
        `${supabaseUrl}/rest/v1/checkout_leads?select=*&order=updated_at.desc&limit=200`,
        { headers }
      )
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({ configured: true, tableMissing: true, leads: [] })
        }
        return res.status(r.status).json({
          configured: true,
          error: data?.message || 'Failed to load checkout leads.',
          leads: [],
        })
      }

      return res.status(200).json({
        configured: true,
        leads: Array.isArray(data) ? data : [],
      })
    }

    if (req.method === 'POST') {
      const body = req.body || {}
      const orderRef = String(body.order_ref || '').trim().slice(0, 40)
      const customerName = String(body.customer_name || '').trim().slice(0, 100)
      const customerPhone = String(body.customer_phone || '').replace(/\D/g, '').slice(-10)
      const customerEmail = String(body.customer_email || '').trim().slice(0, 120)
      const address = String(body.address || '').trim().slice(0, 300)
      const city = String(body.city || '').trim().slice(0, 80)
      const state = String(body.state || '').trim().slice(0, 80)
      const pincode = String(body.pincode || '').replace(/\D/g, '').slice(0, 6)

      if (!orderRef || !customerName || !/^\d{10}$/.test(customerPhone) || !address) {
        return res.status(400).json({ error: 'Missing required checkout lead fields.' })
      }

      const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : []
      const items = rawItems.map((i) => ({
        code: String(i?.code || '').trim().slice(0, 40),
        name: String(i?.name || '').trim().slice(0, 120),
        qty: Math.max(1, Math.floor(Number(i?.qty) || 1)),
        price: Math.max(0, Math.round(Number(i?.price) || 0)),
      }))

      const subtotal = Math.max(0, Math.round(Number(body.subtotal) || 0))
      const shipping = Math.max(0, Math.round(Number(body.shipping) || 0))
      const total = Math.max(0, Math.round(Number(body.total) || 0))
      const status = ALLOWED_STATUSES.has(body.status) ? body.status : 'ready_to_pay'

      const r = await fetch(
        `${supabaseUrl}/rest/v1/checkout_leads?on_conflict=order_ref`,
        {
          method: 'POST',
          headers: {
            ...headers,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            order_ref: orderRef,
            customer_name: customerName,
            customer_phone: customerPhone,
            customer_email: customerEmail,
            address,
            city,
            state,
            pincode,
            items,
            subtotal,
            shipping,
            total,
            status,
            updated_at: new Date().toISOString(),
          }),
        }
      )

      if (!r.ok) {
        const data = await r.json().catch(() => null)
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({ configured: true, tableMissing: true, ok: false })
        }
        return res.status(r.status).json({
          configured: true,
          ok: false,
          error: data?.message || 'Could not save checkout lead.',
        })
      }

      return res.status(201).json({ configured: true, ok: true })
    }

    if (req.method === 'PATCH') {
      const body = req.body || {}
      const orderRef = String(body.order_ref || '').trim().slice(0, 40)
      const status = String(body.status || '').trim()
      if (!orderRef || !ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Valid order_ref and status required.' })
      }

      const patch = {
        status,
        updated_at: new Date().toISOString(),
      }
      if (body.razorpay_order_id !== undefined) {
        patch.razorpay_order_id = String(body.razorpay_order_id || '').trim().slice(0, 80)
      }
      if (body.failure_reason !== undefined) {
        patch.failure_reason = String(body.failure_reason || '').trim().slice(0, 200)
      }

      // Never downgrade an already-paid lead back to dismissed/failed/opened
      const guardFilter = status === 'paid' ? '' : '&status=neq.paid'
      const r = await fetch(
        `${supabaseUrl}/rest/v1/checkout_leads?order_ref=eq.${encodeURIComponent(orderRef)}${guardFilter}`,
        {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=minimal' },
          body: JSON.stringify(patch),
        }
      )

      if (!r.ok) {
        const data = await r.json().catch(() => null)
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({ configured: true, tableMissing: true, ok: false })
        }
        return res.status(r.status).json({
          configured: true,
          ok: false,
          error: data?.message || 'Could not update checkout lead.',
        })
      }

      return res.status(200).json({ configured: true, ok: true })
    }

    if (req.method === 'DELETE') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const orderRef = String(req.query?.order_ref || req.body?.order_ref || '').trim()
      if (!orderRef) return res.status(400).json({ error: 'order_ref required' })

      const r = await fetch(
        `${supabaseUrl}/rest/v1/checkout_leads?order_ref=eq.${encodeURIComponent(orderRef)}`,
        { method: 'DELETE', headers }
      )
      return res.status(r.ok ? 200 : r.status).json({ configured: true, deleted: r.ok })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Checkout leads API error' })
  }
}
