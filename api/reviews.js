import { checkAdminAccess } from './_adminAuth.js'

/**
 * Customer Reviews API backed by Supabase `public.reviews`.
 * GET    /api/reviews          -> Public: approved reviews (newest first)
 * GET    /api/reviews?all=1    -> Admin: all reviews (including hidden)
 * POST   /api/reviews          -> Public: submit a new review with optional photo
 * PATCH  /api/reviews          -> Admin: toggle approved status ({ id, approved })
 * DELETE /api/reviews?id=...   -> Admin: delete a review
 */
function isMissingTable(status, body) {
  const msg = String(body?.message || body?.error || '')
  return (
    status === 404 ||
    body?.code === 'PGRST205' ||
    body?.code === '42P01' ||
    (/reviews/i.test(msg) && /does not exist|not found/i.test(msg))
  )
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    if (req.method === 'GET') {
      return res.status(200).json({ configured: false, reviews: [] })
    }
    return res.status(503).json({ configured: false, error: 'Database not configured yet.' })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'GET') {
      const wantAll = req.query?.all === '1'
      if (wantAll) {
        const { hasAdminAccess } = checkAdminAccess(req)
        if (!hasAdminAccess) {
          return res.status(401).json({ error: 'Admin authorization required.' })
        }
      }

      const filter = wantAll ? '' : '&approved=eq.true'
      const r = await fetch(
        `${supabaseUrl}/rest/v1/reviews?select=*${filter}&order=created_at.desc&limit=60`,
        { headers }
      )
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({ configured: true, tableMissing: true, reviews: [] })
        }
        return res.status(r.status).json({
          configured: true,
          error: data?.message || 'Failed to load reviews.',
          reviews: [],
        })
      }

      return res.status(200).json({
        configured: true,
        reviews: Array.isArray(data) ? data : [],
      })
    }

    if (req.method === 'POST') {
      const body = req.body || {}
      const customerName = String(body.customer_name || '').trim().slice(0, 80)
      const city = String(body.city || '').trim().slice(0, 60)
      const collectionName = String(body.collection_name || '').trim().slice(0, 80)
      const comment = String(body.comment || '').trim().slice(0, 800)
      const ratingNum = Math.round(Number(body.rating) || 5)
      const rating = Math.min(5, Math.max(1, ratingNum))
      const photoData = String(body.photo_data || '')

      if (customerName.length < 2) {
        return res.status(400).json({ error: 'Please enter your name.' })
      }
      if (comment.length < 4) {
        return res.status(400).json({ error: 'Please write a short review.' })
      }
      if (photoData && !photoData.startsWith('data:image/')) {
        return res.status(400).json({ error: 'Invalid photo format.' })
      }
      if (photoData.length > 1_800_000) {
        return res.status(400).json({ error: 'Photo is too large. Please choose a smaller image.' })
      }

      const r = await fetch(`${supabaseUrl}/rest/v1/reviews`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=representation' },
        body: JSON.stringify({
          customer_name: customerName,
          city,
          collection_name: collectionName,
          rating,
          comment,
          photo_data: photoData,
          approved: true,
        }),
      })
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        if (isMissingTable(r.status, data)) {
          return res.status(503).json({
            configured: true,
            tableMissing: true,
            error: 'Reviews table is not created in Supabase yet. Run schema.sql once.',
          })
        }
        return res.status(r.status).json({
          configured: true,
          error: data?.message || 'Could not save review.',
        })
      }

      const saved = Array.isArray(data) ? data[0] : data
      return res.status(201).json({ configured: true, ok: true, review: saved })
    }

    if (req.method === 'PATCH') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const { id, approved } = req.body || {}
      if (!id || typeof approved !== 'boolean') {
        return res.status(400).json({ error: 'id and approved boolean are required.' })
      }
      const r = await fetch(
        `${supabaseUrl}/rest/v1/reviews?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          headers: { ...headers, Prefer: 'return=representation' },
          body: JSON.stringify({ approved }),
        }
      )
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        return res.status(r.status).json({ error: data?.message || 'Failed to update review.' })
      }
      return res.status(200).json({ configured: true, ok: true, review: Array.isArray(data) ? data[0] : data })
    }

    if (req.method === 'DELETE') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const id = req.query?.id || req.body?.id
      if (!id) {
        return res.status(400).json({ error: 'id is required.' })
      }
      const r = await fetch(
        `${supabaseUrl}/rest/v1/reviews?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers,
        }
      )
      if (!r.ok) {
        const data = await r.json().catch(() => null)
        return res.status(r.status).json({ error: data?.message || 'Failed to delete review.' })
      }
      return res.status(200).json({ configured: true, ok: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Reviews API error' })
  }
}
