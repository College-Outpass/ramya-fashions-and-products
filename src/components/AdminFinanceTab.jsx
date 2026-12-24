import { useState, useMemo, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import {
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Download,
  Plus,
  Trash2,
  Settings2,
  ShoppingBag,
  Percent,
  Package,
  BarChart2,
} from 'lucide-react'
import { COLLECTIONS, SAREE_SHADES, STORE_CONFIG, formatINR } from '../data/sarees'
import { ORDER_STATUSES } from '../data/couriers'

const FINANCE_KEY = 'rf_finance_config_v1'

const DEFAULT_CONFIG = {
  collectionCosts: {}, // { [collectionId]: number }
  avgCourierCost: 85, // ₹ per order (actual courier paid)
  packingCostPerSaree: 15, // ₹ per saree (cover + label)
  gatewayFeePct: 2, // Razorpay fee %
  gstRatePct: 5, // Included GST % on unstitched sarees (flat 5%)
  hsnCode: STORE_CONFIG.hsnCode || '5408', // 5408 Art Silk / Viscose, 5007 Pure Silk, 5407 Synthetic
  expenses: [], // [{ id, month: 'YYYY-MM', title, category, amount }]
}

function loadConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(FINANCE_KEY) || '{}')
    return {
      ...DEFAULT_CONFIG,
      ...raw,
      collectionCosts: raw?.collectionCosts || {},
      expenses: Array.isArray(raw?.expenses) ? raw.expenses : [],
    }
  } catch {
    return DEFAULT_CONFIG
  }
}

