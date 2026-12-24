export type PickedContact = {
  name: string
  mobile: string
}

export function isContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & { contacts?: { select?: unknown } }
  return Boolean(nav.contacts && typeof nav.contacts.select === 'function')
}

export async function pickPhoneContact(): Promise<PickedContact | null> {
  if (!isContactPickerSupported()) return null
  const nav = navigator as Navigator & {
    contacts: {
      select: (
        properties: Array<'name' | 'tel'>,
        options?: { multiple?: boolean }
      ) => Promise<Array<{ name?: string[]; tel?: string[] }>>
    }
  }
  const results = await nav.contacts.select(['name', 'tel'], { multiple: false })
  if (!results || results.length === 0) return null
  const first = results[0]
  const rawName = Array.isArray(first.name) ? first.name[0] || '' : ''
  const rawTel = Array.isArray(first.tel) ? first.tel[0] || '' : ''
  return {
    name: rawName.trim(),
    mobile: rawTel.replace(/[^\d+]/g, '').trim()
  }
}
