export const OWNER_EMAIL = 'bharat.bankupalli@gmail.com'

const DEMO_STORAGE_KEY = 'sgi-demo-mode-active'

export function isAuthorizedOwnerEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase())
}

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(DEMO_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (enabled) {
      window.sessionStorage.setItem(DEMO_STORAGE_KEY, '1')
    } else {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY)
    }
  } catch {
    // ignore storage restriction
  }
}
