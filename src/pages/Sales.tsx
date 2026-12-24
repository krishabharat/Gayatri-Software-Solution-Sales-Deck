import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import EmptyState from '../components/EmptyState/EmptyState'
import OrderQueries from './OrderQueries'
import { formatCurrency, type SaleRecord } from '../utils/storage'
import {
  deleteCloudSale,
  describeCloudError,
  getCloudSalesRecords,
  markCloudSalePaid,
  markCloudSaleUnpaid,
  migrateLegacySaleIds
} from '../utils/cloudStorage'
import { buildInvoiceFileName, downloadSaleInvoicePng } from '../utils/invoiceImage'

const filters = ['Search', 'Date', 'Payment']

export default function Sales() {
  const navigate = useNavigate()
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isMigratingIds, setIsMigratingIds] = useState(false)
  const [downloadingSaleId, setDownloadingSaleId] = useState('')
  const [downloadingImageId, setDownloadingImageId] = useState('')
  const [togglingPaymentId, setTogglingPaymentId] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'queries' ? 'queries' : 'sales'
  const search = (searchParams.get('search') || '').trim().toLowerCase()

  const setActiveTab = (tab: 'sales' | 'queries') => {
    const next = new URLSearchParams(searchParams)
    if (tab === 'queries') next.set('tab', 'queries')
    else next.delete('tab')
    setSearchParams(next, { replace: true })
  }

  useEffect(() => {
    getCloudSalesRecords()
      .then(setSales)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load sales.'))
      .finally(() => setIsLoading(false))
  }, [])

  const handleDelete = async (saleId: string) => {
    try {
      setError('')
      await deleteCloudSale(saleId)
      setSales((currentSales) => currentSales.filter((sale) => sale.id !== saleId))
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete sale.')
    }
  }

  const handleTogglePayment = async (sale: SaleRecord) => {
    if (togglingPaymentId) return
    setTogglingPaymentId(sale.id)
    setError('')
    const willMarkPaid = sale.paymentStatus !== 'Paid'
    try {
      if (willMarkPaid) {
        await markCloudSalePaid(sale)
      } else {
        await markCloudSaleUnpaid(sale)
      }
      const nextStatus: SaleRecord['paymentStatus'] = willMarkPaid ? 'Paid' : 'Unpaid'
      const nextPaid = willMarkPaid ? sale.grandTotal : 0
      const nextRemaining = willMarkPaid ? 0 : sale.grandTotal
      setSales((currentSales) =>
        currentSales.map((item) =>
          item.id === sale.id
            ? { ...item, paymentStatus: nextStatus, amountPaid: nextPaid, remaining: nextRemaining }
            : item
        )
      )
      setSelectedSale((current) =>
        current && current.id === sale.id
          ? { ...current, paymentStatus: nextStatus, amountPaid: nextPaid, remaining: nextRemaining }
          : current
      )
    } catch (payError) {
      setError(describeCloudError(payError, 'Unable to update payment status.'))
    } finally {
      setTogglingPaymentId('')
    }
  }

  const downloadInvoiceImage = async (sale: SaleRecord) => {
    if (downloadingImageId) return
    setDownloadingImageId(sale.id)
    setError('')
    try {
      await downloadSaleInvoicePng(sale)
    } catch (imgError) {
      setError(imgError instanceof Error ? imgError.message : 'Unable to create invoice image.')
    } finally {
      setDownloadingImageId('')
    }
  }

  const openInvoice = (sale: SaleRecord) => setSelectedSale(sale)

  const closeInvoice = () => setSelectedSale(null)

  const downloadInvoice = async (sale: SaleRecord) => {
    if (downloadingSaleId) return
    setDownloadingSaleId(sale.id)
    setError('')
    try {
      const logoResponse = await fetch('/brand-mark.png')
      if (!logoResponse.ok) throw new Error('Unable to load the company logo for the invoice.')
      const logoBytes = new Uint8Array(await logoResponse.arrayBuffer())
      const logoData = btoa(Array.from(logoBytes, (byte) => String.fromCharCode(byte)).join(''))
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      const left = 15
      const right = pageWidth - 15
      const ink: [number, number, number] = [27, 43, 41]
      const teal: [number, number, number] = [18, 83, 73]
      const muted: [number, number, number] = [103, 116, 113]
      const pale: [number, number, number] = [240, 247, 244]
      const money = (amount: number) => `INR ${formatCurrency(amount).replace(/^₹/, '')}`

      doc.setFillColor(...teal)
      doc.rect(0, 0, pageWidth, 3, 'F')
      doc.addImage(`data:image/png;base64,${logoData}`, 'PNG', left, 12, 19, 19, undefined, 'FAST')
      doc.setDrawColor(215, 228, 223)
      doc.setLineWidth(0.45)
      doc.line(left + 24, 13, left + 24, 30)
      doc.setTextColor(...ink)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(15.5)
      doc.text('SAI GAYATRI INDUSTRIES', left + 30, 20)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...muted)
      doc.text('SALES INVOICE', left + 30, 26)

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(21)
      doc.setTextColor(...teal)
      doc.text('INVOICE', right, 17, { align: 'right' })
      doc.setFontSize(9)
      doc.setTextColor(...ink)
      doc.text(sale.id, right, 23, { align: 'right' })
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...muted)
      doc.text(`Invoice date  ${sale.saleDate || '—'}`, right, 29, { align: 'right' })

      doc.setDrawColor(215, 228, 223)
      doc.setLineWidth(0.45)
      doc.line(left, 36, right, 36)
      doc.setFillColor(...pale)
      doc.roundedRect(left, 42, right - left, 29, 3, 3, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...teal)
      doc.text('BILL TO', left + 5, 49)
      doc.setTextColor(...ink)
      doc.setFontSize(12)
      doc.text(sale.customerName || 'Customer', left + 5, 56)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...muted)
      doc.text(`Mobile: ${sale.mobile || '—'}`, left + 5, 63)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...teal)
      doc.text('PAYMENT STATUS', right - 52, 49)
      doc.setFontSize(10)
      doc.setTextColor(...ink)
      doc.text(sale.paymentStatus.toUpperCase(), right - 52, 56)

      let tableEndY = 76
      autoTable(doc, {
        startY: 77,
        margin: { left, right: 15, top: 19, bottom: 20 },
        head: [['#', 'PRODUCT DESCRIPTION', 'QTY', 'UNIT PRICE', 'AMOUNT']],
        body: sale.products.map((product, index) => [
          String(index + 1),
          product.name || 'Product',
          Number(product.quantity).toLocaleString('en-IN'),
          money(product.selling),
          money(product.quantity * product.selling)
        ]),
        theme: 'grid',
        pageBreak: 'auto',
        rowPageBreak: 'avoid',
        showHead: 'everyPage',
        styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 3, textColor: ink, lineColor: [225, 234, 230], lineWidth: 0.2, valign: 'middle' },
        headStyles: { fillColor: teal, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5, cellPadding: 3.2 },
        alternateRowStyles: { fillColor: [248, 251, 249] },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { cellWidth: 'auto' },
          2: { cellWidth: 20, halign: 'right' },
          3: { cellWidth: 34, halign: 'right' },
          4: { cellWidth: 37, halign: 'right', fontStyle: 'bold' }
        },
        didDrawPage: (data) => {
          tableEndY = data.cursor?.y || tableEndY
          if (data.pageNumber > 1) {
            doc.setFont('helvetica', 'bold')
            doc.setFontSize(8)
            doc.setTextColor(...muted)
            doc.text(`SAI GAYATRI INDUSTRIES  ·  INVOICE ${sale.id}`, left, 12)
          }
        }
      })

      const effectiveTransport =
        (sale.transportCost || 0) > 0
          ? Number(sale.transportCost)
          : Math.max(0, Number((sale.grandTotal - (sale.subtotal - sale.discount)).toFixed(2)))
      const hasDiscount = sale.discount > 0
      const hasTransport = effectiveTransport > 0
      const extraLines = (hasDiscount ? 1 : 0) + (hasTransport ? 1 : 0)
      const totalsHeight = 49 + extraLines * 7
      let totalsY = Math.max(tableEndY + 8, 88)
      if (totalsY + totalsHeight > pageHeight - 26) {
        doc.addPage()
        totalsY = 25
      }
      const boxX = right - 76
      doc.setFillColor(...pale)
      doc.roundedRect(boxX, totalsY, 76, totalsHeight, 3, 3, 'F')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...muted)
      doc.text('Subtotal', boxX + 5, totalsY + 10)
      doc.text(money(sale.subtotal), right - 5, totalsY + 10, { align: 'right' })
      let nextY = totalsY + 18
      if (hasDiscount) {
        doc.text('Discount', boxX + 5, nextY)
        doc.text(`- ${money(sale.discount)}`, right - 5, nextY, { align: 'right' })
        nextY += 7
      }
      if (hasTransport) {
        doc.text('Transport Cost', boxX + 5, nextY)
        doc.text(`+ ${money(effectiveTransport)}`, right - 5, nextY, { align: 'right' })
        nextY += 7
      }
      const totalLineY = nextY + 3
      doc.setDrawColor(205, 220, 214)
      doc.line(boxX + 5, totalLineY - 4, right - 5, totalLineY - 4)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(...teal)
      doc.text('GRAND TOTAL', boxX + 5, totalLineY + 2)
      doc.text(money(sale.grandTotal), right - 5, totalLineY + 2, { align: 'right' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(...muted)
      doc.text(`Amount paid  ${money(sale.amountPaid || 0)}`, boxX + 5, totalLineY + 14)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...ink)
      doc.text(`Balance due  ${money(sale.remaining || 0)}`, boxX + 5, totalLineY + 22)

      const thankYouY = totalsY + totalsHeight + 12
      if (thankYouY + 12 > pageHeight - 22) doc.addPage()
      const footerY = doc.internal.pageSize.getHeight() - 14
      doc.setDrawColor(215, 228, 223)
      doc.line(left, footerY - 5, right, footerY - 5)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...muted)
      doc.text('Thank you for your business.', left, footerY)
      doc.text('Computer-generated invoice', right, footerY, { align: 'right' })

      const pageCount = doc.getNumberOfPages()
      for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page)
        const pageFooterY = doc.internal.pageSize.getHeight() - 6
        doc.setFontSize(7)
        doc.setTextColor(...muted)
        doc.text(`Page ${page} of ${pageCount}`, right, pageFooterY, { align: 'right' })
      }
      doc.save(buildInvoiceFileName(sale, 'pdf'))
    } catch (downloadError) {
      setError(describeCloudError(downloadError, 'Unable to generate the invoice PDF. Please try again.'))
    } finally {
      setDownloadingSaleId('')
    }
  }

  const handleEdit = (saleId: string) => {
    navigate(`/sales/new?id=${saleId}`)
  }

  const handleMigrateIds = async () => {
    if (isMigratingIds) return
    setIsMigratingIds(true)
    setError('')
    try {
      const migratedCount = await migrateLegacySaleIds()
      const refreshedSales = await getCloudSalesRecords()
      setSales(refreshedSales)
      setError(migratedCount > 0 ? `Updated ${migratedCount} old sale ID${migratedCount === 1 ? '' : 's'} to the new format.` : 'All sale IDs already use the new format.')
    } catch (migrationError) {
      setError(describeCloudError(migrationError, 'Unable to update old sale IDs.'))
    } finally {
      setIsMigratingIds(false)
    }
  }

  const filteredSales = useMemo(() => {
    if (!search) return sales
    return sales.filter((sale) => [
      sale.id,
      sale.customerName,
      sale.mobile,
      ...sale.products.flatMap((product) => [product.id, product.name])
    ].some((value) => value.toLowerCase().includes(search)))
  }, [sales, search])

  const renderActionBoxes = (sale: SaleRecord, compact = false) => {
    const isPaid = sale.paymentStatus === 'Paid'
    const isToggling = togglingPaymentId === sale.id
    return (
      <div
        className={`rounded-xl border border-[#D5BFA6] bg-white p-1.5 shadow-xs ${
          compact ? 'w-[276px]' : 'mt-3 w-full'
        }`}
      >
        {/* Top Row: View · Edit · Delete (Option 3: Pure White + Colored Icons) */}
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => openInvoice(sale)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-sky-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-sky-600">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            <span>View</span>
          </button>
          <button
            type="button"
            onClick={() => handleEdit(sale.id)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-amber-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-amber-600">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => handleDelete(sale.id)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-rose-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-rose-600">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
            <span>Delete</span>
          </button>
        </div>

        {/* Bottom Row: INVOICE (PDF | Img) & PAYMENT (Paid | Unpaid) */}
        <div className="mt-1.5 grid grid-cols-[1fr_1.18fr] gap-1.5 border-t border-[#EFE3D2] pt-1.5">
          <div>
            <div className="mb-1 px-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#8C664A]">
              Invoice
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => void downloadInvoice(sale)}
                disabled={Boolean(downloadingSaleId)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#D5BFA6] bg-white px-1.5 py-1 text-[10.5px] font-bold text-[#2B1810] transition hover:bg-rose-50 disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3 w-3 text-rose-600">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6" />
                </svg>
                <span>{downloadingSaleId === sale.id ? '...' : 'PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => void downloadInvoiceImage(sale)}
                disabled={Boolean(downloadingImageId)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#D5BFA6] bg-white px-1.5 py-1 text-[10.5px] font-bold text-[#2B1810] transition hover:bg-indigo-50 disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3 w-3 text-indigo-600">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="m21 15-5-5L5 20" />
                </svg>
                <span>{downloadingImageId === sale.id ? '...' : 'Img'}</span>
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1 px-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#8C664A]">
              Payment
            </div>
            <div className="grid grid-cols-[0.88fr_1.12fr] gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!isPaid) void handleTogglePayment(sale)
                }}
                disabled={isToggling || isPaid}
                className={`whitespace-nowrap rounded-md px-1.5 py-1 text-center text-[10.5px] font-extrabold transition ${
                  isPaid
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'border border-[#D5BFA6] bg-white text-[#2B1810] hover:bg-emerald-50'
                }`}
              >
                {isToggling && !isPaid ? '...' : 'Paid'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPaid) void handleTogglePayment(sale)
                }}
                disabled={isToggling || !isPaid}
                className={`whitespace-nowrap rounded-md px-1.5 py-1 text-center text-[10.5px] font-extrabold transition ${
                  !isPaid
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'border border-[#D5BFA6] bg-white text-[#2B1810] hover:bg-rose-50'
                }`}
              >
                {isToggling && isPaid ? '...' : 'Unpaid'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7d8d89]">Sales &amp; Order Management</div>
          <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-800">
            {activeTab === 'queries' ? 'Customer Queries' : 'Sales & Invoices'}
          </h2>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-2xl border border-[#E6D7C3] bg-[#FAF5EE] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('sales')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'sales'
                  ? 'bg-gradient-to-r from-[#5C3317] to-[#8C4A1F] text-white shadow-2xs'
                  : 'text-[#5C3317] hover:bg-white/70'
              }`}
            >
              Sales ({sales.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('queries')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'queries'
                  ? 'bg-gradient-to-r from-[#5C3317] to-[#8C4A1F] text-white shadow-2xs'
                  : 'text-[#5C3317] hover:bg-white/70'
              }`}
            >
              Customer Queries
            </button>
          </div>
          {activeTab === 'sales' && (
            <button type="button" onClick={() => void handleMigrateIds()} disabled={isMigratingIds} className="secondary-btn w-full sm:w-auto">
              {isMigratingIds ? 'UPDATING IDS...' : 'UPDATE OLD IDS'}
            </button>
          )}
          <Link
            to={activeTab === 'queries' ? '/sales/new?mode=query' : '/sales/new'}
            className="primary-btn w-full sm:w-auto"
          >
            {activeTab === 'queries' ? '+ New Query' : '+ New Sale'}
          </Link>
        </div>
      </header>

      {activeTab === 'queries' ? (
        <OrderQueries embeddedMode="list-only" />
      ) : (
      <div className="app-surface p-4 sm:p-6">
        {error && <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#e8f1ee] bg-[#f7fffc] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button key={filter} className="filter-chip" type="button">{filter}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="muted-btn" type="button">Date filter</button>
            <button className="muted-btn" type="button">Payment filter</button>
          </div>
        </div>

        {isLoading ? (
          <div className="empty-panel" role="status" aria-live="polite">
            <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-[#dcefe9] border-t-[#0f6b63]" />
            <div className="text-base font-medium text-slate-700">Loading sales...</div>
            <div className="mt-1 text-sm text-slate-500">Getting the latest records from the cloud.</div>
          </div>
        ) : filteredSales.length === 0 ? (
          <EmptyState
            title={search ? 'No matching sales found' : 'No sales recorded yet'}
            description={search ? 'Try a customer name, mobile number, invoice ID, or product name.' : 'Create your first sale to start tracking your business performance.'}
            cta={<Link to="/sales/new" className="primary-btn">+ New Sale</Link>}
          />
        ) : (
          <>
            {/* Mobile Card Layout */}
            <div className="space-y-3 md:hidden">
              {filteredSales.map((sale) => {
                const makingCost = sale.products.reduce((sum, product) => sum + product.quantity * product.purchaseCost, 0)
                const profit = sale.grandTotal - makingCost
                const isPaid = sale.paymentStatus === 'Paid'
                const renderActionBoxes = (sale: SaleRecord, compact = false) => {
    const isPaid = sale.paymentStatus === 'Paid'
    const isToggling = togglingPaymentId === sale.id
    return (
      <div
        className={`rounded-xl border border-[#D5BFA6] bg-white p-1.5 shadow-xs ${
          compact ? 'w-[276px]' : 'mt-3 w-full'
        }`}
      >
        {/* Top Row: View · Edit · Delete (Option 3: Pure White + Colored Icons) */}
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => openInvoice(sale)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-sky-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-sky-600">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="2.5" />
            </svg>
            <span>View</span>
          </button>
          <button
            type="button"
            onClick={() => handleEdit(sale.id)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-amber-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-amber-600">
              <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => handleDelete(sale.id)}
            className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D5BFA6] bg-white px-2 py-1 text-[11px] font-bold text-[#2B1810] transition hover:bg-rose-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3.5 w-3.5 text-rose-600">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
            </svg>
            <span>Delete</span>
          </button>
        </div>

        {/* Bottom Row: INVOICE (PDF | Img) & PAYMENT (Paid | Unpaid) */}
        <div className="mt-1.5 grid grid-cols-[1fr_1.18fr] gap-1.5 border-t border-[#EFE3D2] pt-1.5">
          <div>
            <div className="mb-1 px-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#8C664A]">
              Invoice
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => void downloadInvoice(sale)}
                disabled={Boolean(downloadingSaleId)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#D5BFA6] bg-white px-1.5 py-1 text-[10.5px] font-bold text-[#2B1810] transition hover:bg-rose-50 disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3 w-3 text-rose-600">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                  <path d="M14 2v6h6" />
                </svg>
                <span>{downloadingSaleId === sale.id ? '...' : 'PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => void downloadInvoiceImage(sale)}
                disabled={Boolean(downloadingImageId)}
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#D5BFA6] bg-white px-1.5 py-1 text-[10.5px] font-bold text-[#2B1810] transition hover:bg-indigo-50 disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className="h-3 w-3 text-indigo-600">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="m21 15-5-5L5 20" />
                </svg>
                <span>{downloadingImageId === sale.id ? '...' : 'Img'}</span>
              </button>
            </div>
          </div>

          <div>
            <div className="mb-1 px-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#8C664A]">
              Payment
            </div>
            <div className="grid grid-cols-[0.88fr_1.12fr] gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!isPaid) void handleTogglePayment(sale)
                }}
                disabled={isToggling || isPaid}
                className={`whitespace-nowrap rounded-md px-1.5 py-1 text-center text-[10.5px] font-extrabold transition ${
                  isPaid
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'border border-[#D5BFA6] bg-white text-[#2B1810] hover:bg-emerald-50'
                }`}
              >
                {isToggling && !isPaid ? '...' : 'Paid'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPaid) void handleTogglePayment(sale)
                }}
                disabled={isToggling || !isPaid}
                className={`whitespace-nowrap rounded-md px-1.5 py-1 text-center text-[10.5px] font-extrabold transition ${
                  !isPaid
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'border border-[#D5BFA6] bg-white text-[#2B1810] hover:bg-rose-50'
                }`}
              >
                {isToggling && isPaid ? '...' : 'Unpaid'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
                  <div key={sale.id} className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9] p-4 shadow-2xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-extrabold text-[#2B1810]">{sale.customerName}</div>
                        <div className="mt-0.5 text-[11px] font-medium text-[#7A5C48]">
                          {sale.id} · {sale.saleDate}
                        </div>
                      </div>
                      <span
                        className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          isPaid
                            ? 'bg-emerald-100 text-emerald-800'
                            : sale.paymentStatus === 'Partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {sale.paymentStatus}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#FAF5EE] p-2.5 text-center">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#8C664A]">Plates</div>
                        <div className="text-xs font-extrabold text-[#2B1810]">{sale.totalPlates}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#8C664A]">Total</div>
                        <div className="text-xs font-extrabold text-[#2B1810]">{formatCurrency(sale.grandTotal)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#8C664A]">Profit</div>
                        <div className={`text-xs font-extrabold ${profit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {formatCurrency(profit)}
                        </div>
                      </div>
                    </div>

                    {renderActionBoxes(sale, false)}
                  </div>
                )
              })}
            </div>

            {/* Desktop Table Layout (compact columns to maximize Action box space) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#e6f0ee] text-xs text-slate-600">
                    <th className="py-3 pr-2.5">Sale ID</th>
                    <th className="py-3 pr-2.5">Date</th>
                    <th className="py-3 pr-2.5">Customer</th>
                    <th className="py-3 pr-2.5">Mobile</th>
                    <th className="py-3 pr-2">Items</th>
                    <th className="py-3 pr-2">Plates</th>
                    <th className="py-3 pr-2.5">Total</th>
                    <th className="py-3 pr-2">Cost/Pl</th>
                    <th className="py-3 pr-2">Sell/Pl</th>
                    <th className="py-3 pr-2.5">Profit</th>
                    <th className="py-3 pr-2.5">Status</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSales.map((sale) => (
                    <tr key={sale.id} className="border-b border-[#edf3f2] align-middle">
                      {(() => {
                        const makingCost = sale.products.reduce((sum, product) => sum + product.quantity * product.purchaseCost, 0)
                        const sellingTotal = sale.products.reduce((sum, product) => sum + product.quantity * product.selling, 0)
                        const costPerPlate = sale.totalPlates > 0 ? makingCost / sale.totalPlates : 0
                        const sellingPerPlate = sale.totalPlates > 0 ? sellingTotal / sale.totalPlates : 0
                        const isPaid = sale.paymentStatus === 'Paid'
                        return <>
                      <td className="whitespace-nowrap py-3 pr-2.5 text-xs font-semibold">{sale.id}</td>
                      <td className="whitespace-nowrap py-3 pr-2.5 text-xs">{sale.saleDate}</td>
                      <td className="max-w-[145px] py-3 pr-2.5 font-medium leading-snug">{sale.customerName}</td>
                      <td className="whitespace-nowrap py-3 pr-2.5 text-xs">{sale.mobile}</td>
                      <td className="py-3 pr-2 text-center">{sale.products.length}</td>
                      <td className="py-3 pr-2">{sale.totalPlates}</td>
                      <td className="whitespace-nowrap py-3 pr-2.5 font-semibold">{formatCurrency(sale.grandTotal)}</td>
                      <td className="whitespace-nowrap py-3 pr-2 text-xs">{formatCurrency(costPerPlate)}</td>
                      <td className="whitespace-nowrap py-3 pr-2 text-xs">{formatCurrency(sellingPerPlate)}</td>
                      <td className={`whitespace-nowrap py-3 pr-2.5 font-semibold ${sale.grandTotal - makingCost >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{formatCurrency(sale.grandTotal - makingCost)}</td>
                      <td className="py-3 pr-2.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-800'
                              : sale.paymentStatus === 'Partial'
                              ? 'border border-amber-300 bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {sale.paymentStatus}
                        </span>
                      </td>
                      <td className="py-2.5">
                        {renderActionBoxes(sale, true)}
                      </td>
                        </>
                      })()}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      )}

      {selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[26px] border border-[#dce8e3] bg-white p-5 shadow-[0_25px_60px_rgba(15,23,42,0.2)] sm:p-8">
            <div className="flex flex-col gap-5 border-b-2 border-[#dce8e3] pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <img src="/brand-mark.png" alt="" className="invoice-brand-mark object-contain" />
                  <div>
                    <div className="text-xl font-extrabold tracking-[-0.04em] text-[#123f3a] sm:text-2xl">SAI GAYATRI</div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">Industries</div>
                  </div>
                </div>
                <div className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Tax Invoice / Sales Invoice</div>
              </div>
              <div className="rounded-2xl border border-[#dce8e3] bg-[#f5faf7] p-4 text-sm sm:min-w-56 sm:text-right">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#668078]">Invoice Number</div>
                <div className="mt-1 break-all text-base font-bold text-[#123f3a]">{selectedSale.id}</div>
                <div className="mt-3 flex justify-between gap-6 sm:justify-end"><span className="text-slate-500">Date</span><span className="font-semibold">{selectedSale.saleDate}</span></div>
                <div className="mt-1 flex justify-between gap-6 sm:justify-end"><span className="text-slate-500">Status</span><span className="font-semibold">{selectedSale.paymentStatus}</span></div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-[1.3fr_0.7fr]">
              <div className="rounded-2xl border border-[#e4ece7] p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#668078]">Bill To</div>
                <div className="mt-3 text-lg font-bold text-slate-900">{selectedSale.customerName}</div>
                <div className="mt-1 text-sm text-slate-600">Mobile: {selectedSale.mobile}</div>
              </div>

              <div className="rounded-2xl border border-[#e4ece7] bg-[#f8fbf9] p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#668078]">Payment Summary</div>
                <div className="mt-3 space-y-2 text-sm text-slate-700">
                  <div className="flex items-center justify-between"><span>Amount Paid</span><span>{formatCurrency(selectedSale.amountPaid || 0)}</span></div>
                  <div className="flex items-center justify-between"><span>Remaining</span><span>{formatCurrency(selectedSale.remaining || 0)}</span></div>
                </div>
              </div>
            </div>

            {(() => {
              const makingCost = selectedSale.products.reduce((sum, product) => sum + product.quantity * product.purchaseCost, 0)
              const sellingTotal = selectedSale.products.reduce((sum, product) => sum + product.quantity * product.selling, 0)
              const costPerPlate = selectedSale.totalPlates > 0 ? makingCost / selectedSale.totalPlates : 0
              const sellingPerPlate = selectedSale.totalPlates > 0 ? sellingTotal / selectedSale.totalPlates : 0
              return (
                <div className="sales-internal-summary mt-5 rounded-2xl border border-[#f1dfb7] bg-[#fffaf0] p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a641d]">Internal costing · Not included in customer invoice</div>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div><div className="text-xs text-slate-500">Making / plate</div><div className="mt-1 font-semibold">{formatCurrency(costPerPlate)}</div></div>
                    <div><div className="text-xs text-slate-500">Selling / plate</div><div className="mt-1 font-semibold">{formatCurrency(sellingPerPlate)}</div></div>
                    <div><div className="text-xs text-slate-500">Total making cost</div><div className="mt-1 font-semibold">{formatCurrency(makingCost)}</div></div>
                    <div><div className="text-xs text-slate-500">Sale profit</div><div className={`mt-1 font-semibold ${selectedSale.grandTotal - makingCost >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{formatCurrency(selectedSale.grandTotal - makingCost)}</div></div>
                  </div>
                </div>
              )
            })()}

            <div className="mt-7 overflow-x-auto">
              <table className="invoice-table min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e5efee]">
                    <th className="py-3 pl-3 pr-4">Product Description</th>
                    <th className="py-3 pr-4">Quantity</th>
                    <th className="py-3 pr-4">Unit Price</th>
                    <th className="py-3 pl-2 pr-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.products.map((product) => (
                    <tr key={`${selectedSale.id}-${product.id}`} className="border-b border-[#edf3f2]">
                      <td className="py-3 pl-3 pr-4 font-medium text-slate-800">{product.name}</td>
                      <td className="py-3 pr-4 text-slate-700">{product.quantity}</td>
                      <td className="py-3 pr-4 text-slate-700">{formatCurrency(product.selling)}</td>
                      <td className="py-3 pl-2 pr-3 text-right font-semibold text-slate-800">{formatCurrency(product.quantity * product.selling)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 ml-auto w-full max-w-sm rounded-2xl bg-[#f5faf7] p-4 text-sm text-slate-700">
              <div className="flex items-center justify-between"><span>Subtotal</span><span>{formatCurrency(selectedSale.subtotal)}</span></div>
              {selectedSale.discount > 0 && <div className="mt-2 flex items-center justify-between"><span>Discount</span><span>- {formatCurrency(selectedSale.discount)}</span></div>}
              {(() => {
                const transport = (selectedSale.transportCost || 0) > 0
                  ? Number(selectedSale.transportCost)
                  : Math.max(0, Number((selectedSale.grandTotal - (selectedSale.subtotal - selectedSale.discount)).toFixed(2)))
                return transport > 0 ? (
                  <div className="mt-2 flex items-center justify-between"><span>Transport Cost</span><span>+ {formatCurrency(transport)}</span></div>
                ) : null
              })()}
              <div className="mt-3 flex items-center justify-between border-t border-[#dce8e3] pt-3 text-lg font-bold text-[#123f3a]"><span>Grand Total</span><span>{formatCurrency(selectedSale.grandTotal)}</span></div>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-[#dce8e3] pt-5 text-sm text-slate-600 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="font-semibold text-[#123f3a]">Thank you for your business.</div>
                <div className="mt-1 text-xs">This is a computer-generated invoice from SAI GAYATRI INDUSTRIES.</div>
              </div>
              <div className="mt-5 w-40 border-t border-slate-400 pt-2 text-center text-xs text-slate-500 sm:mt-0">Authorized Signature</div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap sm:justify-end">
              <button type="button" className="secondary-btn" onClick={closeInvoice}>Close</button>
              <button
                type="button"
                onClick={() => void handleTogglePayment(selectedSale)}
                disabled={togglingPaymentId === selectedSale.id}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  selectedSale.paymentStatus === 'Paid'
                    ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {togglingPaymentId === selectedSale.id
                  ? 'Saving...'
                  : selectedSale.paymentStatus === 'Paid'
                  ? 'Mark Unpaid'
                  : 'Mark Paid'}
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => void downloadInvoiceImage(selectedSale)}
                disabled={Boolean(downloadingImageId)}
              >
                {downloadingImageId === selectedSale.id ? 'Creating Image...' : 'Download Image (PNG)'}
              </button>
              <button type="button" className="primary-btn" onClick={() => void downloadInvoice(selectedSale)} disabled={Boolean(downloadingSaleId)}>
                {downloadingSaleId === selectedSale.id ? 'Creating PDF...' : 'Download PDF Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
