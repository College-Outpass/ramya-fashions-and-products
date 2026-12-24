import crypto from 'node:crypto'

/**
 * Timing-safe admin authorization check for serverless endpoints.
 * When ADMIN_SECRET is set in Vercel Environment Variables, callers must send
 * matching header: `x-admin-key: <ADMIN_SECRET>`.
 * When ADMIN_SECRET is not yet set, returns hasAdminAccess: true so the store
 * remains usable during setup without breaking existing dashboards.
 */
export function checkAdminAccess(req) {
  const adminSecret = String(process.env.ADMIN_SECRET || '')
  if (!adminSecret) {
    return { adminSecretSet: false, hasAdminAccess: true }
  }
  const provided = String(req.headers?.['x-admin-key'] || '')
  if (!provided) {
    return { adminSecretSet: true, hasAdminAccess: false }
  }
  const a = Buffer.from(adminSecret)
  const b = Buffer.from(provided)
  const matches = a.length === b.length && crypto.timingSafeEqual(a, b)
  return { adminSecretSet: true, hasAdminAccess: matches }
}
