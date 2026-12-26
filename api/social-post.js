import { checkAdminAccess } from './_adminAuth.js'

/**
 * Protected Social Publisher API (Instagram Business + Facebook Page).
 * Uses Meta Graph API v21.0 with permanent System User token.
 *
 * Required Vercel Environment Variables:
 *   - INSTAGRAM_ACCESS_TOKEN  (System User token with ig & page publish permissions)
 *   - INSTAGRAM_ACCOUNT_ID    (numeric Instagram Business Account ID)
 *   - FACEBOOK_PAGE_ID        (numeric Facebook Page ID)
 *
 * GET  /api/social-post  -> Status check + map of already-posted saree codes
 * POST /api/social-post  -> Publish single photo or carousel (up to 10 photos)
 *                           to Instagram and/or Facebook Page
 */
const GRAPH_BASE = 'https://graph.facebook.com/v21.0'
const SITE_ORIGIN = 'https://www.ramyafashionsandproducts.in'
const SETTINGS_KEY = 'social_posts_v1'

function toAbsoluteUrl(src) {
  if (!src) return ''
  const trimmed = String(src).trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  // Encode each path segment (handles spaces in folder/file names) without encoding slashes
  return (
    SITE_ORIGIN +
    path
      .split('/')
      .map((seg) => {
        try {
          return encodeURIComponent(decodeURIComponent(seg))
        } catch {
          return encodeURIComponent(seg)
        }
      })
      .join('/')
  )
}

async function readPostedMap(supabaseUrl, serviceKey) {
  if (!supabaseUrl || !serviceKey) return {}
  try {
    const r = await fetch(
      `${supabaseUrl}/rest/v1/admin_settings?key=eq.${encodeURIComponent(SETTINGS_KEY)}&select=value`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    )
    if (!r.ok) return {}
    const rows = await r.json().catch(() => [])
    const val = Array.isArray(rows) ? rows[0]?.value : null
    return val && typeof val === 'object' ? val : {}
  } catch {
    return {}
  }
}

async function savePostedMap(supabaseUrl, serviceKey, map) {
  if (!supabaseUrl || !serviceKey) return
  try {
    await fetch(`${supabaseUrl}/rest/v1/admin_settings`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        key: SETTINGS_KEY,
        value: map,
        updated_at: new Date().toISOString(),
      }),
    })
  } catch {
    // Non-fatal: social post itself already succeeded
  }
}

