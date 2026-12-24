// Indian Courier partners & direct tracking URLs
export const COURIERS = [
  {
    id: 'dtdc',
    name: 'DTDC',
    url: 'https://www.dtdc.in/tracking.asp',
  },
  {
    id: 'professional',
    name: 'The Professional Couriers',
    url: 'https://www.tpcindia.com/',
  },
  {
    id: 'st-courier',
    name: 'ST Courier',
    url: 'https://stcourier.com/track/shipment',
  },
  {
    id: 'india-post',
    name: 'India Post',
    url: 'https://www.indiapost.gov.in/',
  },
  {
    id: 'delhivery',
    name: 'Delhivery',
    url: 'https://www.delhivery.com/tracking',
  },
  {
    id: 'shiprocket',
    name: 'Shiprocket',
    url: 'https://shiprocket.co/tracking/',
  },
  {
    id: 'amazon-shipping',
    name: 'Amazon Shipping',
    url: 'https://track.amazon.in/',
  },
]

export const ORDER_STATUSES = ['Confirmed', 'Packed', 'Dispatched', 'Delivered']

export function getCourierByName(name) {
  return (
    COURIERS.find((c) => c.name.toLowerCase() === String(name || '').toLowerCase() || c.id === name) ||
    null
  )
}

export function getCourierTrackingUrl(courierName, trackingId = '') {
  const courier = getCourierByName(courierName)
  if (!courier) return ''
  const awb = String(trackingId || '').trim()
  if (courier.id === 'shiprocket' && awb) {
    return `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`
  }
  return courier.url
}

export function buildCustomerTrackingWhatsApp(order) {
  const trackingUrl = getCourierTrackingUrl(order.courier_name, order.tracking_id)
  const cleanPhone = String(order.customer_phone || '').replace(/\D/g, '').slice(-10)
  const lines = [
    `Hello ${order.customer_name}! Your order from *Ramya Fashions and Products* has been *${order.status}*! 🎉`,
    '',
    `Order ID: *${order.order_ref}*`,
    ...(order.courier_name ? [`Courier: *${order.courier_name}*`] : []),
    ...(order.tracking_id ? [`Tracking ID: *${order.tracking_id}*`] : []),
    ...(trackingUrl ? [`Track here: ${trackingUrl}`] : []),
    '',
    'Estimated delivery: *5 to 7 working days*.',
    'Thank you for shopping with us! 💛',
  ]
  const text = encodeURIComponent(lines.join('\n'))
  return cleanPhone.length === 10 ? `https://wa.me/91${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`
}
