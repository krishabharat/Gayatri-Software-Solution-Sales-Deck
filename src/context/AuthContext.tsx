import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../utils/supabase'
import { isAuthorizedOwnerEmail, isDemoMode, setDemoMode } from '../utils/demoMode'
import { resetDemoStore } from '../utils/demoData'

type AuthContextValue = {
  session: Session | null
  user: User | null
  authLoading: boolean
  bootSplashVisible: boolean
  isOwner: boolean
  isDemo: boolean
  hasAppAccess: boolean
  authError: string
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  enterDemoMode: () => void
  exitDemoMode: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [bootSplashVisible, setBootSplashVisible] = useState(true)
  const [isDemo, setIsDemo] = useState(() => isDemoMode())
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    const splashTimer = window.setTimeout(() => {
      setBootSplashVisible(false)
    }, 900)

    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false)
      return () => window.clearTimeout(splashTimer)
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          setAuthError(error.message)
        }
        const currentSession = data.session ?? null
        setSession(currentSession)
        if (currentSession?.user) {
          const owner = isAuthorizedOwnerEmail(currentSession.user.email)
          setDemoMode(!owner)
          setIsDemo(!owner)
        }
      })
      .finally(() => {
        setAuthLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) {
        const owner = isAuthorizedOwnerEmail(nextSession.user.email)
        setDemoMode(!owner)
        setIsDemo(!owner)
      }
      setAuthLoading(false)
    })

    return () => {
      window.clearTimeout(splashTimer)
      listener.subscription.unsubscribe()
    }
  }, [])

  const user = session?.user ?? null
  const isOwner = isAuthorizedOwnerEmail(user?.email)
  const effectiveDemo = isDemo || Boolean(user && !isOwner)
  const hasAppAccess = isOwner || effectiveDemo

  const signInWithGoogle = async () => {
    setAuthError('')
    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.')
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/home`,
        queryParams: {
          prompt: 'select_account'
        }
      }
    })
    if (error) {
      setAuthError(error.message)
    }
  }

  const signOut = async () => {
    setAuthError('')
    setDemoMode(false)
    setIsDemo(false)
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
  }

  const enterDemoMode = () => {
    resetDemoStore()
    setDemoMode(true)
    setIsDemo(true)
  }

  const exitDemoMode = () => {
    setDemoMode(false)
    setIsDemo(false)
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      authLoading,
      bootSplashVisible,
      isOwner,
      isDemo: effectiveDemo,
      hasAppAccess,
      authError,
      signInWithGoogle,
      signOut,
      enterDemoMode,
      exitDemoMode
    }),
    [session, user, authLoading, bootSplashVisible, isOwner, effectiveDemo, hasAppAccess, authError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
