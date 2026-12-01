import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  AIChatBotIcon,
  FinanceCycleIcon,
  InventoryCycleIcon,
  QuickAccessIcon,
  SalesTagIcon,
  UserOutlineIcon
} from '../components/Icons/AppIcons'
import { OWNER_EMAIL } from '../utils/demoMode'

const showcaseModules = [
  {
    title: 'Quick Sales & GST-Ready Invoices',
    desc: 'Create customer bills in seconds, track Paid / Partial / Unpaid status, and export printable PDF invoices.',
    icon: <SalesTagIcon className="h-5 w-5" />
  },
  {
    title: 'Inventory & Stock Intakes',
    desc: 'Monitor raw rolls, finished plate stock, minimum stock alerts, and supplier batch history in real time.',
    icon: <InventoryCycleIcon className="h-5 w-5" />
  },
  {
    title: 'Gemini AI + Live RAG Analytics',
    desc: 'Ask business questions in plain English and get instant KPI cards, data tables, and revenue charts.',
    icon: <AIChatBotIcon className="h-5 w-5" />
  },
  {
    title: 'Customers, Suppliers & Expenses',
    desc: 'Manage buyer directories, pending dues clearance, order delivery stages, and daily factory expenses.',
    icon: <FinanceCycleIcon className="h-5 w-5" />
  },
  {
    title: 'Mobile-First & Laptop Dual UX',
    desc: 'One-thumb floating pill nav & Categories hub on phones; full sidebar & multi-column tables on laptops.',
    icon: <QuickAccessIcon className="h-5 w-5" />
  },
  {
    title: 'Cloud-Synced & Protected',
    desc: 'Powered by React, TypeScript, Supabase PostgreSQL, Vercel Serverless API, and Google OAuth protection.',
    icon: <UserOutlineIcon className="h-5 w-5" />
  }
]

export default function LoginShowcase() {
  const { user, isOwner, authError, signInWithGoogle, signOut, enterDemoMode } = useAuth()
  const [signingIn, setSigningIn] = useState(false)

  const handleGoogleLogin = async () => {
    setSigningIn(true)
    try {
      await signInWithGoogle()
    } finally {
      setSigningIn(false)
    }
  }

  const signedInButNotOwner = Boolean(user && !isOwner)

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] via-[#FAF5EE] to-[#F3E7D7] text-[#2B1810]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/* Top Brand Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9]/95 px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E6D7C3] bg-[#FAF5EE] p-1.5">
              <img src="/brand-mark.png" alt="Sai Gayatri Industries Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#B46528]">
                Sai Gayatri Industries
              </div>
              <div className="text-sm font-extrabold text-[#2B1810] sm:text-base">
                Operations &amp; AI Business Suite
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#E6D7C3] bg-[#FAF5EE] px-3 py-1 text-[11px] font-bold text-[#6F452B]">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            <span>Protected Live Workspace</span>
          </div>
        </header>

        {/* Main Hero: Showcase + Login Card */}
        <main className="my-8 grid items-center gap-8 lg:grid-cols-12">
          {/* Left: Product Showcase */}
          <section className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6D7C3] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-bold text-[#8C4A1F] shadow-2xs">
              <span>Built with React · TypeScript · Supabase · Gemini AI + RAG</span>
            </div>

            <div>
              <h1 className="text-3xl font-black leading-tight tracking-tight text-[#2B1810] sm:text-4xl lg:text-[42px]">
                Complete Factory &amp; Sales Management,{' '}
                <span className="text-[#8C4A1F]">Reimagined for Mobile &amp; Desktop.</span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#6F452B] sm:text-base">
                A custom-built operations platform for billing, inventory tracking, customer order queries,
                expense management, PDF invoices, and real-time Gemini AI analytics.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {showcaseModules.map((mod) => (
                <div
                  key={mod.title}
                  className="rounded-2xl border border-[#E6D7C3] bg-[#FFFDF9]/95 p-4 shadow-2xs transition hover:border-[#C89F74]"
                >
                  <div className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FAF5EE] text-[#5C3317] border border-[#E6D7C3]">
                    {mod.icon}
                  </div>
                  <h2 className="text-sm font-extrabold text-[#2B1810]">{mod.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#6F452B]">{mod.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Right: Sign In / Demo Mode Card */}
          <section className="lg:col-span-5">
            <div className="rounded-[28px] border border-[#E6D7C3] bg-[#FFFDF9] p-6 shadow-[0_24px_60px_-15px_rgba(59,35,20,0.16)] sm:p-8">
              <div className="mb-5 flex flex-col items-center text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E6D7C3] bg-[#FAF5EE] p-2.5 shadow-xs">
                  <img
                    src="/brand-mark.png"
                    alt="Sai Gayatri Industries Logo"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#B46528]">
                  Welcome
                </span>
                <h2 className="mt-1 text-xl font-black text-[#2B1810]">
                  Access Sai Gayatri Suite
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6F452B]">
                  Live business records are private and protected. Visitors can explore the full UI safely in{' '}
                  <strong className="text-[#5C3317]">Preview Demo Mode</strong>.
                </p>
              </div>

              {signedInButNotOwner && (
                <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-bold">Signed in as {user?.email}</p>
                  <p className="mt-1 leading-relaxed">
                    Live production data is restricted to the authorized owner account ({OWNER_EMAIL}). You can
                    explore the app using <strong>Preview Demo Mode</strong> below or switch Google accounts.
                  </p>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="mt-2.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                  >
                    Sign Out / Switch Account
                  </button>
                </div>
              )}

              {authError && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  {authError}
                </div>
              )}

              <div className="space-y-3">
                {/* Preview Demo Mode CTA */}
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#5C3317] to-[#B46528] px-5 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:from-[#4A2811] hover:to-[#9B521D] active:scale-[0.99]"
                >
                  <QuickAccessIcon className="h-4 w-4" />
                  <span>Preview Demo Mode (Sample Data)</span>
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#E6D7C3]" />
                  <span className="mx-3 flex-shrink text-[11px] font-bold uppercase tracking-wider text-[#9A7456]">
                    Owner Login
                  </span>
                  <div className="flex-grow border-t border-[#E6D7C3]" />
                </div>

                {/* Google Sign In CTA */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={signingIn}
                  className="flex w-full items-center justify-center gap-3 rounded-2xl border border-[#DFCBB3] bg-[#FFFDF9] px-5 py-3.5 text-sm font-bold text-[#2B1810] shadow-xs transition hover:border-[#B46528] hover:bg-[#FAF5EE] active:scale-[0.99] disabled:opacity-60"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  <span>{signingIn ? 'Connecting to Google...' : 'Sign in with Google'}</span>
                </button>
              </div>

              <div className="mt-5 rounded-2xl border border-[#EFE3D2] bg-[#FAF5EE]/80 p-3.5 text-[11px] leading-relaxed text-[#6F452B]">
                <strong className="text-[#2B1810]">Zero Real Data Exposed:</strong> Demo Mode runs on 100% synthetic
                sample data in your browser session. Real invoices, customers, and Gemini AI queries are strictly
                protected by Google OAuth + Supabase Row Level Security.
              </div>
            </div>
          </section>
        </main>

        <footer className="text-center text-xs font-medium text-[#8C664A]">
          Sai Gayatri Industries · Industrial Operations, Billing &amp; AI Suite
        </footer>
      </div>
    </div>
  )
}
