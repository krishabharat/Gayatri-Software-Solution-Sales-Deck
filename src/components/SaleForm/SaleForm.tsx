import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ProductRow from './ProductRow'
import { describeCloudError, getCloudCustomers, getCloudInventoryItems, getCloudProductMasterItems, getCloudSalesRecords, getNextInvoiceId, saveCloudCustomer, saveCloudSale } from '../../utils/cloudStorage'
import { isContactPickerSupported, pickPhoneContact } from '../../utils/contactPicker'
import { type Customer, type InventoryItem, type ProductMasterItem, type SaleRecord } from '../../utils/storage'

type Product = {
  id?: string
  name?: string
  quantity?: number
  purchaseCost?: number
  selling?: number
}

const paymentOptions = ['Paid', 'Unpaid', 'Partial'] as const

export default function SaleForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const editingId = searchParams.get('id')
  const isEditing = Boolean(editingId)
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [productMasters, setProductMasters] = useState<ProductMasterItem[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [customerName, setCustomerName] = useState('')
  const [mobile, setMobile] = useState('')
  const [saleDate, setSaleDate] = useState('')
  const [createdAt, setCreatedAt] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<(typeof paymentOptions)[number]>('Unpaid')
  const [amountPaid, setAmountPaid] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [transportCost, setTransportCost] = useState(0)
  const [products, setProducts] = useState<Product[]>([{}])
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    Promise.all([getCloudInventoryItems(), getCloudCustomers(), editingId ? getCloudSalesRecords() : Promise.resolve([] as SaleRecord[]), getCloudProductMasterItems()])
      .then(([inventory, loadedCustomers, sales, loadedProducts]) => {
        setInventoryItems(inventory)
        setCustomers(loadedCustomers)
        setProductMasters(loadedProducts)
        const sale = sales.find((record) => record.id === editingId)
        if (!sale) return
        setCustomerName(sale.customerName || '')
        setMobile(sale.mobile || '')
        setSaleDate(sale.saleDate || '')
        setCreatedAt(sale.createdAt)
        setPaymentStatus(sale.paymentStatus || 'Unpaid')
        setAmountPaid(Number(sale.amountPaid || 0))
        setDiscount(Number(sale.discount || 0))
        setTransportCost(Number(sale.transportCost || 0))
        setProducts(sale.products.map((product: SaleRecord['products'][number]) => ({ ...product })))
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load sales data.'))
      .finally(() => setIsLoading(false))
  }, [editingId])

  const maxProducts = 8

  const inventoryOptions = useMemo(() => {
    const unique = new Map<string, { id: string; name: string; unit: string; purchaseCost: number; selling: number }>()

    inventoryItems.forEach((item) => {
      const itemId = String(item.productId || '').trim()
      const itemName = String(item.productName || item.productId || '').trim()

      if (!itemId && !itemName) return

      const key = itemId || itemName
      if (!unique.has(key)) {
        unique.set(key, {
          id: itemId || itemName,
          name: itemName || itemId || 'Unnamed product',
          unit: productMasters.find((product) => product.productId.trim().toLocaleLowerCase() === key.toLocaleLowerCase())?.unit || 'Sheet',
          purchaseCost: Number(item.costPerSheet || 0),
          selling: Number(item.sellingCost || item.costPerSheet || 0)
        })
      }
    })

    return Array.from(unique.values())
  }, [inventoryItems, productMasters])

  const totals = useMemo(() => {
    const totalPlates = products.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
    const subtotal = products.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.selling) || 0), 0)
    const grandTotal = Math.max(0, subtotal - discount + transportCost)
    const safeAmountPaid = paymentStatus === 'Paid' ? grandTotal : paymentStatus === 'Partial' ? amountPaid : 0
    const remaining = Math.max(0, grandTotal - safeAmountPaid)

    return { totalPlates, subtotal, grandTotal, remaining, safeAmountPaid }
  }, [products, amountPaid, discount, transportCost, paymentStatus])

  const updateProduct = (index: number, changes: Partial<Product>) => {
    setProducts((prev) => prev.map((product, itemIndex) => (itemIndex === index ? { ...product, ...changes } : product)))
  }

  const addProduct = () => {
    if (products.length >= maxProducts) return
    setProducts((prev) => [...prev, {}])
  }

  const removeProduct = (index: number) => {
    setProducts((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev))
  }

  const handleSelectInventory = (index: number, option: { id: string; name: string; unit: string; purchaseCost: number; selling: number }) => {
    updateProduct(index, {
      id: option.id,
      name: option.name,
      purchaseCost: option.purchaseCost,
      selling: option.selling
    })
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!canSave || isSaving) return

    setError('')
    setIsSaving(true)

    try {
      const validProducts = products
        .filter((product) => Number(product.quantity) > 0)
        .map((product, index) => ({
          id: String(product.id || `product-${index + 1}`).trim(),
          name: String(product.name || `Product ${index + 1}`).trim(),
          quantity: Number(product.quantity) || 0,
          purchaseCost: Number(product.purchaseCost) || 0,
          selling: Number(product.selling) || 0
        }))

      const saleRecord: SaleRecord = {
        id: editingId || await getNextInvoiceId(saleDate),
        customerName,
        mobile,
        saleDate,
        paymentStatus,
        discount,
        transportCost,
        amountPaid: paymentStatus === 'Partial' ? amountPaid : totals.safeAmountPaid,
        products: validProducts,
        totalPlates: totals.totalPlates,
        subtotal: totals.subtotal,
        grandTotal: totals.grandTotal,
        remaining: totals.remaining,
        createdAt: createdAt || new Date().toISOString()
      }
      await saveCloudSale(saleRecord)

      // Auto-save new customer into Customers directory if not already saved
      const cleanName = customerName.trim()
      const cleanDigits = mobile.replace(/\D/g, '')
      const alreadySaved = customers.some(
        (c) =>
          c.name.trim().toLowerCase() === cleanName.toLowerCase() ||
          (cleanDigits.length >= 6 && c.mobile.replace(/\D/g, '') === cleanDigits)
      )
      if (!alreadySaved && cleanName && mobile.trim()) {
        try {
          await saveCloudCustomer({
            id: `customer-${Date.now()}`,
            name: cleanName,
            mobile: mobile.trim(),
            createdAt: new Date().toISOString()
          })
        } catch {
          // Non-blocking: sale itself is already saved
        }
      }

      navigate('/sales')
    } catch (saveError) {
      setError(describeCloudError(saveError, 'Unable to save sale.'))
    } finally {
      setIsSaving(false)
    }
  }

  const canSave =
    customerName.trim() !== '' &&
    mobile.trim() !== '' &&
    saleDate.trim() !== '' &&
    products.some((product) => Number(product.quantity) > 0)

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-32 sm:pb-0">
      {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
      {isLoading && <div className="rounded-2xl border border-[#d9eee8] bg-[#f3fbf8] px-4 py-3 text-sm font-semibold text-[#285d50]">Loading inventory from the cloud...</div>}
      {!isLoading && !error && inventoryOptions.length === 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          No inventory items are available yet. Add inventory first, then return here to select products.
        </div>
      )}
      <section className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="form-label mb-0">Customer Name *</label>
            {isContactPickerSupported() && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    const picked = await pickPhoneContact()
                    if (!picked) return
                    if (picked.name) setCustomerName(picked.name)
                    if (picked.mobile) setMobile(picked.mobile)
                  } catch {
                    setError('Could not read contact from phone.')
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[#DFCBB3] bg-[#FAF5EE] px-2.5 py-1 text-[11px] font-bold text-[#5C3317] transition hover:bg-[#F5E6D3]"
              >
                <span>📇</span>
                <span>Pick from Contacts</span>
              </button>
            )}
          </div>
          <select value={customerName} onChange={(e) => { const customer = customers.find((item) => item.name === e.target.value); setCustomerName(e.target.value); if (customer) setMobile(customer.mobile) }} className="form-input mt-1.5">
            <option value="">Select saved customer</option>
            {customers.map((customer) => <option key={customer.id} value={customer.name}>{customer.name}</option>)}
          </select>
          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="form-input mt-2" placeholder="Or type new customer name" />
        </div>
        <div>
          <label className="form-label">Mobile Number *</label>
          <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="form-input" placeholder="Mobile Number" />
        </div>

        <div>
          <label className="form-label">Sale Date *</label>
          <input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} className="form-input" />
        </div>

        <div>
          <label className="form-label">Payment Status</label>
          <div className="flex gap-2 rounded-2xl border border-[#dfeae7] bg-[#f8fffd] p-1.5">
            {paymentOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setPaymentStatus(option)}
                className={`flex-1 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  paymentStatus === option ? 'bg-[#0f6b63] text-white shadow-sm' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {paymentStatus === 'Partial' && (
          <>
            <div>
              <label className="form-label">Amount Paid</label>
              <input type="number" min={0} value={amountPaid} onChange={(e) => setAmountPaid(Number(e.target.value || 0))} className="form-input" placeholder="₹0" />
            </div>
            <div>
              <label className="form-label">Remaining Amount</label>
              <div className="flex h-[46px] items-center rounded-xl border border-[#dfeae7] bg-white px-3 text-sm font-semibold text-slate-700">
                ₹{totals.remaining.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
            </div>
          </>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="section-title">Products</h3>
          <div className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500">1 to 8</div>
        </div>

        <div className="space-y-3">
          {products.map((product, index) => (
            <ProductRow
              key={index}
              index={index}
              product={product}
              inventoryOptions={inventoryOptions}
              onChange={updateProduct}
              onRemove={removeProduct}
              onSelectInventory={handleSelectInventory}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button type="button" onClick={addProduct} disabled={products.length >= maxProducts} className={`primary-btn ${products.length >= maxProducts ? 'cursor-not-allowed opacity-60' : ''}`}>
            + Add Product
          </button>
          {products.length >= maxProducts && <div className="text-sm text-slate-500">Maximum 8 products per sale</div>}
        </div>
      </section>

      <section className="rounded-[20px] border border-[#e7f1ef] bg-[#f6fffc] p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-7">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Total Plates</div>
            <div className="mt-2 text-xl font-semibold text-slate-800">{totals.totalPlates}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Subtotal</div>
            <div className="mt-2 text-xl font-semibold text-slate-800">₹{totals.subtotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Discount</div>
            <input type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value || 0))} className="form-input mt-2" placeholder="₹0" />
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Transport Cost</div>
            <input type="number" min={0} value={transportCost} onChange={(e) => setTransportCost(Number(e.target.value || 0))} className="form-input mt-2" placeholder="₹0" />
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Grand Total</div>
            <div className="mt-2 text-xl font-semibold text-slate-800">₹{totals.grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Amount Paid</div>
            <div className="mt-2 text-xl font-semibold text-slate-800">₹{totals.safeAmountPaid.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Remaining</div>
            <div className="mt-2 text-xl font-semibold text-slate-800">₹{totals.remaining.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9] p-4 shadow-xs">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs font-semibold text-[#6F452B]">
            Review totals above &rarr; <strong className="text-[#2B1810]">₹{totals.grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</strong> ({paymentStatus})
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button type="button" className="secondary-btn" onClick={() => navigate('/sales')}>Cancel</button>
            <button type="submit" disabled={!canSave || isSaving} className={`primary-btn ${!canSave || isSaving ? 'cursor-not-allowed opacity-60' : ''}`}>
              {isSaving ? 'SAVING...' : isEditing ? 'UPDATE SALE' : '✓ CONFIRM & SAVE SALE'}
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
