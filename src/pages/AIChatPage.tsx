import AIChatWidget from '../components/AIChat/AIChatWidget'

export default function AIChatPage() {
  const openOvia = () => {
    const btn = document.getElementById('my-ovia-btn')
    if (btn) {
      btn.click()
    } else {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E6D7C3] bg-gradient-to-r from-[#FFFDF9] to-[#FAF5EE] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/ovia-search/ovia-search-icon.png"
            alt="OVIA Search Logo"
            className="h-11 w-11 rounded-xl border border-[#E6D7C3] bg-white p-1.5 object-contain"
          />
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#B46528]">
              OVIA Search Gen · Oviya Intelligence
            </div>
            <h2 className="text-base font-extrabold text-[#2B1810]">
              Instant Search, Typo-Tolerant RAG &amp; Live AI Agent
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={openOvia}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5C3317] to-[#B46528] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:from-[#4A2811] hover:to-[#9B521D]"
        >
          <span>Open OVIA Search</span>
          <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]">Ctrl+K</span>
        </button>
      </div>

      <AIChatWidget inline={true} />
    </div>
  )
}
