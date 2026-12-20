import type {
  BusinessExpense,
  Customer,
  InventoryItem,
  OrderQuery,
  ProductMasterItem,
  SaleRecord,
  Supplier
} from './storage'

export function getAIBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:8000'
    }
  }
  return ''
}

const AI_BACKEND_URL = getAIBaseUrl()

async function postJson(path: string, body: unknown) {
  if (!AI_BACKEND_URL) return
  try {
    await fetch(`${AI_BACKEND_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    })
  } catch {
    // Non-blocking: backend may be offline in static preview
  }
}

export function ingestOviyaIntelligence(
  eventType: string,
  entityType: string,
  entityId: string,
  summary: string,
  payload: Record<string, unknown> = {}
) {
  if (typeof window !== 'undefined') {
    ;(window as any).OviyaIntelligence?.send(eventType, entityType, entityId, summary, payload)
  }
  try {
    void fetch(`${AI_BACKEND_URL}/api/intelligence/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: eventType,
        entity_type: entityType,
        entity_id: entityId,
        summary,
        payload,
        app_name: 'Sai Gayatri Industries'
      })
    })
  } catch {
    // Non-blocking
  }
}

async function deleteReq(path: string) {
  if (!AI_BACKEND_URL) return
  try {
    await fetch(`${AI_BACKEND_URL}${path}`, { method: 'DELETE' })
  } catch {
    // Non-blocking
  }
}

export function syncSaleToAI(sale: SaleRecord) {
  void ingestOviyaIntelligence(
    'SALE_COMPLETED',
    'sale',
    sale.id,
    `Sale ${sale.id} to ${sale.customerName}: ${sale.totalPlates} plates, Total ₹${sale.grandTotal}, Status ${sale.paymentStatus}`,
    {
      total: sale.grandTotal,
      subtotal: sale.subtotal,
      discount: sale.discount,
      transportCost: sale.transportCost || 0,
      paymentStatus: sale.paymentStatus,
      customerName: sale.customerName,
      saleDate: sale.saleDate
    }
  )
  return postJson('/api/sync/sale', sale)
}

export function deleteSaleFromAI(saleId: string) {
  return deleteReq(`/api/sync/sale/${encodeURIComponent(saleId)}`)
}

export function markSalePaidInAI(saleId: string) {
  void ingestOviyaIntelligence('PAYMENT_CLEARED', 'sale', saleId, `Marked invoice ${saleId} as Paid`, {
    saleId
  })
  return postJson('/api/sales/mark-paid', { sale_id: saleId })
}

export function syncInventoryToAI(items: InventoryItem[]) {
  if (items.length > 0) {
    const first = items[0]
    const totalQty = items.reduce((s, item) => s + Number(item.quantity || 0), 0)
    const totalCost = items.reduce((s, item) => s + Number(item.totalCost || 0), 0)
    const names = items.map((i) => i.productName || i.productId).join(', ')
    void ingestOviyaIntelligence(
      'RESTOCK_RECORDED',
      'inventory',
      first.intakeBatchId || first.id,
      `Stock intake (${names}): +${totalQty} units, Total Cost ₹${totalCost}${first.supplierName ? ` from ${first.supplierName}` : ''}`,
      { totalQty, totalCost, supplierName: first.supplierName || '', date: first.date, items: items.length }
    )
  }
  return postJson('/api/sync/inventory', items)
}

export function syncProductToAI(product: ProductMasterItem) {
  void ingestOviyaIntelligence(
    'PRODUCT_SAVED',
    'inventory',
    product.productId,
    `Product ${product.productName} (${product.productId}): Cost ₹${product.defaultCost}, Selling ₹${product.defaultSellingPrice}`,
    { productId: product.productId, category: product.category, sellingPrice: product.defaultSellingPrice }
  )
  return postJson('/api/sync/product', product)
}

export function syncCustomerToAI(customer: Customer) {
  void ingestOviyaIntelligence(
    'USER_SAVED',
    'user',
    customer.id,
    `Customer ${customer.name} (${customer.mobile})`,
    { name: customer.name, mobile: customer.mobile }
  )
  return postJson('/api/customers', {
    id: customer.id,
    name: customer.name,
    mobile: customer.mobile,
    created_at: customer.createdAt
  })
}

export function deleteCustomerFromAI(id: string) {
  return deleteReq(`/api/customers/${encodeURIComponent(id)}`)
}

export function syncSupplierToAI(supplier: Supplier) {
  return postJson('/api/suppliers', {
    id: supplier.id,
    name: supplier.name,
    mobile: supplier.mobile || '',
    created_at: supplier.createdAt
  })
}

export function deleteSupplierFromAI(id: string) {
  return deleteReq(`/api/suppliers/${encodeURIComponent(id)}`)
}

export function syncExpenseToAI(expense: BusinessExpense) {
  return postJson('/api/sync/expense', expense)
}

export function deleteExpenseFromAI(id: string) {
  return deleteReq(`/api/sync/expense/${encodeURIComponent(id)}`)
}

export function syncOrderToAI(order: OrderQuery) {
  return postJson('/api/sync/order', order)
}

export function deleteOrderFromAI(id: string) {
  return deleteReq(`/api/sync/order/${encodeURIComponent(id)}`)
}

export async function syncFullSnapshotToAI(payload: {
  sales?: SaleRecord[]
  inventory?: InventoryItem[]
  products?: ProductMasterItem[]
  expenses?: BusinessExpense[]
  customers?: Customer[]
  suppliers?: Supplier[]
  orders?: OrderQuery[]
}) {
  try {
    const res = await fetch(`${AI_BACKEND_URL}/api/sync/full`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sales: payload.sales || [],
        inventory: payload.inventory || [],
        products: payload.products || [],
        expenses: payload.expenses || [],
        customers: (payload.customers || []).map((c) => ({
          id: c.id,
          name: c.name,
          mobile: c.mobile,
          created_at: c.createdAt
        })),
        suppliers: (payload.suppliers || []).map((s) => ({
          id: s.id,
          name: s.name,
          mobile: s.mobile || '',
          created_at: s.createdAt
        })),
        orders: payload.orders || []
      })
    })
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}
