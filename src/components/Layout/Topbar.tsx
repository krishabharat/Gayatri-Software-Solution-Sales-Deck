import { useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AIChatBotIcon, FinanceCycleIcon, InventoryCycleIcon, SalesTagIcon, UserOutlineIcon } from '../Icons/AppIcons'
import { getAIBaseUrl } from '../../utils/aiSync'

declare global {
  interface Window {
    OviaSearch?: {
      init: (config: Record<string, unknown>) => void
    }
  }
}

const titleMap: Record<string, string> = {
  '/home': 'Business Overview',
  '/categories': 'All Categories & Tools',
  '/ai-chat': 'OVIA AI Agent',
  '/sales': 'Sales',
  '/sales/new': 'New Sale',
  '/inventory': 'Inventory',
  '/inventory/add': 'Add Stock',
  '/inventory/product-master': 'Product Master',
  '/reports': 'Reports',
  '/orders': 'Customer Queries',
  '/expenses': 'Expenses',
  '/customers': 'Customers',
  '/suppliers': 'Suppliers'
}

const mobileQuickIcons: Array<{
  to: string
  label: string
  icon: React.ReactNode
  match: string[]
}> = [
  { to: '/sales', label: 'Sales', icon: <SalesTagIcon className="h-4 w-4" />, match: ['/sales', '/sales/new'] },
  { to: '/customers', label: 'Users', icon: <UserOutlineIcon className="h-4 w-4" />, match: ['/customers', '/suppliers'] },
  { to: '/inventory', label: 'Inventory', icon: <InventoryCycleIcon className="h-4 w-4" />, match: ['/inventory', '/inventory/add', '/inventory/product-master'] },
  { to: '/expenses', label: 'Finance', icon: <FinanceCycleIcon className="h-4 w-4" />, match: ['/expenses'] },
  { to: '/orders', label: 'Queries', icon: <span className="text-sm leading-none">📋</span>, match: ['/orders'] },
  { to: '/ai-chat', label: 'AI', icon: <AIChatBotIcon className="h-4 w-4" />, match: ['/ai-chat'] },
  { to: '/reports', label: 'Reports', icon: <span className="text-sm leading-none">📊</span>, match: ['/reports'] }
]

export default function Topbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })

  const isHome = location.pathname === '/home' || location.pathname === '/'
  const pageTitle = titleMap[location.pathname] || 'Business Overview'

  useEffect(() => {
    const base = getAIBaseUrl()
    window.OviaSearch?.init({
      trigger: '#my-ovia-btn',
      apiUrl: `${base}/api/ovia`,
      logo: '/ovia-search/ovia-search-icon.png',
      lockBrand: true,
      title: 'OVIA Search Engine',
      subtitle: 'Simple Search. Seamless Operations. · AI Agent · RAG · SQL',
      chips: ['Show my latest bill', 'Find customer', 'Unpaid invoices', 'Stock products'],
      getApiKey: () => '',
      onSelect: (group: { route?: string; key?: string } | string, item: Record<string, unknown>) => {
        const key = typeof group === 'string' ? group : group?.key
        const route = typeof group === 'object' ? group?.route : undefined
        if (route) {
          navigate(route)
          return
        }
        if (key === 'sales' || key === 'intelligence') navigate('/sales')
        else if (key === 'users' || key === 'customers') navigate('/customers')
        else if (key === 'orders') navigate('/orders')
        else if (key === 'expenses') navigate('/expenses')
        else if (item) navigate('/inventory')
      }
    })
  }, [navigate])

  return (
    <header className="border-b border-[#E6D7C3] bg-[#FFFDF9]">
      {/* Clean 1-Row Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          {!isHome ? (
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-[#E6D7C3] bg-[#FAF5EE] text-[#3B2314] transition active:scale-95 md:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <img src="/brand-mark.png" alt="Sai Gayatri logo" className="h-9 w-9 flex-shrink-0 object-contain md:hidden" />
          )}

          <div className="min-w-0">
            <div className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-[#B46528] md:block">
              SAI GAYATRI INDUSTRIES · OPERATIONS
            </div>
            <div className="truncate text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#B46528] md:hidden">
              SAI GAYATRI INDUSTRIES
            </div>
            <h1 className="truncate text-lg font-extrabold tracking-tight text-[#2B1810] sm:text-xl">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Mobile Right: OVIA Search + Quick New Sale pill */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            id="my-ovia-btn"
            type="button"
            className="inline-flex items-center gap-1 rounded-full border border-[#E6D7C3] bg-[#FAF5EE] px-2.5 py-1.5 text-[11px] font-bold text-[#5C3317]"
          >
            <span>OVIA</span>
          </button>
          <Link
            to="/sales/new"
            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#5C3317] to-[#B46528] px-3 py-1.5 text-xs font-bold text-white shadow-xs"
          >
            <span>+</span>
            <span>Sale</span>
          </Link>
        </div>

        {/* Desktop Right: Date + OVIA Search + AI Chart */}
        <div className="hidden items-center gap-2.5 md:flex">
          <button
            id="my-ovia-btn"
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFCBB3] bg-[#FAF5EE] px-3 py-2 text-xs font-bold text-[#5C3317] transition hover:border-[#B46528] hover:bg-[#F5E6D3]"
          >
            <span>OVIA Search</span>
            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#8C4A1F]">Ctrl+K</span>
          </button>

          <div className="rounded-xl border border-[#E6D7C3] bg-[#FAF5EE] px-2.5 py-1.5 text-xs font-semibold text-[#6F452B]">
            {today}
          </div>

          <Link
            to="/ai-chat"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5C3317] to-[#B46528] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:from-[#4A2811] hover:to-[#9B521D]"
          >
            <AIChatBotIcon className="h-4 w-4" />
            <span>OVIA AI</span>
          </Link>
        </div>
      </div>

      {/* Amazon / Flipkart Style Horizontal Category Icon Strip (Mobile Only) */}
      <div className="flex gap-2 overflow-x-auto border-t border-[#EFE3D2] bg-[#FAF5EE]/75 px-3 py-2.5 md:hidden">
        {mobileQuickIcons.map((item) => {
          const isActive = item.match.includes(location.pathname)
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-shrink-0 flex-col items-center gap-1 rounded-2xl border px-3 py-1.5 transition active:scale-95 ${
                isActive
                  ? 'border-[#5C3317] bg-gradient-to-b from-[#5C3317] to-[#8C4A1F] text-white shadow-xs'
                  : 'border-[#E6D7C3] bg-white text-[#5C3317]'
              }`}
            >
              <span className="flex h-5 w-5 items-center justify-center">{item.icon}</span>
              <span className="text-[10px] font-bold tracking-wide">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </header>
  )
}
