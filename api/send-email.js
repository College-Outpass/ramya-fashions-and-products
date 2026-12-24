/**
 * Branded transactional emails powered by Resend (https://resend.com).
 * Set RESEND_API_KEY in Vercel Environment Variables to go live.
 * Optional env vars:
 *   EMAIL_FROM         (default: "Ramya Fashions and Products <orders@ramyafashionsandproducts.in>")
 *   STORE_OWNER_EMAIL  (default: "ramyafashionsboutique@gmail.com")
 *
 * POST /api/send-email
 *   { type: 'order_confirmation' | 'shipping_update', order: { ... } }
 */

const STORE_GSTIN = process.env.STORE_GSTIN || '29BMXPM7862A1ZE'
const STORE_HSN = process.env.STORE_HSN || '5408'

const COURIER_URLS = {
  dtdc: 'https://www.dtdc.in/tracking.asp',
  'the professional couriers': 'https://www.tpcindia.com/',
  'st courier': 'https://stcourier.com/track/shipment',
  'india post': 'https://www.indiapost.gov.in/',
  delhivery: 'https://www.delhivery.com/tracking',
  shiprocket: 'https://shiprocket.co/tracking/',
  'amazon shipping': 'https://track.amazon.in/',
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatINR(num) {
  return `₹${Number(num || 0).toLocaleString('en-IN')}`
}

function getCourierUrl(name, trackingId = '') {
  const key = String(name || '').trim().toLowerCase()
  const awb = String(trackingId || '').trim()
  if (key === 'shiprocket' && awb) {
    return `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`
  }
  return COURIER_URLS[key] || ''
}

function wrapLayout(title, bodyHtml) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#F4ECDF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#221713;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4ECDF;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFDF9;border-radius:20px;overflow:hidden;border:1px solid #E8DAC6;">
            <tr>
              <td style="background:#164633;padding:24px 28px;text-align:center;">
                <p style="margin:0;font-family:Georgia,serif;font-size:22px;font-weight:700;letter-spacing:3px;color:#F0DFB6;">RAMYA FASHIONS</p>
                <p style="margin:4px 0 0;font-size:10px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:#D4A84B;">Fashions &amp; Products · Direct Manufacturer</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background:#221713;padding:20px 28px;text-align:center;color:#E8DAC6;font-size:12px;">
                <p style="margin:0 0 6px;font-weight:700;color:#F0DFB6;">Need help with your order?</p>
                <p style="margin:0 0 10px;">
                  WhatsApp: <a href="https://wa.me/919515189060" style="color:#D4A84B;text-decoration:none;">+91 95151 89060</a> ·
                  Email: <a href="mailto:ramyafashionsboutique@gmail.com" style="color:#D4A84B;text-decoration:none;">ramyafashionsboutique@gmail.com</a>
                </p>
                <p style="margin:0;font-size:11px;color:#A69890;">
                  <a href="https://www.ramyafashionsandproducts.in" style="color:#D4A84B;text-decoration:none;">www.ramyafashionsandproducts.in</a>
                  ${STORE_GSTIN ? ` · GSTIN: ${escapeHtml(STORE_GSTIN)}` : ''}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildConfirmationHtml(order, isOwnerCopy = false) {
  const items = Array.isArray(order.items) ? order.items : []
  const rowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #EFE5D8;font-size:13px;">
          <strong>${escapeHtml(item.name)}</strong><br />
          <span style="color:#8E671A;font-size:11px;font-weight:700;">${escapeHtml(item.code)}</span>
        </td>
        <td align="center" style="padding:10px 8px;border-bottom:1px solid #EFE5D8;font-size:13px;">${escapeHtml(item.qty)}</td>
        <td align="right" style="padding:10px 8px;border-bottom:1px solid #EFE5D8;font-size:13px;font-weight:700;">
          ${escapeHtml(formatINR((Number(item.qty) || 0) * (Number(item.price) || 0)))}
        </td>
      </tr>`
    )
    .join('')

  const heading = isOwnerCopy
    ? `New Verified Order: ${escapeHtml(order.order_ref)}`
    : `Thank you for your order, ${escapeHtml(order.customer_name)}!`

  const intro = isOwnerCopy
    ? `A new Razorpay-verified order has been placed. Please pack and dispatch within 24–48 hours.`
    : `Your payment has been verified and your saree order is confirmed. We will email you again as soon as your parcel is dispatched with tracking details.`

  const body = `
    <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#164633;">Order Confirmed</p>
    <h1 style="margin:0 0 10px;font-family:Georgia,serif;font-size:24px;color:#221713;">${heading}</h1>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#6E5A52;">${intro}</p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FBF7F1;border:1px solid #E8DAC6;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:12px 16px;font-size:12px;">
          <strong>Order Ref:</strong> ${escapeHtml(order.order_ref)}<br />
          ${order.razorpay_payment_id ? `<strong>Payment ID:</strong> ${escapeHtml(order.razorpay_payment_id)}<br />` : ''}
          <strong>Status:</strong> ${escapeHtml(order.status || 'Confirmed')}
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;">
      <thead>
        <tr style="background:#F4ECDF;">
          <th align="left" style="padding:8px;font-size:11px;text-transform:uppercase;color:#6E5A52;">Saree</th>
          <th align="center" style="padding:8px;font-size:11px;text-transform:uppercase;color:#6E5A52;">Qty</th>
          <th align="right" style="padding:8px;font-size:11px;text-transform:uppercase;color:#6E5A52;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#6E5A52;">Subtotal</td>
        <td align="right" style="padding:4px 0;font-size:13px;">${escapeHtml(formatINR(order.subtotal))}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#6E5A52;">Shipping</td>
        <td align="right" style="padding:4px 0;font-size:13px;">${escapeHtml(formatINR(order.shipping))}</td>
      </tr>
      <tr>
        <td style="padding:10px 0 0;font-size:16px;font-weight:700;border-top:1px solid #E8DAC6;">Total Paid</td>
        <td align="right" style="padding:10px 0 0;font-size:18px;font-weight:800;color:#164633;border-top:1px solid #E8DAC6;">${escapeHtml(formatINR(order.total))}</td>
      </tr>
      <tr>
        <td colspan="2" align="right" style="padding:4px 0 0;font-size:11px;color:#6E5A52;">
          All saree prices are inclusive of 5% GST${STORE_HSN ? ` (HSN: ${escapeHtml(STORE_HSN)})` : ''}${STORE_GSTIN ? ` · GSTIN: ${escapeHtml(STORE_GSTIN)}` : ''}
        </td>
      </tr>
    </table>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FBF7F1;border:1px solid #E8DAC6;border-radius:12px;margin-bottom:18px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;line-height:1.5;">
          <strong style="text-transform:uppercase;font-size:11px;letter-spacing:1.5px;color:#8E671A;">Delivery Address</strong><br />
          <strong>${escapeHtml(order.customer_name)}</strong> (${escapeHtml(order.customer_phone)})<br />
          ${escapeHtml(order.address)}<br />
          ${escapeHtml(order.city)}, ${escapeHtml(order.state)} - ${escapeHtml(order.pincode)}
        </td>
      </tr>
    </table>

    ${
      isOwnerCopy
        ? ''
        : `<p style="margin:0;padding:12px 14px;background:#FFF8E7;border:1px solid #E8D09B;border-radius:10px;font-size:12px;line-height:1.5;color:#4B3831;">
            <strong>Important:</strong> Estimated delivery is <strong>5–7 working days</strong>. Please record a continuous, uncut parcel-opening (unboxing) video from start to finish — mandatory for any damage/defect claim.
          </p>`
    }
  `
  return wrapLayout(heading, body)
}

function buildShippingHtml(order) {
  const status = order.status || 'Dispatched'
  const courierUrl = getCourierUrl(order.courier_name, order.tracking_id)
  const heading = `Order ${escapeHtml(status)} — ${escapeHtml(order.order_ref)}`

  const statusNote =
    status === 'Delivered'
      ? 'Your saree parcel has been delivered! Thank you for shopping with Ramya Fashions.'
      : status === 'Packed'
        ? 'Your saree has been hand-checked, neatly folded in a protective cover, and packed for dispatch.'
        : 'Great news! Your saree order is on its way to you. Use the tracking details below to follow your parcel.'

  const body = `
    <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#164633;">Shipping Update</p>
    <h1 style="margin:0 0 10px;font-family:Georgia,serif;font-size:24px;color:#221713;">Hello ${escapeHtml(order.customer_name)}, your order is ${escapeHtml(status)}!</h1>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#6E5A52;">${statusNote}</p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FBF7F1;border:1px solid #E8DAC6;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:16px;font-size:14px;line-height:1.7;">
          <strong>Order Ref:</strong> ${escapeHtml(order.order_ref)}<br />
          <strong>Status:</strong> <span style="color:#164633;font-weight:700;">${escapeHtml(status)}</span><br />
          ${order.courier_name ? `<strong>Courier Partner:</strong> ${escapeHtml(order.courier_name)}<br />` : ''}
          ${order.tracking_id ? `<strong>Tracking ID:</strong> <span style="font-family:monospace;font-size:15px;font-weight:700;">${escapeHtml(order.tracking_id)}</span><br />` : ''}
          <strong>Estimated Delivery:</strong> 5 to 7 working days
        </td>
      </tr>
    </table>

    ${
      courierUrl
        ? `<p style="text-align:center;margin:0 0 20px;">
            <a href="${escapeHtml(courierUrl)}" style="display:inline-block;background:#164633;color:#FFFDF9;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:12px 28px;border-radius:999px;">
              Track Your Shipment
            </a>
          </p>`
        : ''
    }

    <p style="margin:0;padding:12px 14px;background:#FFF8E7;border:1px solid #E8D09B;border-radius:10px;font-size:12px;line-height:1.5;color:#4B3831;">
      <strong>Reminder:</strong> Please record a continuous, uncut unboxing video while opening your parcel showing the shipping label clearly — strictly mandatory for any damage/defect claim.
    </p>
  `
  return wrapLayout(heading, body)
}

async function sendViaResend(apiKey, payload) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return res.status(200).json({
      configured: false,
      sent: false,
      message: 'Add RESEND_API_KEY in Vercel Environment Variables to enable automatic emails.',
    })
  }

  const from =
    process.env.EMAIL_FROM || 'Ramya Fashions and Products <orders@ramyafashionsandproducts.in>'
  const ownerEmail = process.env.STORE_OWNER_EMAIL || 'ramyafashionsboutique@gmail.com'

  try {
    const { type, order } = req.body || {}
    if (!order || !order.order_ref) {
      return res.status(400).json({ error: 'Valid order object with order_ref is required.' })
    }

    const customerEmail = String(order.customer_email || '').trim()
    const validCustomerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
    const results = []

    if (type === 'order_confirmation') {
      if (validCustomerEmail) {
        const r = await sendViaResend(apiKey, {
          from,
          to: [customerEmail],
          reply_to: ownerEmail,
          subject: `Order Confirmed — ${order.order_ref} | Ramya Fashions`,
          html: buildConfirmationHtml(order, false),
        })
        results.push({ target: 'customer', ...r })
      }
      if (ownerEmail) {
        const r = await sendViaResend(apiKey, {
          from,
          to: [ownerEmail],
          reply_to: validCustomerEmail ? customerEmail : ownerEmail,
          subject: `New Order ${order.order_ref} — ${formatINR(order.total)} (${order.customer_name})`,
          html: buildConfirmationHtml(order, true),
        })
        results.push({ target: 'owner', ...r })
      }
      const anyOk = results.some((r) => r.ok)
      return res.status(anyOk ? 200 : 502).json({ configured: true, sent: anyOk, results })
    }

    if (type === 'shipping_update') {
      if (!validCustomerEmail) {
        return res.status(200).json({
          configured: true,
          sent: false,
          reason: 'No valid customer_email on this order.',
        })
      }
      const r = await sendViaResend(apiKey, {
        from,
        to: [customerEmail],
        reply_to: ownerEmail,
        subject: `Order ${order.status || 'Updated'} — ${order.order_ref} | Ramya Fashions`,
        html: buildShippingHtml(order),
      })
      return res.status(r.ok ? 200 : 502).json({ configured: true, sent: r.ok, result: r })
    }

    return res.status(400).json({ error: 'Unknown email type.' })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Email API error' })
  }
}
