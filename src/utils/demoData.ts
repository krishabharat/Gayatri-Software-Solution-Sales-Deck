import type {
  BusinessExpense,
  Customer,
  InventoryItem,
  OrderQuery,
  ProductMasterItem,
  SaleRecord,
  Supplier
} from './storage'

/**
 * 100% synthetic sample data for LinkedIn / Portfolio Preview Demo Mode.
 * Never connects to or exposes real production Supabase records.
 */
const initialProducts: ProductMasterItem[] = [
  {
    id: 'demo-p-1',
    productId: 'DEMO-12IN',
    productName: '12 Inch Silver Buffet Plate',
    category: 'Buffet Plates',
    unit: 'Plates',
    defaultCost: 1.85,
    defaultSellingPrice: 2.5,
    minimumStockLevel: 1500,
    createdAt: '2026-11-01T09:00:00Z'
  },
  {
    id: 'demo-p-2',
    productId: 'DEMO-14IN',
    productName: '14 Inch Gold Leaf Plate',
    category: 'Premium Plates',
    unit: 'Plates',
    defaultCost: 2.6,
    defaultSellingPrice: 3.5,
    minimumStockLevel: 1000,
    createdAt: '2026-11-01T09:00:00Z'
  },
  {
    id: 'demo-p-3',
    productId: 'DEMO-BOWL',
    productName: 'Prasadam Eco Dona Bowl',
    category: 'Bowls & Donas',
    unit: 'Plates',
    defaultCost: 0.9,
    defaultSellingPrice: 1.4,
    minimumStockLevel: 2000,
    createdAt: '2026-11-01T09:00:00Z'
  }
]

const initialCustomers: Customer[] = [
  { id: 'demo-c-1', name: 'Apex Catering (Demo)', mobile: '9876500001', createdAt: '2026-11-02T10:00:00Z' },
  { id: 'demo-c-2', name: 'Lotus Events Hall (Demo)', mobile: '9876500002', createdAt: '2026-11-04T11:30:00Z' },
  { id: 'demo-c-3', name: 'Sunrise Temple Trust (Demo)', mobile: '9876500003', createdAt: '2026-11-06T14:15:00Z' }
]

const initialSuppliers: Supplier[] = [
  { id: 'demo-s-1', name: 'Deccan Paper Mills (Demo)', mobile: '9988700011', createdAt: '2026-10-28T08:00:00Z' },
  { id: 'demo-s-2', name: 'GreenLeaf Raw Materials (Demo)', mobile: '9988700022', createdAt: '2026-10-30T09:00:00Z' }
]

const initialInventory: InventoryItem[] = [
  {
    id: 'demo-inv-1',
    date: '2026-11-18',
    productId: 'DEMO-12IN',
    productName: '12 Inch Silver Buffet Plate',
    supplierName: 'Deccan Paper Mills (Demo)',
    quantity: 5000,
    costPerSheet: 1.85,
    sellingCost: 2.5,
    transportCost: 450,
    type: 'Raw Roll Intake',
    materialCost: 9250,
    totalCost: 9700,
    notes: 'Demo stock batch',
    intakeBatchId: 'BATCH-DEMO-01',
    createdAt: '2026-11-18T09:00:00Z'
  },
  {
    id: 'demo-inv-2',
    date: '2026-11-22',
    productId: 'DEMO-14IN',
    productName: '14 Inch Gold Leaf Plate',
    supplierName: 'GreenLeaf Raw Materials (Demo)',
    quantity: 3200,
    costPerSheet: 2.6,
    sellingCost: 3.5,
    transportCost: 350,
    type: 'Finished Plates',
    materialCost: 8320,
    totalCost: 8670,
    notes: 'Demo gold stock',
    intakeBatchId: 'BATCH-DEMO-02',
    createdAt: '2026-11-22T10:30:00Z'
  }
]

const initialSales: SaleRecord[] = [
  {
    id: 'DEMO20261201001',
    customerName: 'Apex Catering (Demo)',
    mobile: '9876500001',
    saleDate: new Date().toISOString().slice(0, 10),
    paymentStatus: 'Paid',
    discount: 0,
    amountPaid: 5000,
    products: [{ id: 'DEMO-12IN', name: '12 Inch Silver Buffet Plate', quantity: 2000, purchaseCost: 1.85, selling: 2.5 }],
    totalPlates: 2000,
    subtotal: 5000,
    grandTotal: 5000,
    remaining: 0,
    createdAt: new Date().toISOString()
  },
  {
    id: 'DEMO20261125002',
    customerName: 'Lotus Events Hall (Demo)',
    mobile: '9876500002',
    saleDate: '2026-11-25',
    paymentStatus: 'Partial',
    discount: 100,
    amountPaid: 2000,
    products: [{ id: 'DEMO-14IN', name: '14 Inch Gold Leaf Plate', quantity: 1000, purchaseCost: 2.6, selling: 3.5 }],
    totalPlates: 1000,
    subtotal: 3500,
    grandTotal: 3400,
    remaining: 1400,
    createdAt: '2026-11-25T15:20:00Z'
  },
  {
    id: 'DEMO20261119003',
    customerName: 'Sunrise Temple Trust (Demo)',
    mobile: '9876500003',
    saleDate: '2026-11-19',
    paymentStatus: 'Unpaid',
    discount: 0,
    amountPaid: 0,
    products: [{ id: 'DEMO-BOWL', name: 'Prasadam Eco Dona Bowl', quantity: 1500, purchaseCost: 0.9, selling: 1.4 }],
    totalPlates: 1500,
    subtotal: 2100,
    grandTotal: 2100,
    remaining: 2100,
    createdAt: '2026-11-19T11:00:00Z'
  }
]

const initialOrders: OrderQuery[] = [
  {
    id: 'DEMO-ORD-001',
    customerName: 'Lotus Events Hall (Demo)',
    mobile: '9876500002',
    withCover: 500,
    withoutCover: 500,
    orderDate: '2026-11-28',
    deliveryDate: '2026-12-03',
    stage: 'To Deliver',
    paymentMethod: 'Online',
    advancePayment: 1000,
    products: [{ id: 'DEMO-14IN', name: '14 Inch Gold Leaf Plate', quantity: 1000, purchaseCost: 2.6, selling: 3.5 }],
    totalPlates: 1000,
    grandTotal: 3500,
    remaining: 2500,
    createdAt: '2026-11-28T10:00:00Z'
  }
]

const initialExpenses: BusinessExpense[] = [
  {
    id: 'demo-exp-1',
    date: '2026-11-20',
    category: 'Electricity & Machine',
    amount: 2400,
    note: 'Monthly factory power bill (Demo)',
    createdAt: '2026-11-20T09:00:00Z'
  },
  {
    id: 'demo-exp-2',
    date: '2026-11-26',
    category: 'Transport & Delivery',
    amount: 950,
    note: 'Local auto dispatch (Demo)',
    createdAt: '2026-11-26T16:00:00Z'
  }
]

export const demoStore = {
  products: [...initialProducts],
  customers: [...initialCustomers],
  suppliers: [...initialSuppliers],
  inventory: [...initialInventory],
  sales: [...initialSales],
  orders: [...initialOrders],
  expenses: [...initialExpenses]
}

export function resetDemoStore() {
  demoStore.products = [...initialProducts]
  demoStore.customers = [...initialCustomers]
  demoStore.suppliers = [...initialSuppliers]
  demoStore.inventory = [...initialInventory]
  demoStore.sales = [...initialSales]
  demoStore.orders = [...initialOrders]
  demoStore.expenses = [...initialExpenses]
}
