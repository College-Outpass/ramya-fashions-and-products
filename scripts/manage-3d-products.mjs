import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { execSync } from 'node:child_process'

const ROOT = process.cwd()
const META_PATH = path.join(ROOT, 'src', 'data', 'products3d.json')
const PRODUCTS_DIR = path.join(ROOT, 'public', '3D Products')

function readMeta() {
  try {
    return JSON.parse(fs.readFileSync(META_PATH, 'utf8'))
  } catch {
    return {}
  }
}

function getFolders() {
  if (!fs.existsSync(PRODUCTS_DIR)) return []
  return fs
    .readdirSync(PRODUCTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
}

async function askWithDefault(rl, label, currentValue) {
  const shown = currentValue !== undefined && currentValue !== '' ? currentValue : 'not set'
  const answer = (await rl.question(`  ${label} [${shown}]: `)).trim()
  return answer === '' ? currentValue : answer
}

async function editProduct(rl, meta, folderName) {
  const current = meta[folderName] || {
    name: folderName,
    mrp: 0,
    offerPrice: 0,
    stock: 10,
    material: 'Premium 3D Filament',
    dimensions: { height: '', width: '', depth: '', weight: '' },
  }
  if (!current.dimensions) {
    current.dimensions = { height: '', width: '', depth: '', weight: '' }
  }

  console.log('\n------------------------------------------------------------')
  console.log(` Editing: ${current.name || folderName} (${folderName})`)
  console.log(' Press ENTER on any line to keep the current value.')
  console.log('------------------------------------------------------------')

  const mrpRaw = await askWithDefault(rl, 'MRP Price (Rs)', String(current.mrp ?? ''))
  const offerRaw = await askWithDefault(rl, 'Offer / Selling Price (Rs)', String(current.offerPrice ?? ''))
  const stockRaw = await askWithDefault(rl, 'Stock Quantity', String(current.stock ?? 10))
  const material = await askWithDefault(rl, 'Material / Finish', current.material || '')

  console.log('\n  --- Dimensions & Measurements (e.g. 8.5 cm, 6 cm, 120 g) ---')
  const height = await askWithDefault(rl, 'Height', current.dimensions.height || '')
  const width = await askWithDefault(rl, 'Width', current.dimensions.width || '')
  const depth = await askWithDefault(rl, 'Depth / Diameter', current.dimensions.depth || '')
  const weight = await askWithDefault(rl, 'Weight', current.dimensions.weight || '')

  const mrpNum = Number(mrpRaw)
  const offerNum = Number(offerRaw)
  const stockNum = Number(stockRaw)

  current.mrp = Number.isFinite(mrpNum) && mrpNum >= 0 ? mrpNum : current.mrp
  current.offerPrice = Number.isFinite(offerNum) && offerNum >= 0 ? offerNum : current.offerPrice
  current.stock = Number.isFinite(stockNum) && stockNum >= 0 ? Math.floor(stockNum) : current.stock
  current.material = material
  current.dimensions = { height, width, depth, weight }

  meta[folderName] = current
  console.log(
    `\n  Saved: ${current.name} -> Offer Rs.${current.offerPrice} (MRP Rs.${current.mrp}) | Stock: ${current.stock} | ${height} x ${width} x ${depth}, ${weight}`
  )
}

async function main() {
  const rl = readline.createInterface({ input, output })
  try {
    console.log('\n============================================================')
    console.log('  RAMYA FASHIONS & PRODUCTS — 3D PRODUCTS MANAGER (.BAT)')
    console.log('  (Sarees use standard uniform dimensions — no update needed)')
    console.log('============================================================\n')

    const folders = getFolders()
    const meta = readMeta()

    if (folders.length === 0) {
      console.log('No folders found in public\\3D Products')
      return
    }

    folders.forEach((folder, i) => {
      const m = meta[folder] || {}
      const d = m.dimensions || {}
      console.log(
        `  [${i + 1}] ${m.name || folder}\n      Price: Rs.${m.offerPrice ?? '-'} (MRP Rs.${m.mrp ?? '-'}) | Stock: ${m.stock ?? '-'} | H: ${d.height || '-'}, W: ${d.width || '-'}, D: ${d.depth || '-'}, Wt: ${d.weight || '-'}`
      )
    })
    console.log(`  [A] Update ALL ${folders.length} 3D products`)
    console.log('  [Q] Quit without saving\n')

    const choice = (await rl.question('Choose product number (or A for all, Q to quit): ')).trim().toUpperCase()
    if (choice === 'Q' || choice === '') {
      console.log('\nExited without changes.')
      return
    }

    if (choice === 'A') {
      for (const f of folders) {
        await editProduct(rl, meta, f)
      }
    } else {
      const idx = Number(choice) - 1
      if (!Number.isInteger(idx) || idx < 0 || idx >= folders.length) {
        console.log('\nInvalid choice. Please run again.')
        return
      }
      await editProduct(rl, meta, folders[idx])
    }

    fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2) + '\n', 'utf8')
    console.log('\nUpdated src\\data\\products3d.json — syncing website data...')
    execSync('node scripts/sync-3d-products.mjs', { stdio: 'inherit', cwd: ROOT })
    console.log('\nDone! Restart or refresh your website (or run push-to-live.bat to publish).\n')
  } finally {
    rl.close()
  }
}

main().catch((err) => {
  console.error('Error:', err)
  process.exit(1)
})