async function graphPost(endpoint, params) {
  const body = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) body.set(k, String(v))
  })
  const r = await fetch(`${GRAPH_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok || data.error) {
    const msg = data?.error?.error_user_msg || data?.error?.message || `Meta API error (${r.status})`
    throw new Error(msg)
  }
  return data
}

async function waitForIgContainer(containerId, token, maxAttempts = 12) {
  for (let i = 0; i < maxAttempts; i++) {
    const r = await fetch(
      `${GRAPH_BASE}/${encodeURIComponent(containerId)}?fields=status_code,status&access_token=${encodeURIComponent(token)}`
    )
    const data = await r.json().catch(() => ({}))
    const code = data?.status_code
    if (code === 'FINISHED' || code === 'PUBLISHED') return
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new Error(data?.status || `Instagram media processing failed (${code}).`)
    }
    await new Promise((resolve) => setTimeout(resolve, 1500))
  }
}

async function publishToInstagram({ igAccountId, token, imageUrls, caption }) {
  if (imageUrls.length === 1) {
    const created = await graphPost(`/${encodeURIComponent(igAccountId)}/media`, {
      image_url: imageUrls[0],
      caption,
      access_token: token,
    })
    await waitForIgContainer(created.id, token)
    const published = await graphPost(`/${encodeURIComponent(igAccountId)}/media_publish`, {
      creation_id: created.id,
      access_token: token,
    })
    return published.id
  }

  // Carousel (2..10 images)
  const childIds = []
  for (const url of imageUrls) {
    const child = await graphPost(`/${encodeURIComponent(igAccountId)}/media`, {
      image_url: url,
      is_carousel_item: 'true',
      access_token: token,
    })
    childIds.push(child.id)
  }

  for (const cid of childIds) {
    await waitForIgContainer(cid, token, 8)
  }

  const carousel = await graphPost(`/${encodeURIComponent(igAccountId)}/media`, {
    media_type: 'CAROUSEL',
    children: childIds.join(','),
    caption,
    access_token: token,
  })
  await waitForIgContainer(carousel.id, token, 12)

  const published = await graphPost(`/${encodeURIComponent(igAccountId)}/media_publish`, {
    creation_id: carousel.id,
    access_token: token,
  })
  return published.id
}

async function getFacebookPageToken(fbPageId, userOrSystemToken) {
  const r = await fetch(
    `${GRAPH_BASE}/${encodeURIComponent(fbPageId)}?fields=access_token,name&access_token=${encodeURIComponent(userOrSystemToken)}`
  )
  const data = await r.json().catch(() => ({}))
  if (!r.ok || data.error) {
    const msg = data?.error?.message || `Could not access Facebook Page (${r.status})`
    throw new Error(msg)
  }
  return data.access_token || userOrSystemToken
}

async function publishToFacebook({ fbPageId, token, imageUrls, caption }) {
  const pageToken = await getFacebookPageToken(fbPageId, token)

  if (imageUrls.length === 1) {
    const res = await graphPost(`/${encodeURIComponent(fbPageId)}/photos`, {
      url: imageUrls[0],
      caption,
      published: 'true',
      access_token: pageToken,
    })
    return res.post_id || res.id
  }

  // Multi-photo Facebook post: upload unpublished photos, then create feed post
  const mediaFbids = []
  for (const url of imageUrls) {
    const photo = await graphPost(`/${encodeURIComponent(fbPageId)}/photos`, {
      url,
      published: 'false',
      access_token: pageToken,
    })
    mediaFbids.push({ media_fbid: photo.id })
  }

  const feed = await graphPost(`/${encodeURIComponent(fbPageId)}/feed`, {
    message: caption,
    attached_media: JSON.stringify(mediaFbids),
    access_token: pageToken,
  })
  return feed.id
}

export default async function handler(req, res) {
  const { hasAdminAccess } = checkAdminAccess(req)
  if (!hasAdminAccess) {
    return res.status(401).json({ error: 'Admin authorization required.' })
  }

  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim()
  const igAccountId = (process.env.INSTAGRAM_ACCOUNT_ID || '').trim()
  const fbPageId = (process.env.FACEBOOK_PAGE_ID || '').trim()
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  const status = {
    hasToken: Boolean(token),
    hasInstagram: Boolean(token && igAccountId),
    hasFacebook: Boolean(token && fbPageId),
  }

  if (req.method === 'GET') {
    const postedMap = await readPostedMap(supabaseUrl, serviceKey)
    let igProfile = null
    let fbPage = null

    if (req.query?.verify === '1' && token) {
      if (igAccountId) {
        try {
          const r = await fetch(
            `${GRAPH_BASE}/${encodeURIComponent(igAccountId)}?fields=id,username,name&access_token=${encodeURIComponent(token)}`
          )
          const d = await r.json().catch(() => ({}))
          if (r.ok && !d.error) igProfile = d
          else igProfile = { error: d?.error?.message || `HTTP ${r.status}` }
        } catch (err) {
          igProfile = { error: err.message }
        }
      }
      if (fbPageId) {
        try {
          const r = await fetch(
            `${GRAPH_BASE}/${encodeURIComponent(fbPageId)}?fields=id,name&access_token=${encodeURIComponent(token)}`
          )
          const d = await r.json().catch(() => ({}))
          if (r.ok && !d.error) fbPage = d
          else fbPage = { error: d?.error?.message || `HTTP ${r.status}` }
        } catch (err) {
          fbPage = { error: err.message }
        }
      }
    }

    return res.status(200).json({
      ...status,
      igProfile,
      fbPage,
      postedMap,
    })
  }

  if (req.method === 'POST') {
    if (!token) {
      return res.status(503).json({
        error: 'INSTAGRAM_ACCESS_TOKEN is not set in Vercel Environment Variables yet.',
      })
    }

    const body = req.body || {}
    const rawImages = Array.isArray(body.images) ? body.images.slice(0, 10) : []
    const imageUrls = rawImages.map(toAbsoluteUrl).filter(Boolean)
    const codes = Array.isArray(body.codes) ? body.codes.map((c) => String(c)) : []
    const caption = String(body.caption || '').trim().slice(0, 2200)
    const postToInstagram = Boolean(body.postToInstagram)
    const postToFacebook = Boolean(body.postToFacebook)

    if (imageUrls.length === 0) {
      return res.status(400).json({ error: 'Select at least 1 saree photo to post.' })
    }
    if (!postToInstagram && !postToFacebook) {
      return res.status(400).json({ error: 'Choose Instagram and/or Facebook Page.' })
    }

    const result = {
      ok: false,
      instagram: null,
      facebook: null,
    }

    if (postToInstagram) {
      if (!igAccountId) {
        result.instagram = { ok: false, error: 'INSTAGRAM_ACCOUNT_ID is missing in Vercel.' }
      } else {
        try {
          const igId = await publishToInstagram({ igAccountId, token, imageUrls, caption })
          result.instagram = { ok: true, id: igId }
        } catch (err) {
          result.instagram = { ok: false, error: err.message || 'Instagram post failed.' }
        }
      }
    }

    if (postToFacebook) {
      if (!fbPageId) {
        result.facebook = { ok: false, error: 'FACEBOOK_PAGE_ID is missing in Vercel.' }
      } else {
        try {
          const fbId = await publishToFacebook({ fbPageId, token, imageUrls, caption })
          result.facebook = { ok: true, id: fbId }
        } catch (err) {
          result.facebook = { ok: false, error: err.message || 'Facebook post failed.' }
        }
      }
    }

    const anyOk = Boolean(result.instagram?.ok || result.facebook?.ok)
    result.ok = anyOk

    const postedMap = await readPostedMap(supabaseUrl, serviceKey)
    if (anyOk && codes.length > 0) {
      const now = new Date().toISOString()
      codes.forEach((code) => {
        const prev = postedMap[code] || {}
        postedMap[code] = {
          ...prev,
          ...(result.instagram?.ok ? { instagram_id: result.instagram.id, instagram_at: now } : {}),
          ...(result.facebook?.ok ? { facebook_id: result.facebook.id, facebook_at: now } : {}),
          posted_at: now,
        }
      })
      await savePostedMap(supabaseUrl, serviceKey, postedMap)
    }

    return res.status(anyOk ? 200 : 502).json({ ...result, postedMap })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
