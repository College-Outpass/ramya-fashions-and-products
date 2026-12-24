import { checkAdminAccess } from './_adminAuth.js'

/**
 * Protected Admin Settings & Auth Verification API.
 * Backed by Supabase `admin_settings` (service_role only — zero public access).
 *
 * GET  /api/admin-settings?verify=1  -> Check if ADMIN_SECRET is set & valid
 * GET  /api/admin-settings           -> Fetch saved finance_config_v1
 * POST /api/admin-settings           -> Upsert finance_config_v1 ({ config })
 */
const SETTINGS_KEY = 'finance_config_v1'

function isMissingTable(status, body) {
  const msg = String(body?.message || body?.error || '')
  return (
    status === 404 ||
    body?.code === 'PGRST205' ||
    body?.code === '42P01' ||
    /admin_settings/i.test(msg) && /does not exist|not found/i.test(msg)
  )
}

export default async function handler(req, res) {
  const { adminSecretSet, hasAdminAccess } = checkAdminAccess(req)

  if (!hasAdminAccess) {
    return res.status(401).json({
      protected: adminSecretSet,
      ok: false,
      error: 'Admin authorization required.',
    })
  }

  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const supabaseConfigured = Boolean(supabaseUrl && serviceKey)

  if (req.method === 'GET' && req.query?.verify) {
    return res.status(200).json({
      protected: adminSecretSet,
      ok: true,
      configured: supabaseConfigured,
    })
  }

  if (!supabaseConfigured) {
    return res.status(200).json({
      configured: false,
      protected: adminSecretSet,
      config: null,
    })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'GET') {
      const r = await fetch(
        `${supabaseUrl}/rest/v1/admin_settings?key=eq.${encodeURIComponent(SETTINGS_KEY)}&select=value,updated_at`,
        { headers }
      )
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({
            configured: true,
            protected: adminSecretSet,
            tableMissing: true,
            config: null,
          })
        }
        return res.status(r.status).json({
          configured: true,
          protected: adminSecretSet,
          error: data?.message || 'Failed to read admin settings.',
        })
      }
      const row = Array.isArray(data) ? data[0] : null
      return res.status(200).json({
        configured: true,
        protected: adminSecretSet,
        config: row?.value || null,
        updated_at: row?.updated_at || null,
      })
    }

    if (req.method === 'POST') {
      const { config } = req.body || {}
      if (!config || typeof config !== 'object' || Array.isArray(config)) {
        return res.status(400).json({ error: 'Valid config object is required.' })
      }
      const r = await fetch(`${supabaseUrl}/rest/v1/admin_settings`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          key: SETTINGS_KEY,
          value: config,
          updated_at: new Date().toISOString(),
        }),
      })
      const data = await r.json().catch(() => null)
      if (!r.ok) {
        if (isMissingTable(r.status, data)) {
          return res.status(200).json({
            configured: true,
            protected: adminSecretSet,
            tableMissing: true,
            saved: false,
          })
        }
        return res.status(r.status).json({
          configured: true,
          protected: adminSecretSet,
          saved: false,
          error: data?.message || 'Failed to save admin settings.',
        })
      }
      const row = Array.isArray(data) ? data[0] : null
      return res.status(200).json({
        configured: true,
        protected: adminSecretSet,
        saved: true,
        updated_at: row?.updated_at || new Date().toISOString(),
      })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Admin settings API error' })
  }
}
