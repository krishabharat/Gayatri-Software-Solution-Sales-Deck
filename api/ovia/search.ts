import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
  const key =
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  if (!url || !key) return null
  return createClient(url, key)
}

const TABLE_INTENTS: Record<string, string[]> = {
  sales: ['sale', 'sales', 'invoice', 'invoices', 'invose', 'invoise', 'bill', 'bills', 'revenue', 'payment', 'due', 'dues'],
  users: ['user', 'users', 'customer', 'customers', 'client', 'clients', 'buyer', 'buyers', 'party', 'people'],
  orders: ['order', 'orders', 'query', 'queries', 'delivery', 'deliver'],
  products: ['product', 'products', 'item', 'items', 'plate', 'plates', 'sku'],
  inventory: ['inventory', 'invontry', 'stock', 'restock', 'purchase', 'supplier', 'batch'],
  expenses: ['expense', 'expenses', 'expnce', 'finance', 'cost', 'spend', 'spent', 'rent'],
  intelligence: ['intelligence', 'event', 'events', 'ovia', 'recent', 'latest']
}

function detectIntents(rawTokens: string[]) {
  const matched = new Set<string>()
  const filterTokens: string[] = []
  for (const token of rawTokens) {
    let isTableWord = false
    for (const [tableKey, words] of Object.entries(TABLE_INTENTS)) {
      if (words.includes(token)) {
        matched.add(tableKey)
        isTableWord = true
      }
    }
    if (!isTableWord) filterTokens.push(token)
  }
  return { matched, filterTokens }
}

function matchesQuery(row: Record<string, any>, tokens: string[]) {
  if (tokens.length === 0) return true
  const hay = Object.values(row)
    .map((v) => String(v ?? '').toLowerCase())
    .join(' ')
  return tokens.some((t) => hay.includes(t) || (t.length >= 4 && hay.includes(t.slice(0, t.length - 1))))
}

function tokenize(q: string) {
  const stop = new Set(['show', 'find', 'get', 'list', 'all', 'the', 'for', 'with', 'me', 'my', 'latest', 'recent', 'give', 'tell'])
  return q
    .toLowerCase()
    .replace(/[^a-z0-9₹.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stop.has(t))
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const supabase = getSupabase()
  if (!supabase) {
    return res.status(500).json({ error: 'Supabase environment variables are missing.' })
  }

  const q = String(req.query?.q || '').trim()
  const rawTokens = tokenize(q)
  const { matched, filterTokens } = detectIntents(rawTokens)
  const hasIntent = matched.size > 0

  try {
    const [salesR, usersR, ordersR, productsR, invR, expR, intelR] = await Promise.all([
      supabase.from('sales').select('id, sale_date, customer_name, mobile, payment_status, grand_total, remaining').order('created_at', { ascending: false }).limit(120),
      supabase.from('customers').select('id, name, mobile, created_at').order('name').limit(120),
      supabase.from('order_queries').select('id, customer_name, mobile, order_date, delivery_date, stage, grand_total').order('created_at', { ascending: false }).limit(80),
      supabase.from('products').select('id, product_id, product_name, category, unit, default_selling_price').order('product_name').limit(100),
      supabase.from('stock_intakes').select('id, date, product_id, supplier, quantity, cost_price').order('date', { ascending: false }).limit(100),
      supabase.from('business_expenses').select('id, date, category, amount, note').order('date', { ascending: false }).limit(100),
      supabase.from('intelligence_events').select('id, event_type, entity_type, entity_id, summary, created_at').order('created_at', { ascending: false }).limit(50)
    ])

    const pick = (key: string, rows: any[] | null) => {
      const list = rows || []
      if (!q) return list.slice(0, 8)
      if (hasIntent) {
        if (!matched.has(key)) return []
        return (filterTokens.length ? list.filter((r) => matchesQuery(r, filterTokens)) : list).slice(0, 12)
      }
      return list.filter((r) => matchesQuery(r, rawTokens)).slice(0, 12)
    }

    return res.status(200).json({
      sales: pick('sales', salesR.data),
      users: pick('users', usersR.data),
      orders: pick('orders', ordersR.data),
      products: pick('products', productsR.data),
      inventory: pick('inventory', invR.data),
      expenses: pick('expenses', expR.data),
      intelligence: pick('intelligence', intelR.data)
    })
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'OVIA Search failed' })
  }
}