function getOrderMonthKey(order) {
  const d = order?.created_at ? new Date(order.created_at) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function formatMonthLabel(key) {
  if (!key || !/^\d{4}-\d{2}$/.test(key)) return key || 'Unknown'
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

function getCollectionIdForCode(code) {
  const clean = String(code || '').trim().toUpperCase()
  const shade = SAREE_SHADES.find((s) => s.code.toUpperCase() === clean)
  if (shade) return shade.collectionId
  const prefix = clean.split('-')[0]
  if (prefix === 'KBR') return 'kubera-soft'
  if (prefix === 'KBF') return 'kubera-fancy'
  const byPrefix = COLLECTIONS.find((c) => c.prefix && c.prefix.toUpperCase() === prefix)
  return byPrefix?.id || COLLECTIONS[0]?.id || 'other'
}

export default function AdminFinanceTab({ orders = [], uniqueVisitors = 0, adminKey = '' }) {
  const [config, setConfig] = useState(loadConfig)
  const [syncStatus, setSyncStatus] = useState('loading') // 'loading' | 'synced' | 'saving' | 'table-missing' | 'local'
  const hydratedRef = useRef(false)
  const skipNextSyncRef = useRef(false)
  const [showSettings, setShowSettings] = useState(false)
  const [expError, setExpError] = useState('')
  const [range, setRange] = useState('all') // 'all' | 'this-month' | 'last-30' | 'last-month' | 'YYYY-MM'
  const [expForm, setExpForm] = useState(() => {
    const now = new Date()
    return {
      month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      title: '',
      category: 'Instagram / Ads',
      amount: '',
    }
  })

  // Load cloud-synced settings from Supabase on mount
  useEffect(() => {
    let cancelled = false
    const headers = adminKey ? { 'x-admin-key': adminKey } : {}
    fetch('/api/admin-settings', { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return
        if (!data || !data.configured) {
          setSyncStatus('local')
          hydratedRef.current = true
          return
        }
        if (data.tableMissing) {
          setSyncStatus('table-missing')
          hydratedRef.current = true
          return
        }
        if (data.config && typeof data.config === 'object') {
          const merged = {
            ...DEFAULT_CONFIG,
            ...data.config,
            collectionCosts: data.config.collectionCosts || {},
            expenses: Array.isArray(data.config.expenses) ? data.config.expenses : [],
          }
          skipNextSyncRef.current = true
          setConfig(merged)
          try {
            localStorage.setItem(FINANCE_KEY, JSON.stringify(merged))
          } catch {
            // ignore
          }
          setSyncStatus('synced')
        } else {
          // First-time cloud seed: push existing browser settings up to Supabase
          const local = loadConfig()
          const hasLocalData =
            Object.values(local.collectionCosts || {}).some((v) => Number(v) > 0) ||
            (local.expenses || []).length > 0
          if (hasLocalData) {
            fetch('/api/admin-settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...headers },
              body: JSON.stringify({ config: local }),
            })
              .then((r) => r.json().catch(() => ({})))
              .then((res) => {
                if (cancelled) return
                setSyncStatus(res?.tableMissing ? 'table-missing' : res?.saved ? 'synced' : 'local')
              })
              .catch(() => {
                if (!cancelled) setSyncStatus('local')
              })
          } else {
            setSyncStatus('synced')
          }
        }
        hydratedRef.current = true
      })
      .catch(() => {
        if (!cancelled) {
          setSyncStatus('local')
          hydratedRef.current = true
        }
      })
    return () => {
      cancelled = true
    }
  }, [adminKey])

  // Save to localStorage immediately + debounced sync to Supabase
  useEffect(() => {
    try {
      localStorage.setItem(FINANCE_KEY, JSON.stringify(config))
    } catch {
      // ignore quota error
    }
    if (!hydratedRef.current || syncStatus === 'local' || syncStatus === 'table-missing') return
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false
      return
    }
    const timer = setTimeout(() => {
      setSyncStatus('saving')
      const headers = { 'Content-Type': 'application/json' }
      if (adminKey) headers['x-admin-key'] = adminKey
      fetch('/api/admin-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({ config }),
      })
        .then((r) => r.json().catch(() => ({})))
        .then((res) => {
          if (res?.tableMissing) setSyncStatus('table-missing')
          else if (res?.saved) setSyncStatus('synced')
          else setSyncStatus('local')
        })
        .catch(() => setSyncStatus('local'))
    }, 800)
    return () => clearTimeout(timer)
  }, [config])

  const now = new Date()
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`

  const monthChoices = useMemo(() => {
    const set = new Set([thisMonthKey])
    orders.forEach((o) => {
      const k = getOrderMonthKey(o)
      if (k) set.add(k)
    })
    config.expenses.forEach((e) => {
      if (e.month) set.add(e.month)
    })
    return Array.from(set).sort().reverse()
  }, [orders, config.expenses, thisMonthKey])

  const filterByRange = (dateStr, monthKeyOverride) => {
    if (range === 'all') return true
    const mKey = monthKeyOverride || ''
    if (range === 'this-month') return mKey === thisMonthKey
    if (range === 'last-month') return mKey === lastMonthKey
    if (/^\d{4}-\d{2}$/.test(range)) return mKey === range
    if (range === 'last-30') {
      const dt = dateStr ? new Date(dateStr) : mKey ? new Date(`${mKey}-15`) : null
      if (!dt || Number.isNaN(dt.getTime())) return false
      return now.getTime() - dt.getTime() <= 30 * 24 * 60 * 60 * 1000
    }
    return true
  }

  const calcOrderBreakdown = (order) => {
    const items = Array.isArray(order.items) ? order.items : []
    let units = 0
    let cogs = 0
    items.forEach((it) => {
      const qty = Math.max(0, Number(it.qty) || 0)
      units += qty
      const colId = getCollectionIdForCode(it.code)
      const unitCost = Number(config.collectionCosts[colId]) || 0
      cogs += qty * unitCost
    })
    const subtotal = Number(order.subtotal) || 0
    const shippingCollected = Number(order.shipping) || 0
    const revenue = Number(order.total) || subtotal + shippingCollected
    const courierPaid = Number(config.avgCourierCost) || 0
    const packing = units * (Number(config.packingCostPerSaree) || 0)
    const gatewayFee = Math.round(revenue * ((Number(config.gatewayFeePct) || 0) / 100))
    const totalCost = cogs + courierPaid + packing + gatewayFee
    const profit = revenue - totalCost
    return { units, cogs, subtotal, shippingCollected, revenue, courierPaid, packing, gatewayFee, totalCost, profit }
  }

  const filteredOrders = useMemo(
    () => orders.filter((o) => filterByRange(o.created_at, getOrderMonthKey(o))),
    [orders, range, thisMonthKey, lastMonthKey]
  )

  const filteredExpenses = useMemo(
    () => config.expenses.filter((e) => filterByRange('', e.month)),
    [config.expenses, range, thisMonthKey, lastMonthKey]
  )

  const summary = useMemo(() => {
    let revenue = 0
    let subtotal = 0
    let shippingCollected = 0
    let units = 0
    let cogs = 0
    let courierPaid = 0
    let packing = 0
    let gatewayFee = 0

    filteredOrders.forEach((o) => {
      const b = calcOrderBreakdown(o)
      revenue += b.revenue
      subtotal += b.subtotal
      shippingCollected += b.shippingCollected
      units += b.units
      cogs += b.cogs
      courierPaid += b.courierPaid
      packing += b.packing
      gatewayFee += b.gatewayFee
    })

    const fixedExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
    const totalCosts = cogs + courierPaid + packing + gatewayFee + fixedExpenses
    const netProfit = revenue - totalCosts
    const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 1000) / 10 : 0
    const aov = filteredOrders.length > 0 ? Math.round(revenue / filteredOrders.length) : 0
    const conversionPct =
      uniqueVisitors > 0 ? Math.round((filteredOrders.length / uniqueVisitors) * 1000) / 10 : 0

    return {
      orderCount: filteredOrders.length,
      units,
      revenue,
      subtotal,
      shippingCollected,
      cogs,
      courierPaid,
      packing,
      gatewayFee,
      fixedExpenses,
      totalCosts,
      netProfit,
      marginPct,
      aov,
      conversionPct,
    }
  }, [filteredOrders, filteredExpenses, config, uniqueVisitors])

  const hasAnyCostEntered =
    Object.values(config.collectionCosts).some((v) => Number(v) > 0) ||
    summary.fixedExpenses > 0

  // Monthly P&L breakdown (always uses all data sorted newest -> oldest)
  const monthlyRows = useMemo(() => {
    const map = new Map()
    const ensure = (k) => {
      if (!map.has(k)) {
        map.set(k, {
          month: k,
          orders: 0,
          units: 0,
          revenue: 0,
          cogs: 0,
          variableFees: 0,
          fixedExpenses: 0,
        })
      }
      return map.get(k)
    }

    orders.forEach((o) => {
      const k = getOrderMonthKey(o)
      if (!k) return
      const r = ensure(k)
      const b = calcOrderBreakdown(o)
      r.orders += 1
      r.units += b.units
      r.revenue += b.revenue
      r.cogs += b.cogs
      r.variableFees += b.courierPaid + b.packing + b.gatewayFee
    })

    config.expenses.forEach((e) => {
      if (!e.month) return
      const r = ensure(e.month)
      r.fixedExpenses += Number(e.amount) || 0
    })

    return Array.from(map.values())
      .map((r) => {
        const net = r.revenue - r.cogs - r.variableFees - r.fixedExpenses
        const margin = r.revenue > 0 ? Math.round((net / r.revenue) * 1000) / 10 : 0
        return { ...r, net, margin }
      })
      .sort((a, b) => b.month.localeCompare(a.month))
  }, [orders, config])

  const maxMonthlyVal = Math.max(
    1,
    ...monthlyRows.map((r) => Math.max(r.revenue, Math.abs(r.net)))
  )

  // Collection / Category Performance
  const categoryStats = useMemo(() => {
    const map = {}
    COLLECTIONS.forEach((c) => {
      map[c.id] = {
        id: c.id,
        name: c.shortName || c.name,
        units: 0,
        revenue: 0,
        cogs: 0,
        unitCost: Number(config.collectionCosts[c.id]) || 0,
      }
    })
    filteredOrders.forEach((o) => {
      ;(Array.isArray(o.items) ? o.items : []).forEach((it) => {
        const colId = getCollectionIdForCode(it.code)
        if (!map[colId]) {
          map[colId] = { id: colId, name: colId, units: 0, revenue: 0, cogs: 0, unitCost: 0 }
        }
        const qty = Math.max(0, Number(it.qty) || 0)
        const price = Number(it.price) || 0
        map[colId].units += qty
        map[colId].revenue += qty * price
        map[colId].cogs += qty * (Number(config.collectionCosts[colId]) || 0)
      })
    })
    return Object.values(map)
      .map((c) => ({
        ...c,
        profit: c.revenue - c.cogs,
        margin: c.revenue > 0 ? Math.round(((c.revenue - c.cogs) / c.revenue) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue)
  }, [filteredOrders, config.collectionCosts])

  // Top Selling Sarees
  const topSarees = useMemo(() => {
    const map = {}
    filteredOrders.forEach((o) => {
      ;(Array.isArray(o.items) ? o.items : []).forEach((it) => {
        const key = it.code || it.name
        if (!map[key]) map[key] = { code: it.code, name: it.name, units: 0, revenue: 0 }
        const qty = Math.max(0, Number(it.qty) || 0)
        map[key].units += qty
        map[key].revenue += qty * (Number(it.price) || 0)
      })
    })
    return Object.values(map)
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
      .slice(0, 8)
  }, [filteredOrders])

  // Status Pipeline
  const statusPipeline = useMemo(() => {
    const map = {}
    ORDER_STATUSES.forEach((st) => {
      map[st] = { status: st, count: 0, value: 0 }
    })
    filteredOrders.forEach((o) => {
      const st = map[o.status] ? o.status : 'Confirmed'
      map[st].count += 1
      map[st].value += Number(o.total) || 0
    })
    return Object.values(map)
  }, [filteredOrders])

  const handleAddExpense = (e) => {
    e.preventDefault()
    const amount = Math.round(Number(expForm.amount) || 0)
    if (amount <= 0) {
      setExpError('Please enter a valid amount greater than ₹0.')
      return
    }
    const cleanTitle = expForm.title.trim() || expForm.category || 'Expense'
    setExpError('')
    setConfig((prev) => ({
      ...prev,
      expenses: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          month: expForm.month || thisMonthKey,
          title: cleanTitle,
          category: expForm.category,
          amount,
        },
        ...prev.expenses,
      ],
    }))
    setExpForm((p) => ({ ...p, title: '', amount: '' }))
  }

  const handleDeleteExpense = (id) => {
    setConfig((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }))
  }

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new()

    const pnlSheet = XLSX.utils.json_to_sheet(
      monthlyRows.map((r) => ({
        Month: formatMonthLabel(r.month),
        Orders: r.orders,
        Sarees_Sold: r.units,
        Revenue_INR: r.revenue,
        COGS_INR: r.cogs,
        Courier_Packing_Fees_INR: r.variableFees,
        Fixed_Expenses_INR: r.fixedExpenses,
        Net_Profit_Loss_INR: r.net,
        Margin_Pct: `${r.margin}%`,
      }))
    )
    XLSX.utils.book_append_sheet(wb, pnlSheet, 'Monthly P&L')

    const catSheet = XLSX.utils.json_to_sheet(
      categoryStats.map((c) => ({
        Collection: c.name,
        Units_Sold: c.units,
        Revenue_INR: c.revenue,
        Unit_Cost_INR: c.unitCost,
        COGS_INR: c.cogs,
        Gross_Profit_INR: c.profit,
        Margin_Pct: `${c.margin}%`,
      }))
    )
    XLSX.utils.book_append_sheet(wb, catSheet, 'By Collection')

    const ledgerSheet = XLSX.utils.json_to_sheet(
      filteredOrders.map((o) => {
        const b = calcOrderBreakdown(o)
        return {
          Order_Ref: o.order_ref,
          Date: o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN') : '',
          Customer: o.customer_name,
          Phone: o.customer_phone,
          City: o.city,
          State: o.state,
          Status: o.status,
          Units: b.units,
          Revenue_INR: b.revenue,
          COGS_INR: b.cogs,
          Courier_INR: b.courierPaid,
          Packing_INR: b.packing,
          Gateway_Fee_INR: b.gatewayFee,
          Order_Profit_INR: b.profit,
        }
      })
    )
    XLSX.utils.book_append_sheet(wb, ledgerSheet, 'Orders Ledger')

    const expSheet = XLSX.utils.json_to_sheet(
      config.expenses.map((e) => ({
        Month: formatMonthLabel(e.month),
        Category: e.category,
        Title: e.title,
        Amount_INR: e.amount,
      }))
    )
    XLSX.utils.book_append_sheet(wb, expSheet, 'Expenses')

    // CA-ready GST Report sheet (back-calculated from GST-inclusive saree subtotal)
    const gstRate = Number(config.gstRatePct) > 0 ? Number(config.gstRatePct) : 5
    const hsnCode = String(config.hsnCode || STORE_CONFIG.hsnCode || '5408').trim() || '5408'
    const halfRate = gstRate / 2
    const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100
    const isKarnataka = (st) => {
      const s = String(st || '').trim().toLowerCase()
      return s === 'karnataka' || s === 'ka' || s.includes('karnataka')
    }

    let sumSareeGross = 0
    let sumUnits = 0
    let sumTaxable = 0
    let sumCgst = 0
    let sumSgst = 0
    let sumIgst = 0
    let sumGst = 0
    let sumShipping = 0
    let sumGrand = 0

    const gstRows = filteredOrders.map((o) => {
      const b = calcOrderBreakdown(o)
      const shipping = r2(o.shipping)
      const grand = r2(o.total)
      const sareeGross = r2(o.subtotal != null ? o.subtotal : Math.max(0, grand - shipping))
      const taxable = r2(sareeGross / (1 + gstRate / 100))
      const totalGst = r2(sareeGross - taxable)
      const intra = isKarnataka(o.state)
      const cgst = intra ? r2(totalGst / 2) : 0
      const sgst = intra ? r2(totalGst - cgst) : 0
      const igst = intra ? 0 : totalGst

      sumUnits += b.units
      sumSareeGross += sareeGross
      sumTaxable += taxable
      sumCgst += cgst
      sumSgst += sgst
      sumIgst += igst
      sumGst += totalGst
      sumShipping += shipping
      sumGrand += grand

      return {
        Seller_GSTIN: STORE_CONFIG.gstin || '',
        Order_Ref: o.order_ref,
        Date: o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN') : '',
        Customer: o.customer_name,
        State: o.state || '',
        Supply_Type: intra ? 'Intra-State (KA)' : 'Inter-State',
        HSN_Code: hsnCode,
        Qty_PCS: b.units,
        Status: o.status,
        Saree_Gross_Incl_GST: sareeGross,
        Taxable_Value: taxable,
        GST_Rate_Pct: `${gstRate}%`,
        [`CGST_${halfRate}pct`]: cgst,
        [`SGST_${halfRate}pct`]: sgst,
        [`IGST_${gstRate}pct`]: igst,
        Total_GST_On_Sarees: totalGst,
        Shipping_Separate_INR: shipping,
        Order_Total_INR: grand,
      }
    })

    gstRows.push({
      Seller_GSTIN: STORE_CONFIG.gstin || '',
      Order_Ref: 'TOTAL',
      Date: '',
      Customer: `${filteredOrders.length} orders`,
      State: '',
      Supply_Type: '',
      HSN_Code: hsnCode,
      Qty_PCS: sumUnits,
      Status: '',
      Saree_Gross_Incl_GST: r2(sumSareeGross),
      Taxable_Value: r2(sumTaxable),
      GST_Rate_Pct: `${gstRate}%`,
      [`CGST_${halfRate}pct`]: r2(sumCgst),
      [`SGST_${halfRate}pct`]: r2(sumSgst),
      [`IGST_${gstRate}pct`]: r2(sumIgst),
      Total_GST_On_Sarees: r2(sumGst),
      Shipping_Separate_INR: r2(sumShipping),
      Order_Total_INR: r2(sumGrand),
    })

    const gstSheet = XLSX.utils.json_to_sheet(gstRows)
    XLSX.utils.book_append_sheet(wb, gstSheet, 'GST Report (CA)')

    const hsnSheet = XLSX.utils.json_to_sheet([
      {
        HSN_Code: hsnCode,
        Description: 'Unstitched Woven Sarees (Art Silk / Silk Blend)',
        UQC: 'PCS',
        Total_Qty: sumUnits,
        Total_Value_INR: r2(sumSareeGross),
        Rate_Pct: gstRate,
        Taxable_Value_INR: r2(sumTaxable),
        [`CGST_${halfRate}pct`]: r2(sumCgst),
        [`SGST_${halfRate}pct`]: r2(sumSgst),
        [`IGST_${gstRate}pct`]: r2(sumIgst),
        Total_Tax_INR: r2(sumGst),
        Note: '5408 Art Silk/Viscose | 5007 Pure Silk | 5407 Synthetic Filament',
      },
    ])
    XLSX.utils.book_append_sheet(wb, hsnSheet, 'HSN Summary (GSTR-1)')

    XLSX.writeFile(wb, `ramya-fashions-pnl-gst-${thisMonthKey}.xlsx`)
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Select report period"
            className="rounded-full border border-espresso/15 bg-ivory-pure px-4 py-2 text-xs font-bold text-espresso outline-none focus:border-emerald-silk"
          >
            <option value="all">All Time</option>
            <option value="this-month">This Month ({formatMonthLabel(thisMonthKey)})</option>
            <option value="last-30">Last 30 Days</option>
            <option value="last-month">Last Month ({formatMonthLabel(lastMonthKey)})</option>
            {monthChoices.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              showSettings
                ? 'bg-espresso text-ivory-pure'
                : 'border border-espresso/15 bg-ivory-pure text-espresso hover:border-zari'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Cost &amp; Margin Setup
          </button>

          <span
            className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
              syncStatus === 'synced'
                ? 'bg-emerald-soft text-emerald-silk'
                : syncStatus === 'saving'
                  ? 'bg-zari-soft text-espresso'
                  : syncStatus === 'table-missing'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-ivory-warm text-espresso-muted'
            }`}
            title={
              syncStatus === 'table-missing'
                ? 'Run supabase/schema.sql in Supabase SQL Editor to enable multi-device cloud sync'
                : syncStatus === 'synced'
                  ? 'Synced across all devices via Supabase'
                  : 'Saved in this browser'
            }
          >
            {syncStatus === 'synced'
              ? 'Cloud Synced'
              : syncStatus === 'saving'
                ? 'Saving...'
                : syncStatus === 'table-missing'
                  ? 'Run SQL to Sync'
                  : syncStatus === 'loading'
                    ? 'Syncing...'
                    : 'Browser Only'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-silk px-4 py-2 text-xs font-bold text-ivory-pure shadow transition hover:bg-emerald-deep"
        >
          <Download className="h-3.5 w-3.5 text-zari-bright" />
          Export P&amp;L &amp; GST Excel
        </button>
      </div>

      {!hasAnyCostEntered && (
        <div className="rounded-2xl border border-zari/40 bg-zari-soft/40 px-4 py-3 text-xs text-espresso-soft">
          <strong>Tip:</strong> Click <strong>Cost &amp; Margin Setup</strong> above to enter your
          actual saree purchase/making cost per category so your Net Profit &amp; Loss numbers are
          100% accurate.
        </div>
      )}

      {/* Editable Cost & Expense Settings Panel */}
      {showSettings && (
        <div className="rounded-3xl border border-zari/35 bg-ivory-pure p-5 shadow-md">
          <h3 className="font-display text-xl font-bold text-espresso">
            Product Cost (COGS) &amp; Operational Costs
          </h3>
          <p className="mt-1 text-xs text-espresso-muted">
            {syncStatus === 'synced'
              ? 'Cloud-synced across your laptop & phone via Supabase. Updates recalculate all monthly profits automatically.'
              : syncStatus === 'table-missing'
                ? 'Saved in this browser. Run the new admin_settings SQL from supabase/schema.sql in Supabase SQL Editor to sync across devices.'
                : 'Saved in this browser. Update anytime to recalculate all monthly profits accurately.'}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {COLLECTIONS.map((col) => (
              <div key={col.id} className="rounded-2xl border border-espresso/10 bg-ivory p-3">
                <label className="block truncate text-[11px] font-bold text-espresso">
                  {col.shortName} Cost (₹)
                </label>
                <p className="text-[10px] text-espresso-muted">
                  Selling price: {formatINR(col.offerPrice)}
                </p>
                <input
                  type="number"
                  min={0}
                  value={config.collectionCosts[col.id] ?? ''}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      collectionCosts: {
                        ...prev.collectionCosts,
                        [col.id]: e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  placeholder="Enter cost ₹"
                  className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-espresso/10 bg-ivory p-3">
              <label className="block text-[11px] font-bold text-espresso">
                Actual Courier Cost / Order (₹)
              </label>
              <input
                type="number"
                min={0}
                value={config.avgCourierCost}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, avgCourierCost: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
              />
            </div>
            <div className="rounded-2xl border border-espresso/10 bg-ivory p-3">
              <label className="block text-[11px] font-bold text-espresso">
                Packing Cost / Saree (₹)
              </label>
              <input
                type="number"
                min={0}
                value={config.packingCostPerSaree}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    packingCostPerSaree: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
              />
            </div>
            <div className="rounded-2xl border border-espresso/10 bg-ivory p-3">
              <label className="block text-[11px] font-bold text-espresso">
                Razorpay Gateway Fee (%)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={config.gatewayFeePct}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, gatewayFeePct: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
              />
            </div>
            <div className="rounded-2xl border border-espresso/10 bg-ivory p-3">
              <label className="block text-[11px] font-bold text-espresso">
                Included GST Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={28}
                step={0.5}
                value={config.gstRatePct ?? 5}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, gstRatePct: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
              />
              <p className="mt-1 text-[9.5px] text-espresso-muted">Unstitched sarees: flat 5%</p>
            </div>
            <div className="rounded-2xl border border-espresso/10 bg-ivory p-3">
              <label className="block text-[11px] font-bold text-espresso">
                Saree HSN Code
              </label>
              <input
                type="text"
                maxLength={10}
                value={config.hsnCode ?? '5408'}
                onChange={(e) => setConfig((p) => ({ ...p, hsnCode: e.target.value }))}
                placeholder="5408"
                className="price-num mt-1.5 w-full rounded-xl border border-espresso/15 bg-ivory-pure px-3 py-1.5 text-sm font-bold outline-none focus:border-emerald-silk"
              />
              <p className="mt-1 text-[9.5px] text-espresso-muted">5408 Art Silk · 5007 Pure · 5407 Poly</p>
            </div>
          </div>
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-zari/25 bg-ivory-pure p-4 shadow-sm">
          <div className="flex items-center justify-between text-emerald-silk">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Sales</span>
            <IndianRupee className="h-4 w-4" />
          </div>
          <p className="price-num mt-2 text-2xl font-extrabold text-espresso sm:text-3xl">
            {formatINR(summary.revenue)}
          </p>
          <p className="mt-1 text-[11px] text-espresso-muted">
            {summary.orderCount} orders · {summary.units} sarees sold
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            summary.netProfit >= 0
              ? 'border-emerald-silk/30 bg-emerald-soft/60'
              : 'border-red-300 bg-red-50'
          }`}
        >
          <div
            className={`flex items-center justify-between ${
              summary.netProfit >= 0 ? 'text-emerald-silk' : 'text-red-700'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {summary.netProfit >= 0 ? 'Net Profit' : 'Net Loss'}
            </span>
            {summary.netProfit >= 0 ? (
              <TrendingUp className="h-4 w-4" />
            ) : (
              <TrendingDown className="h-4 w-4" />
            )}
          </div>
          <p
            className={`price-num mt-2 text-2xl font-extrabold sm:text-3xl ${
              summary.netProfit >= 0 ? 'text-emerald-silk' : 'text-red-700'
            }`}
          >
            {summary.netProfit < 0 ? '− ' : ''}
            {formatINR(Math.abs(summary.netProfit))}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-espresso-soft">
            Margin: {summary.marginPct}%
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/12 bg-ivory-pure p-4 shadow-sm">
          <div className="flex items-center justify-between text-zari-deep">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Costs</span>
            <Package className="h-4 w-4" />
          </div>
          <p className="price-num mt-2 text-2xl font-extrabold text-espresso sm:text-3xl">
            {formatINR(summary.totalCosts)}
          </p>
          <p className="mt-1 text-[11px] text-espresso-muted">
            COGS {formatINR(summary.cogs)} · Exp {formatINR(summary.fixedExpenses)}
          </p>
        </div>

        <div className="rounded-2xl border border-espresso/12 bg-ivory-pure p-4 shadow-sm">
          <div className="flex items-center justify-between text-zari-deep">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Order &amp; Conv</span>
            <Percent className="h-4 w-4" />
          </div>
          <p className="price-num mt-2 text-2xl font-extrabold text-espresso sm:text-3xl">
            {formatINR(summary.aov)}
          </p>
          <p className="mt-1 text-[11px] text-espresso-muted">
            Conversion: {summary.conversionPct}% ({uniqueVisitors} visitors)
          </p>
        </div>
      </div>

      {/* Cost Breakdown Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {[
          { label: 'Saree COGS', val: summary.cogs },
          { label: 'Courier Paid', val: summary.courierPaid },
          { label: 'Packing', val: summary.packing },
          { label: 'Gateway Fee', val: summary.gatewayFee },
          { label: 'Fixed Expenses', val: summary.fixedExpenses },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-espresso/10 bg-ivory-pure px-3.5 py-2.5"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-espresso-muted">
              {c.label}
            </p>
            <p className="price-num text-sm font-extrabold text-espresso">{formatINR(c.val)}</p>
          </div>
        ))}
      </div>

      {/* Monthly Sales & Net P&L Chart + Table */}
      <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-espresso">
            <BarChart2 className="h-4 w-4 text-emerald-silk" />
            Monthly Sales &amp; Profit / Loss
          </h3>
          <div className="flex items-center gap-3 text-[11px] font-bold text-espresso-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-zari" />
              Revenue
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-silk" />
              Profit
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
              Loss
            </span>
          </div>
        </div>

        {monthlyRows.length === 0 ? (
          <p className="mt-4 text-xs text-espresso-muted">
            Once orders or monthly expenses are recorded, your month-by-month Revenue &amp; P&amp;L
            chart will appear here.
          </p>
        ) : (
          <>
            <div className="mt-5 flex h-44 items-end gap-4 overflow-x-auto pb-2">
              {monthlyRows
                .slice()
                .reverse()
                .map((r) => {
                  const revH = Math.max(4, Math.round((r.revenue / maxMonthlyVal) * 100))
                  const netH = Math.max(4, Math.round((Math.abs(r.net) / maxMonthlyVal) * 100))
                  return (
                    <div key={r.month} className="flex min-w-[4.5rem] flex-1 flex-col items-center">
                      <div className="flex h-32 w-full items-end justify-center gap-1.5">
                        <div
                          title={`Revenue: ${formatINR(r.revenue)}`}
                          className="w-5 rounded-t-md bg-zari transition-all"
                          style={{ height: `${r.revenue > 0 ? revH : 2}%` }}
                        />
                        <div
                          title={`${r.net >= 0 ? 'Profit' : 'Loss'}: ${formatINR(Math.abs(r.net))}`}
                          className={`w-5 rounded-t-md transition-all ${
                            r.net >= 0 ? 'bg-emerald-silk' : 'bg-red-500'
                          }`}
                          style={{ height: `${r.net !== 0 ? netH : 2}%` }}
                        />
                      </div>
                      <span className="mt-2 whitespace-nowrap text-[10px] font-bold text-espresso-soft">
                        {formatMonthLabel(r.month)}
                      </span>
                    </div>
                  )
                })}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-espresso/10 text-[10px] font-bold uppercase tracking-wider text-espresso-muted">
                    <th className="py-2 pr-3">Month</th>
                    <th className="py-2 pr-3">Orders</th>
                    <th className="py-2 pr-3">Sarees</th>
                    <th className="py-2 pr-3">Revenue</th>
                    <th className="py-2 pr-3">COGS</th>
                    <th className="py-2 pr-3">Ship &amp; Fees</th>
                    <th className="py-2 pr-3">Expenses</th>
                    <th className="py-2 pr-3 text-right">Net P&amp;L</th>
                    <th className="py-2 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso/8 price-num">
                  {monthlyRows.map((r) => (
                    <tr key={r.month}>
                      <td className="py-2.5 pr-3 font-sans font-bold text-espresso">
                        {formatMonthLabel(r.month)}
                      </td>
                      <td className="py-2.5 pr-3">{r.orders}</td>
                      <td className="py-2.5 pr-3">{r.units}</td>
                      <td className="py-2.5 pr-3 font-semibold">{formatINR(r.revenue)}</td>
                      <td className="py-2.5 pr-3 text-espresso-muted">{formatINR(r.cogs)}</td>
                      <td className="py-2.5 pr-3 text-espresso-muted">
                        {formatINR(r.variableFees)}
                      </td>
                      <td className="py-2.5 pr-3 text-espresso-muted">
                        {formatINR(r.fixedExpenses)}
                      </td>
                      <td
                        className={`py-2.5 pr-3 text-right font-extrabold ${
                          r.net >= 0 ? 'text-emerald-silk' : 'text-red-700'
                        }`}
                      >
                        {r.net < 0 ? '− ' : ''}
                        {formatINR(Math.abs(r.net))}
                      </td>
                      <td className="py-2.5 text-right font-semibold">{r.margin}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Category P&L + Order Status Pipeline + Top Sarees */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-espresso">
            <ShoppingBag className="h-4 w-4 text-emerald-silk" />
            Performance by Collection
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-espresso/10 text-[10px] font-bold uppercase tracking-wider text-espresso-muted">
                  <th className="py-2 pr-2">Collection</th>
                  <th className="py-2 pr-2">Sold</th>
                  <th className="py-2 pr-2">Sales</th>
                  <th className="py-2 text-right">Gross Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/8 price-num">
                {categoryStats.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-2 font-sans font-bold text-espresso">{c.name}</td>
                    <td className="py-2.5 pr-2">{c.units}</td>
                    <td className="py-2.5 pr-2 font-semibold">{formatINR(c.revenue)}</td>
                    <td
                      className={`py-2.5 text-right font-bold ${
                        c.profit >= 0 ? 'text-emerald-silk' : 'text-red-700'
                      }`}
                    >
                      {formatINR(c.profit)} {c.revenue > 0 ? `(${c.margin}%)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
            <h3 className="font-display text-xl font-bold text-espresso">Order Status Pipeline</h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {statusPipeline.map((s) => (
                <div
                  key={s.status}
                  className="rounded-2xl border border-espresso/10 bg-ivory p-3 text-center"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-espresso-muted">
                    {s.status}
                  </p>
                  <p className="price-num mt-1 text-2xl font-extrabold text-espresso">{s.count}</p>
                  <p className="price-num text-[11px] font-semibold text-emerald-silk">
                    {formatINR(s.value)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
            <h3 className="font-display text-xl font-bold text-espresso">Top Selling Sarees</h3>
            {topSarees.length === 0 ? (
              <p className="mt-2 text-xs text-espresso-muted">
                Best-selling shades will appear once orders are placed.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {topSarees.map((s) => (
                  <div
                    key={s.code || s.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate font-semibold text-espresso">
                      <span className="mr-1.5 rounded bg-espresso px-1.5 py-0.5 text-[10px] font-bold text-ivory-pure">
                        {s.code}
                      </span>
                      {s.name}
                    </span>
                    <span className="price-num shrink-0 font-bold text-emerald-silk">
                      {s.units} sold · {formatINR(s.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Fixed Expenses Manager */}
      <div className="rounded-3xl border border-espresso/10 bg-ivory-pure p-5 shadow-sm">
        <h3 className="font-display text-xl font-bold text-espresso">
          Monthly Expenses Tracker (Ads, Rent, Domain, Misc)
        </h3>
        <form onSubmit={handleAddExpense} className="mt-3 grid gap-2.5 sm:grid-cols-5">
          <input
            type="month"
            value={expForm.month}
            onChange={(e) => setExpForm({ ...expForm, month: e.target.value })}
            className="rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
          />
          <select
            value={expForm.category}
            onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
            className="rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-silk"
          >
            <option>Google Ads</option>
            <option>Instagram / Ads</option>
            <option>Domain / Hosting</option>
            <option>Packaging Bulk</option>
            <option>Staff / Helper</option>
            <option>Returns / Loss</option>
            <option>Other</option>
          </select>
          <input
            type="text"
            value={expForm.title}
            onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
            placeholder="Note (optional, e.g. ₹500 ad deposit)"
            className="rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs outline-none focus:border-emerald-silk"
          />
          <input
            type="number"
            min={1}
            value={expForm.amount}
            onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
            placeholder="Amount ₹"
            className="price-num rounded-xl border border-espresso/15 bg-ivory px-3 py-2 text-xs font-bold outline-none focus:border-emerald-silk"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-silk px-4 py-2 text-xs font-bold text-ivory-pure hover:bg-emerald-deep"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </form>
        {expError && (
          <p className="mt-2 text-xs font-semibold text-red-700">{expError}</p>
        )}

        {config.expenses.length > 0 && (
          <div className="mt-4 divide-y divide-espresso/8">
            {config.expenses.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-espresso">{exp.title}</span>
                  <span className="ml-2 text-espresso-muted">
                    {exp.category} · {formatMonthLabel(exp.month)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="price-num font-bold text-red-700">− {formatINR(exp.amount)}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    aria-label="Delete expense"
                    className="text-espresso-muted hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
