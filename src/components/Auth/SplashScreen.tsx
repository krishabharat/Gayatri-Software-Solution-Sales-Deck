export default function SplashScreen({ message = 'Loading Operations...' }: { message?: string }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#FFFDF9] via-[#FAF5EE] to-[#F3E7D7] px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-6 flex items-center justify-center">
        <div className="absolute h-28 w-28 animate-ping rounded-full bg-[#B46528]/15" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-[28px] border border-[#E6D7C3] bg-[#FFFDF9] p-4 shadow-[0_20px_50px_-12px_rgba(92,51,23,0.22)]">
          <img
            src="/brand-mark.png"
            alt="Sai Gayatri Industries Logo"
            className="h-full w-full object-contain"
          />
        </div>
      </div>

      <p className="text-[11px] font-extrabold uppercase tracking-[0.26em] text-[#B46528]">
        Sai Gayatri Industries
      </p>
      <h1 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2B1810] sm:text-2xl">
        Operations &amp; AI Suite
      </h1>

      <div className="mt-5 flex items-center gap-2 rounded-full border border-[#E6D7C3] bg-[#FFFDF9]/90 px-4 py-1.5 text-xs font-semibold text-[#6F452B] shadow-xs">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#B46528]" />
        <span>{message}</span>
      </div>
    </div>
  )
}
