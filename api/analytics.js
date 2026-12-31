import { checkAdminAccess } from './_adminAuth.js'

/**
 * Rich Cloud Analytics API backed by Supabase `analytics_events`.
 * Automatically captures Visitor City/Region from Vercel Geo Headers (free, zero API keys!)
 * and returns Funnel Summary, Traffic Sources, Devices, Top Cities, Top Sarees & Live Activity Feed.
 */
function parseSessionMeta(raw = '') {
  const parts = String(raw || '').split('|')
  return {
    sid: parts[0] || 'guest',
    actor: parts[1] || 'Guest',
    source: parts[2] || 'Direct',
    device: parts[3] || 'Unknown',
    city: parts[4] || '',
  }
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({
      configured: false,
      summary: null,
      topSarees: [],
      sources: [],
      devices: [],
      cities: [],
      recentEvents: [],
    })
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  try {
    if (req.method === 'POST') {
      const body = req.body || {}
      const eventType = String(body.event_type || '')

      // Ignore automated link-preview crawlers, Google Ads/Merchant reviewers, search bots & headless checks
      const ua = String(req.headers['user-agent'] || '').toLowerCase()
      const isBot =
        /bot|crawler|spider|slurp|preview|headless|adsbot|mediapartners|google-inspectiontool|merchant|pagespeed|gtmetrix|playwright|puppeteer|phantom|selenium|facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|telegrambot|slackbot|discordbot|pinterest|googlebot|bingbot|vercel|lighthouse|uptime|monitor|pingdom|curl|wget|python|axios|node-fetch|go-http-client|httpclient|java\//i.test(
          ua
        )
      if (isBot && eventType !== 'order_paid') {
        return res.status(200).json({ configured: true, ignored: 'bot' })
      }

      // Automatically enrich with Vercel Geo City & Region (free headers on Vercel!)
      const rawCity = req.headers['x-vercel-ip-city']
        ? decodeURIComponent(String(req.headers['x-vercel-ip-city']))
        : ''
      const region = req.headers['x-vercel-ip-country-region']
        ? String(req.headers['x-vercel-ip-country-region'])
        : ''
      const cityLabel = rawCity ? (region ? `${rawCity}, ${region}` : rawCity) : ''

      // Ignore known automated cloud / ad-review data centers (e.g., Google Council Bluffs, OVH Beauharnois)
      const lowerCity = rawCity.toLowerCase()
      const isDataCenter =
        /^(council bluffs|beauharnois|the dalles|boardman|prineville|quincy|altoona|ashburn|st ghislain|saint-ghislain|eemshaven|hamina|lulea|changhua|groningen|lenoir|moncks corner|papillion|henderson|mayes county)$/i.test(
          lowerCity
        )
      if (isDataCenter && eventType !== 'order_paid') {
        return res.status(200).json({ configured: true, ignored: 'datacenter' })
      }

      const baseSession = String(body.session_id || 'guest|Guest|Direct|Unknown')
      const meta = parseSessionMeta(baseSession)
      // Ignore automated/headless page views reporting device "Other" / "Unknown"
      if (eventType === 'page_view' && (meta.device === 'Other' || meta.device === 'Unknown')) {
        return res.status(200).json({ configured: true, ignored: 'device' })
      }

      const enrichedSession = `${baseSession}|${cityLabel}`.slice(0, 180)

      const r = await fetch(`${supabaseUrl}/rest/v1/analytics_events`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          event_type: body.event_type,
          saree_code: body.saree_code || null,
          saree_name: body.saree_name || null,
          session_id: enrichedSession,
        }),
      })
      if (!r.ok) {
        const errText = await r.text()
        return res.status(r.status).json({ configured: true, ok: false, error: errText })
      }
      return res.status(201).json({ configured: true, ok: true })
    }

    if (req.method === 'GET') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      const r = await fetch(
        `${supabaseUrl}/rest/v1/analytics_events?select=event_type,saree_code,saree_name,session_id,created_at&order=created_at.desc&limit=2000`,
        { headers }
      )
      const rows = await r.json()
      if (!r.ok || !Array.isArray(rows)) {
        return res.status(r.ok ? 500 : r.status).json({
          configured: true,
          error: rows?.message || rows?.error || 'Failed to read analytics_events from Supabase',
          code: rows?.code || null,
          summary: null,
          topSarees: [],
          sources: [],
          devices: [],
          cities: [],
          recentEvents: [],
        })
      }

      const summary = {
        pageViews: 0,
        productViews: 0,
        addToCart: 0,
        checkoutStart: 0,
        ordersPaid: 0,
        uniqueVisitors: 0,
      }
      const uniqueSet = new Set()
      const viewCounts = {}
      const sourceCounts = {}
      const deviceCounts = {}
      const cityCounts = {}
      const recentEvents = []
      const dailyMap = {}

      const istDateFmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
      const istLabelFmt = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
      })
      const ensureDay = (isoTs) => {
        const d = isoTs ? new Date(isoTs) : new Date()
        if (Number.isNaN(d.getTime())) return null
        const key = istDateFmt.format(d)
        if (!dailyMap[key]) {
          dailyMap[key] = {
            date: key,
            label: istLabelFmt.format(d),
            total: 0,
            organic: 0,
            googleOrganic: 0,
            paidAds: 0,
            uniqueSet: new Set(),
          }
        }
        return dailyMap[key]
      }

      if (Array.isArray(rows)) {
        rows.forEach((row, idx) => {
          const meta = parseSessionMeta(row.session_id)
          if (meta.sid) uniqueSet.add(meta.sid)

          if (row.event_type === 'page_view') {
            summary.pageViews += 1
            sourceCounts[meta.source] = (sourceCounts[meta.source] || 0) + 1
            deviceCounts[meta.device] = (deviceCounts[meta.device] || 0) + 1
            if (meta.city) {
              cityCounts[meta.city] = (cityCounts[meta.city] || 0) + 1
            }

            const dayBucket = ensureDay(row.created_at)
            if (dayBucket) {
              dayBucket.total += 1
              if (meta.sid) dayBucket.uniqueSet.add(meta.sid)
              const srcLower = String(meta.source || '').toLowerCase()
              const isPaid = srcLower === 'google ads' || srcLower === 'meta ads'
              if (isPaid) {
                dayBucket.paidAds += 1
              } else {
                dayBucket.organic += 1
                if (srcLower === 'google') {
                  dayBucket.googleOrganic += 1
                }
              }
            }
          }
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

          if (idx < 30) {
            recentEvents.push({
              type: row.event_type,
              saree_code: row.saree_code || '',
              saree_name: row.saree_name || '',
              actor: meta.actor,
              source: meta.source,
              device: meta.device,
              city: meta.city,
              ts: row.created_at,
            })
          }
        })
      }

      summary.uniqueVisitors = uniqueSet.size

      const toSortedList = (mapObj, limit = 6) =>
        Object.entries(mapObj)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, limit)

      const topSarees = Object.values(viewCounts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)

      const dailyViews = Object.values(dailyMap)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 14)
        .map(({ uniqueSet: daySet, ...rest }) => ({
          ...rest,
          uniqueVisitors: daySet.size,
        }))

      return res.status(200).json({
        configured: true,
        summary,
        topSarees,
        sources: toSortedList(sourceCounts),
        devices: toSortedList(deviceCounts),
        cities: toSortedList(cityCounts),
        dailyViews,
        recentEvents,
      })
    }

    if (req.method === 'DELETE') {
      const { hasAdminAccess } = checkAdminAccess(req)
      if (!hasAdminAccess) {
        return res.status(401).json({ error: 'Admin authorization required.' })
      }
      // Clear all analytics_events rows in Supabase (PostgREST requires a filter)
      await fetch(`${supabaseUrl}/rest/v1/analytics_events?event_type=neq.__never__`, {
        method: 'DELETE',
        headers,
      })
      return res.status(200).json({ configured: true, cleared: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Analytics API error' })
  }
}
