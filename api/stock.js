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
      const { code, stock } = req.body || {}
      if (!code) return res.status(400).json({ error: 'code required' })
      const safeStock = Math.max(0, Math.floor(Number(stock) || 0))
      const r = await fetch(`${supabaseUrl}/rest/v1/stock_overrides`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          code: String(code),
          stock: safeStock,
          updated_at: new Date().toISOString(),
        }),
      })
      const data = await r.json()
      return res.status(r.ok ? 200 : r.status).json({ configured: true, code, stock: safeStock, data })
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
