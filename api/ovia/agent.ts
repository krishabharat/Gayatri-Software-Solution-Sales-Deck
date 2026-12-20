import { createClient } from '@supabase/supabase-js'

async function callGemini(apiKey: string, prompt: string): Promise<{ text: string; model: string } | null> {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite']
  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.15 }
          })
        }
      )
      if (resp.ok) {
        const data: any = await resp.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
        if (text) return { text: text.trim(), model }
      }
    } catch {
      // try next model
    }
  }
  return null
}

function matchesTokens(row: Record<string, any>, tokens: string[]) {
  if (tokens.length === 0) return true
  const hay = Object.values(row)
    .map((v) => String(v ?? '').toLowerCase())
    .join(' ')
  return tokens.some((t) => hay.includes(t) || (t.length >= 4 && hay.includes(t.slice(0, t.length - 1))))
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const query = String(req.body?.query || req.body?.message || '').trim()
  if (!query) return res.status(400).json({ error: 'Query cannot be empty' })

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''
  const key =
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  if (!url || !key) return res.status(500).json({ error: 'Supabase environment variables are missing.' })

  const supabase = createClient(url, key)
  const qLower = query.toLowerCase()
  const stop = new Set(['show', 'find', 'get', 'list', 'all', 'the', 'for', 'with', 'me', 'my', 'latest', 'recent', 'bill', 'bills', 'invoice', 'invoices', 'invose', 'sale', 'sales'])
  const tokens = qLower
    .replace(/[^a-z0-9₹.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stop.has(t))

  try {
    const [salesR, usersR, ordersR, productsR, invR, expR, intelR] = await Promise.all([
      supabase.from('sales').select('id, sale_date, customer_name, mobile, payment_status, grand_total, remaining').order('created_at', { ascending: false }).limit(120),
      supabase.from('customers').select('id, name, mobile, created_at').order('name').limit(100),
      supabase.from('order_queries').select('id, customer_name, mobile, order_date, delivery_date, stage, grand_total').order('created_at', { ascending: false }).limit(80),
      supabase.from('products').select('product_id, product_name, category, unit, default_selling_price').order('product_name').limit(100),
      supabase.from('stock_intakes').select('id, date, product_id, supplier, quantity, cost_price').order('date', { ascending: false }).limit(80),
      supabase.from('business_expenses').select('id, date, category, amount, note').order('date', { ascending: false }).limit(80),
      supabase.from('intelligence_events').select('id, event_type, entity_type, entity_id, summary, created_at').order('created_at', { ascending: false }).limit(40)
    ])

    const allSales = salesR.data || []
    const matchedSales = (tokens.length ? allSales.filter((r) => matchesTokens(r, tokens)) : allSales).slice(0, 12)
    const results = {
      sales: matchedSales,
      users: (tokens.length ? (usersR.data || []).filter((r) => matchesTokens(r, tokens)) : []).slice(0, 10),
      orders: (tokens.length ? (ordersR.data || []).filter((r) => matchesTokens(r, tokens)) : []).slice(0, 10),
      products: (tokens.length ? (productsR.data || []).filter((r) => matchesTokens(r, tokens)) : []).slice(0, 10),
      inventory: (tokens.length ? (invR.data || []).filter((r) => matchesTokens(r, tokens)) : []).slice(0, 10),
      expenses: (tokens.length ? (expR.data || []).filter((r) => matchesTokens(r, tokens)) : []).slice(0, 10),
      intelligence: (tokens.length ? (intelR.data || []).filter((r) => matchesTokens(r, tokens)) : (intelR.data || [])).slice(0, 10)
    }

    const geminiKey = process.env.GEMINI_API_KEY || String(req.body?.geminiApiKey || '').trim()
    if (geminiKey) {
      const totalRevenue = allSales.reduce((s, r: any) => s + Number(r.grand_total || 0), 0)
      const totalDue = allSales.reduce((s, r: any) => s + Number(r.remaining || 0), 0)
      const prompt = `You are OVIA Search AI Agent for Sai Gayatri Industries.
Live KPI Summary: Total Invoices=${allSales.length}, Total Revenue=₹${totalRevenue}, Pending Due=₹${totalDue}.
Matching Records (JSON):
${JSON.stringify({ sales: matchedSales, users: results.users, orders: results.orders, products: results.products, expenses: results.expenses, intelligence: results.intelligence })}

User Question: "${query}"
Reply clearly and concisely in plain text with exact invoice IDs, customer names, dates, and ₹ figures.`

      const ai = await callGemini(geminiKey, prompt)
      if (ai) {
        return res.status(200).json({
          answer: ai.text,
          results,
          mode: `gemini-rag (${ai.model})`,
          tables: ['sales', 'users', 'orders', 'products', 'inventory', 'expenses', 'intelligence']
        })
      }
    }

    return res.status(200).json({
      answer: `Found ${matchedSales.length} sales & invoices.`,
      results,
      mode: 'local-rag',
      tables: ['sales', 'users', 'orders', 'products', 'inventory', 'expenses', 'intelligence']
    })
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'OVIA Agent failed' })
  }
}
