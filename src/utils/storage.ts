export type InventoryItem = {
  id: string
  date: string
  productId: string
  productName: string
  supplierName?: string
  quantity: number
  costPerSheet: number
  sellingCost: number
  transportCost: number
  type: string
  materialCost: number
  totalCost: number
  notes?: string
  intakeBatchId?: string
  createdAt?: string
}

export type Customer = { id: string; name: string; mobile: string; createdAt: string }
export type Supplier = { id: string; name: string; mobile?: string; createdAt: string }

export type ProductMasterItem = {
  id: string
  productId: string
  productName: string
  category: string
  unit: string
  defaultCost: number
  defaultSellingPrice: number
  minimumStockLevel: number
  image?: string
  createdAt: string
}

export type SaleProduct = {
  id: string
  name: string
  quantity: number
  purchaseCost: number
  selling: number
}

export type SaleRecord = {
  id: string
  customerName: string
  mobile: string
  saleDate: string
  paymentStatus: 'Paid' | 'Unpaid' | 'Partial'
  discount: number
  transportCost?: number
  amountPaid: number
  products: SaleProduct[]
  totalPlates: number
  subtotal: number
  grandTotal: number
  remaining: number
  createdAt: string
}

export type OrderQueryProduct = {
  id: string
  name: string
  quantity: number
  purchaseCost: number
  selling: number
}

export type OrderQuery = {
  id: string
  saleId?: string
  customerName: string
  mobile: string
  withCover: number
  withoutCover: number
  orderDate: string
  deliveryDate: string
  stage: 'Order' | 'To Pickup' | 'To Deliver' | 'Delivered' | 'Cancelled'
  paymentMethod: 'Online' | 'Cash'
  advancePayment: number
  products: OrderQueryProduct[]
  totalPlates: number
  grandTotal: number
  remaining: number
  createdAt: string
}

export type BusinessExpense = {
  id: string
  date: string
  category: string
  amount: number
  note: string
  createdAt: string
}

const INVENTORY_KEY = 'sai-gayatri-inventory'
const PRODUCTS_KEY = 'sai-gayatri-products'
const SALES_KEY = 'sai-gayatri-sales'

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback

  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === 'undefined') return

  localStorage.setItem(key, JSON.stringify(value))
}

export function getInventoryItems() {
  return readStorage<InventoryItem[]>(INVENTORY_KEY, [])
}

export function saveInventoryItems(items: InventoryItem[]) {
  writeStorage(INVENTORY_KEY, items)
}

export function getProductMasterItems() {
  return readStorage<ProductMasterItem[]>(PRODUCTS_KEY, [])
}

export function saveProductMasterItems(items: ProductMasterItem[]) {
  writeStorage(PRODUCTS_KEY, items)
}

export function getSalesRecords() {
  return readStorage<SaleRecord[]>(SALES_KEY, [])
}

export function saveSalesRecords(items: SaleRecord[]) {
  writeStorage(SALES_KEY, items)
}

export function formatCurrency(value: number) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export function createInvoiceId(date = new Date()) {
  const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  const sequencePart = '00001'
  return `SG${datePart}${sequencePart}`
}
