import { useSearchParams } from 'react-router-dom'
import SaleForm from '../components/SaleForm/SaleForm'
import OrderQueries from './OrderQueries'

export default function NewSale() {
  const [searchParams, setSearchParams] = useSearchParams()
  const isEditing = Boolean(searchParams.get('id'))
  const mode = searchParams.get('mode') === 'query' ? 'query' : 'sale'

  const setMode = (nextMode: 'sale' | 'query') => {
    const next = new URLSearchParams(searchParams)
    if (nextMode === 'query') next.set('mode', 'query')
    else next.delete('mode')
    next.delete('id')
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7d8d89]">
            {mode === 'query' ? 'Customer order query' : 'Sales entry'}
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-slate-800">
            {mode === 'query'
              ? isEditing
                ? 'Edit Customer Query'
                : 'New Customer Query'
              : isEditing
              ? 'Edit Sale'
              : 'New Sale'}
          </h2>
        </div>

        {/* 2-Option Segmented Switcher: Sale vs Query */}
        {!isEditing && (
          <div className="inline-flex rounded-2xl border border-[#E6D7C3] bg-[#FAF5EE] p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setMode('sale')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                mode === 'sale'
                  ? 'bg-gradient-to-r from-[#5C3317] to-[#8C4A1F] text-white shadow-xs'
                  : 'text-[#5C3317] hover:bg-white/70'
              }`}
            >
              1. Sale (Invoice)
            </button>
            <button
              type="button"
              onClick={() => setMode('query')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                mode === 'query'
                  ? 'bg-gradient-to-r from-[#5C3317] to-[#8C4A1F] text-white shadow-xs'
                  : 'text-[#5C3317] hover:bg-white/70'
              }`}
            >
              2. Customer Query
            </button>
          </div>
        )}
      </header>

      {mode === 'sale' ? (
        <div className="app-surface p-4 sm:p-6">
          <SaleForm />
        </div>
      ) : (
        <OrderQueries embeddedMode="form-only" />
      )}
    </div>
  )
}
