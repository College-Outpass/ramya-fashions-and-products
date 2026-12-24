/**
 * Cloud-synced live stock endpoint backed by Supabase `stock_overrides`.
 * GET  /api/stock        -> { configured, stockMap: { KBR-01: 10, ... } }
 * POST /api/stock        -> { code, stock } (upsert stock count)
 * PATCH /api/stock       -> { deductions: [{ code, qty }] } (auto-deduct after paid order)
 */
export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({ configured: false, stockMap: {} })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'GET') {
      const r = await fetch(`${supabaseUrl}/rest/v1/stock_overrides?select=code,stock`, { headers })
      const rows = await r.json()
      const stockMap = {}
      if (Array.isArray(rows)) {
        rows.forEach((row) => {
          stockMap[row.code] = Math.max(0, Number(row.stock) || 0)
        })
      }
      return res.status(200).json({ configured: true, stockMap })
    }

    if (req.method === 'POST') {
      const adminSecret = process.env.ADMIN_SECRET
      const reqAdminKey = req.headers?.['x-admin-key'] || ''
      if (adminSecret && reqAdminKey !== adminSecret) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const { code, stock, items } = req.body || {}
      // Support both bulk array upload ({ items: [{ code, stock }, ...] }) and single update
      const batch = Array.isArray(items)
        ? items
            .filter((i) => i && i.code)
            .map((i) => ({
              code: String(i.code).trim().toUpperCase(),
              stock: Math.max(0, Math.floor(Number(i.stock) || 0)),
              updated_at: new Date().toISOString(),
            }))
        : code
          ? [
              {
                code: String(code).trim().toUpperCase(),
                stock: Math.max(0, Math.floor(Number(stock) || 0)),
                updated_at: new Date().toISOString(),
              },
            ]
          : []

      if (batch.length === 0) return res.status(400).json({ error: 'code or items required' })

      const r = await fetch(`${supabaseUrl}/rest/v1/stock_overrides`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(batch),
      })
      const data = await r.json()
      return res.status(r.ok ? 200 : r.status).json({
        configured: true,
        updated: batch.length,
        data,
      })
    }

    if (req.method === 'PATCH') {
      const { deductions = [] } = req.body || {}
      const r = await fetch(`${supabaseUrl}/rest/v1/stock_overrides?select=code,stock`, { headers })
      const rows = await r.json()
      const currentMap = {}
      if (Array.isArray(rows)) {
        rows.forEach((row) => {
          currentMap[row.code] = Number(row.stock)
        })
      }
      for (const item of deductions) {
        if (!item?.code) continue
        const prev = Number.isFinite(currentMap[item.code]) ? currentMap[item.code] : 10
        const nextStock = Math.max(0, prev - Math.max(0, Number(item.qty) || 0))
        await fetch(`${supabaseUrl}/rest/v1/stock_overrides`, {
          method: 'POST',
          headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
          body: JSON.stringify({
            code: String(item.code),
            stock: nextStock,
            updated_at: new Date().toISOString(),
          }),
        })
      }
      return res.status(200).json({ configured: true, ok: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Stock API error' })
  }
}
