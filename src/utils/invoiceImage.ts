import { formatCurrency, type SaleRecord } from './storage'

export function buildInvoiceFileName(sale: Pick<SaleRecord, 'id' | 'customerName'>, ext: 'pdf' | 'png') {
  const safeCustomer = (sale.customerName || 'Customer')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  const safeId = (sale.id || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '-')
  return `${safeCustomer || 'Customer'}-${safeId}.${ext}`
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export async function downloadSaleInvoicePng(sale: SaleRecord) {
  const width = 1080
  const pad = 64
  const rowHeight = 58
  const products = sale.products.length > 0 ? sale.products : []

  const effectiveTransport =
    (sale.transportCost || 0) > 0
      ? Number(sale.transportCost)
      : Math.max(0, Number((sale.grandTotal - (sale.subtotal - sale.discount)).toFixed(2)))
  const hasDiscount = sale.discount > 0
  const hasTransport = effectiveTransport > 0
  const extraRows = (hasDiscount ? 1 : 0) + (hasTransport ? 1 : 0)

  const tableHeight = 54 + Math.max(1, products.length) * rowHeight
  const totalsHeight = 190 + extraRows * 38
  const height = Math.max(1080, 470 + tableHeight + totalsHeight + 130)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Unable to create invoice image canvas.')

  const ink = '#1b2b29'
  const teal = '#125349'
  const muted = '#677471'
  const pale = '#f0f7f4'
  const line = '#d7e4df'
  const money = (amount: number) => `INR ${formatCurrency(amount).replace(/^₹/, '')}`

  // White background + top accent bar
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = teal
  ctx.fillRect(0, 0, width, 14)

  // Brand logo + Header
  const logo = await loadImage('/brand-mark.png')
  if (logo) {
    ctx.drawImage(logo, pad, 56, 76, 76)
  }

  ctx.strokeStyle = line
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(pad + 96, 62)
  ctx.lineTo(pad + 96, 128)
  ctx.stroke()

  ctx.fillStyle = ink
  ctx.font = 'bold 34px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('SAI GAYATRI INDUSTRIES', pad + 118, 92)
  ctx.fillStyle = muted
  ctx.font = '600 18px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('SALES INVOICE', pad + 118, 120)

  ctx.textAlign = 'right'
  ctx.fillStyle = teal
  ctx.font = 'bold 46px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('INVOICE', width - pad, 86)
  ctx.fillStyle = ink
  ctx.font = 'bold 21px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(sale.id, width - pad, 114)
  ctx.fillStyle = muted
  ctx.font = '500 19px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`Invoice date  ${sale.saleDate || '—'}`, width - pad, 142)
  ctx.textAlign = 'left'

  // Divider
  ctx.strokeStyle = line
  ctx.beginPath()
  ctx.moveTo(pad, 168)
  ctx.lineTo(width - pad, 168)
  ctx.stroke()

  // Bill To Card
  ctx.fillStyle = pale
  drawRoundedRect(ctx, pad, 192, width - pad * 2, 130, 14)
  ctx.fill()

  ctx.fillStyle = teal
  ctx.font = 'bold 17px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('BILL TO', pad + 26, 226)
  ctx.fillStyle = ink
  ctx.font = 'bold 28px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(sale.customerName || 'Customer', pad + 26, 264)
  ctx.fillStyle = muted
  ctx.font = '500 20px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`Mobile: ${sale.mobile || '—'}`, pad + 26, 298)

  ctx.fillStyle = teal
  ctx.font = 'bold 17px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('PAYMENT STATUS', width - pad - 240, 226)
  ctx.fillStyle = sale.paymentStatus === 'Paid' ? '#047857' : sale.paymentStatus === 'Partial' ? '#b45309' : '#be123c'
  ctx.font = 'bold 26px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(sale.paymentStatus.toUpperCase(), width - pad - 240, 264)

  // Table Header
  let y = 352
  const tableW = width - pad * 2
  ctx.fillStyle = teal
  drawRoundedRect(ctx, pad, y, tableW, 54, 10)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 18px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('#', pad + 20, y + 34)
  ctx.fillText('PRODUCT DESCRIPTION', pad + 72, y + 34)
  ctx.textAlign = 'right'
  ctx.fillText('QTY', pad + 610, y + 34)
  ctx.fillText('UNIT PRICE', pad + 775, y + 34)
  ctx.fillText('AMOUNT', width - pad - 20, y + 34)
  ctx.textAlign = 'left'

  y += 54
  products.forEach((product, idx) => {
    if (idx % 2 === 1) {
      ctx.fillStyle = '#fafcfb'
      ctx.fillRect(pad, y, tableW, rowHeight)
    }
    ctx.strokeStyle = '#e8efec'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(pad, y + rowHeight)
    ctx.lineTo(width - pad, y + rowHeight)
    ctx.stroke()

    ctx.fillStyle = ink
    ctx.font = '500 20px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(String(idx + 1), pad + 20, y + 37)
    ctx.fillText((product.name || 'Product').slice(0, 34), pad + 72, y + 37)

    ctx.textAlign = 'right'
    ctx.fillText(Number(product.quantity || 0).toLocaleString('en-IN'), pad + 610, y + 37)
    ctx.fillText(money(product.selling || 0), pad + 775, y + 37)
    ctx.font = 'bold 20px system-ui, -apple-system, Segoe UI, sans-serif'
    ctx.fillText(money(Number(product.quantity || 0) * Number(product.selling || 0)), width - pad - 20, y + 37)
    ctx.textAlign = 'left'
    y += rowHeight
  })

  // Totals Card
  y += 32
  const boxW = 420
  const boxX = width - pad - boxW
  ctx.fillStyle = pale
  drawRoundedRect(ctx, boxX, y, boxW, totalsHeight, 14)
  ctx.fill()

  let ty = y + 42
  ctx.fillStyle = muted
  ctx.font = '500 21px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('Subtotal', boxX + 26, ty)
  ctx.textAlign = 'right'
  ctx.fillText(money(sale.subtotal), width - pad - 26, ty)
  ctx.textAlign = 'left'

  if (hasDiscount) {
    ty += 38
    ctx.fillText('Discount', boxX + 26, ty)
    ctx.textAlign = 'right'
    ctx.fillText(`- ${money(sale.discount)}`, width - pad - 26, ty)
    ctx.textAlign = 'left'
  }
  if (hasTransport) {
    ty += 38
    ctx.fillText('Transport Cost', boxX + 26, ty)
    ctx.textAlign = 'right'
    ctx.fillText(`+ ${money(effectiveTransport)}`, width - pad - 26, ty)
    ctx.textAlign = 'left'
  }

  ty += 24
  ctx.strokeStyle = '#cddcd6'
  ctx.beginPath()
  ctx.moveTo(boxX + 26, ty)
  ctx.lineTo(width - pad - 26, ty)
  ctx.stroke()

  ty += 38
  ctx.fillStyle = teal
  ctx.font = 'bold 25px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('GRAND TOTAL', boxX + 26, ty)
  ctx.textAlign = 'right'
  ctx.fillText(money(sale.grandTotal), width - pad - 26, ty)
  ctx.textAlign = 'left'

  ty += 40
  ctx.fillStyle = muted
  ctx.font = '500 19px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`Amount paid: ${money(sale.amountPaid || 0)}`, boxX + 26, ty)
  ty += 32
  ctx.fillStyle = ink
  ctx.font = 'bold 20px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText(`Balance due: ${money(sale.remaining || 0)}`, boxX + 26, ty)

  // Footer
  const fy = height - 64
  ctx.strokeStyle = line
  ctx.beginPath()
  ctx.moveTo(pad, fy - 24)
  ctx.lineTo(width - pad, fy - 24)
  ctx.stroke()
  ctx.fillStyle = muted
  ctx.font = '500 18px system-ui, -apple-system, Segoe UI, sans-serif'
  ctx.fillText('Thank you for your business.', pad, fy + 6)
  ctx.textAlign = 'right'
  ctx.fillText('SAI GAYATRI INDUSTRIES · Computer-generated invoice', width - pad, fy + 6)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Failed to generate PNG invoice.')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = buildInvoiceFileName(sale, 'png')
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
