import { useLocation, useNavigate, Link } from 'react-router-dom'
import { AIChatBotIcon, FinanceCycleIcon, InventoryCycleIcon, SalesTagIcon, UserOutlineIcon } from '../Icons/AppIcons'
import { useAuth } from '../../context/AuthContext'

const titleMap: Record<string, string> = {
  '/home': 'Business Overview',
  '/categories': 'All Categories & Tools',
  '/ai-chat': 'AI Chart & Gemini',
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
  const { user, isOwner, isDemo, signOut, exitDemoMode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })

  const isHome = location.pathname === '/home' || location.pathname === '/'
  const pageTitle = titleMap[location.pathname] || 'Business Overview'
  const activeUserLabel = user?.user_metadata?.full_name || user?.email || 'Demo Visitor'
  const activeUserSub = user?.email || 'Sample Data Mode'

  const handleLogout = () => {
    if (user) {
      void signOut()
    } else {
      exitDemoMode()
    }
  }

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
            <div className="truncate text-[10px] font-semibold text-[#7A5C48] md:hidden">
              {activeUserLabel} · {isOwner && !isDemo ? 'Owner' : 'Demo'}
            </div>
          </div>
        </div>

        {/* Mobile Right: Simple Quick New Sale pill + Sign Out */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/sales/new"
            className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#5C3317] to-[#B46528] px-3 py-1.5 text-xs font-bold text-white shadow-xs"
          >
            <span>+</span>
            <span>Sale</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={user ? `Logout (${activeUserSub})` : 'Exit Demo'}
            className="rounded-full border border-[#E6D7C3] bg-[#FAF5EE] px-2.5 py-1.5 text-[11px] font-bold text-[#5C3317]"
          >
            {user ? 'Logout' : 'Exit'}
          </button>
        </div>

        {/* Desktop Right: Date + AI Chart + Logged-in User + Logout */}
        <div className="hidden items-center gap-2.5 md:flex">
          <div className="rounded-xl border border-[#E6D7C3] bg-[#FAF5EE] px-2.5 py-1.5 text-xs font-semibold text-[#6F452B]">
            {today}
          </div>

          <Link
            to="/ai-chat"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5C3317] to-[#B46528] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:from-[#4A2811] hover:to-[#9B521D]"
          >
            <AIChatBotIcon className="h-4 w-4" />
            <span>AI Chart</span>
          </Link>

          <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6D7C3] bg-[#FAF5EE] py-1 pl-2.5 pr-1.5">
            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-xl bg-[#5C3317] text-white">
              <UserOutlineIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0 max-w-[170px]">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-extrabold text-[#2B1810]">
                  {activeUserLabel}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                    isOwner && !isDemo
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isOwner && !isDemo ? 'Owner' : 'Demo'}
                </span>
              </div>
              <div className="truncate text-[10px] font-medium text-[#7A5C48]">
                {activeUserSub}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#DFCBB3] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#5C3317] transition hover:border-[#B46528] hover:bg-[#F5E6D3]"
            >
              {user ? 'Logout' : 'Exit Demo'}
            </button>
          </div>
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
