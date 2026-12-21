import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAIBaseUrl } from '../utils/aiSync'

type OviaGroupKey = 'sales' | 'users' | 'orders' | 'products' | 'inventory' | 'expenses' | 'intelligence'

const GROUP_META: Record<OviaGroupKey, { label: string; route: string; action: string }> = {
  sales: { label: 'Sales & Invoices', route: '/sales', action: 'Open' },
  users: { label: 'Users & Customers', route: '/customers', action: 'View' },
  orders: { label: 'Order Queries', route: '/orders', action: 'View' },
  products: { label: 'Products', route: '/inventory', action: 'Stock' },
  inventory: { label: 'Stock Intakes', route: '/inventory', action: 'View' },
  expenses: { label: 'Expenses', route: '/expenses', action: 'Open' },
  intelligence: { label: 'OVIA Intelligence', route: '/sales', action: 'View' }
}

const CHIPS = [
  'Show my latest bill',
  'Unpaid invoices',
  'Show users',
  'Show products',
  'Recent expenses',
  'Order queries'
]

function formatRow(row: Record<string, unknown>) {
  const keys = Object.keys(row)
  const primaryKey =
    keys.find((k) => ['customer_name', 'product_name', 'name', 'category', 'summary', 'id'].includes(k) && row[k]) ||
    keys[0]
  const title = primaryKey ? String(row[primaryKey]) : 'Record'
  const details = keys
    .filter((k) => k !== primaryKey && row[k] !== null && row[k] !== undefined && row[k] !== '')
    .slice(0, 4)
    .map((k) => `${k.replace(/_/g, ' ')}: ${String(row[k])}`)
    .join(' · ')
  return { title, details }
}

export default function AIChatPage() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [answer, setAnswer] = useState('')
  const [mode, setMode] = useState('')
  const [results, setResults] = useState<Partial<Record<OviaGroupKey, Record<string, unknown>[]>>>({})
  const [error, setError] = useState('')

  const base = getAIBaseUrl()

  const runSearch = async (qText: string) => {
    setError('')
    try {
      const resp = await fetch(`${base}/api/ovia/search?q=${encodeURIComponent(qText.trim())}`)
      if (!resp.ok) throw new Error('Search unavailable')
      const data = await resp.json()
      setResults(data || {})
    } catch {
      setError('Unable to reach OVIA Search right now.')
    }
  }

  const runAgent = async (qText: string) => {
    const clean = qText.trim()
    if (!clean || loading) return
    setLoading(true)
    setError('')
    try {
      const resp = await fetch(`${base}/api/ovia/agent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean })
      })
      if (!resp.ok) throw new Error('Agent unavailable')
      const data = await resp.json()
      setAnswer(data.answer || '')
      setMode(data.mode || '')
      setResults(data.results || {})
    } catch {
      setError('OVIA AI Agent is currently unreachable.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void runSearch('')
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void runAgent(query)
  }

  const groupKeys = (Object.keys(GROUP_META) as OviaGroupKey[]).filter(
    (k) => Array.isArray(results[k]) && (results[k]?.length || 0) > 0
  )

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* OVIA Header */}
      <div className="rounded-[24px] border border-[#E6D7C3] bg-gradient-to-r from-[#FFFDF9] via-[#FAF5EE] to-[#F5E8D6] p-3.5 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/ovia-search/ovia-search-icon.png"
              alt="OVIA Search Engine"
              className="h-11 w-11 flex-shrink-0 rounded-2xl border border-[#E6D7C3] bg-white p-1.5 object-contain shadow-2xs sm:h-12 sm:w-12"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#B46528]">
                OVIA Search Engine · Oviya Intelligence
              </div>
              <h2 className="truncate text-base font-black text-[#2B1810] sm:text-xl">
                Simple Search. Seamless Operations.
              </h2>
              <p className="truncate text-[11px] font-medium text-[#6F452B] sm:text-xs">
                Sales, Invoices, Users, Products, Stock &amp; Expenses
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => document.getElementById('my-ovia-btn')?.click()}
            className="hidden rounded-xl border border-[#DFCBB3] bg-white px-3.5 py-2 text-xs font-bold text-[#5C3317] transition hover:border-[#B46528] hover:bg-[#FAF5EE] sm:inline-flex"
          >
            Quick Popup (Ctrl+K)
          </button>
        </div>

        {/* Search + Ask OVIA AI Form */}
        <form onSubmit={handleSubmit} className="mt-3.5 flex flex-col gap-2 sm:mt-4 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const val = e.target.value
              setQuery(val)
              void runSearch(val)
            }}
            placeholder="Search invoices, users, stock... or ask OVIA"
            className="min-h-[44px] flex-1 rounded-2xl border border-[#DFCBB3] bg-white px-4 py-2.5 text-sm font-semibold text-[#2B1810] outline-none placeholder:text-[#A38773] focus:border-[#B46528]"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#5C3317] to-[#B46528] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.99] hover:from-[#4A2811] hover:to-[#9B521D] disabled:opacity-60"
          >
            {loading ? 'Thinking...' : 'Ask OVIA AI'}
          </button>
        </form>

        {/* Mobile-Friendly Swipeable Quick Chips */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setQuery(chip)
                void runAgent(chip)
              }}
              className="flex-shrink-0 rounded-full border border-[#E6D7C3] bg-white px-3.5 py-1.5 text-xs font-bold text-[#5C3317] transition active:scale-95 hover:border-[#B46528] hover:bg-[#F5E6D3]"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {/* AI Answer Box */}
      {answer && (
        <div className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9] p-4 shadow-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#B46528]">
              OVIA Intelligence Answer
            </span>
            {mode && (
              <span className="rounded-full bg-[#FAF5EE] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#6F452B] border border-[#E6D7C3]">
                {mode}
              </span>
            )}
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#2B1810]">{answer}</p>
        </div>
      )}

      {/* Grouped Results */}
      {groupKeys.length > 0 ? (
        <div className="space-y-4">
          {groupKeys.map((key) => {
            const meta = GROUP_META[key]
            const rows = results[key] || []
            return (
              <section
                key={key}
                className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9] p-4 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#8C4A1F]">
                    {meta.label} ({rows.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigate(meta.route)}
                    className="text-xs font-bold text-[#5C3317] hover:underline"
                  >
                    View all &rarr;
                  </button>
                </div>

                <div className="space-y-2">
                  {rows.map((row, idx) => {
                    const { title, details } = formatRow(row)
                    return (
                      <button
                        key={String(row.id || row.product_id || idx)}
                        type="button"
                        onClick={() => navigate(meta.route)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#EFE3D2] bg-[#FAF5EE]/70 px-3.5 py-2.5 text-left transition hover:border-[#B46528] hover:bg-[#FAF5EE]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#2B1810]">{title}</div>
                          {details && (
                            <div className="mt-0.5 truncate text-xs text-[#6F452B]">{details}</div>
                          )}
                        </div>
                        <span className="flex-shrink-0 rounded-full bg-[#F5E6D3] px-3 py-1 text-[11px] font-extrabold text-[#5C3317]">
                          {meta.action}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        !loading && (
          <div className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9] p-8 text-center text-sm font-medium text-[#7A5C48]">
            No matching records found. Try searching a customer name, invoice ID, or clicking a quick chip above.
          </div>
        )
      )}
    </div>
  )
}
