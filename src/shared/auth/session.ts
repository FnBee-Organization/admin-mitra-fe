export type AuthUser = {
  id: string
  username: string
  email: string | null
  full_name: string
  outlet_id: string | null
  roles: string[]
  permissions: string[]
}

export type AuthSession = {
  token: string
  token_type: string
  user: AuthUser
}

const AUTH_STORAGE_KEY = 'admin_mitra_auth'

export function getSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (
      typeof parsed.token !== 'string' ||
      !parsed.token ||
      typeof parsed.token_type !== 'string' ||
      !parsed.user ||
      typeof parsed.user.username !== 'string'
    ) {
      return null
    }
    return parsed as AuthSession
  } catch {
    return null
  }
}

export function setSession(session: AuthSession): void {
  window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  window.localStorage.removeItem(AUTH_STORAGE_KEY)
}

export function isAuthenticated(): boolean {
  return getSession() !== null
}
