import { API_BASE_URL } from '@/shared/config'

import { ApiAuthError } from './login'
import { clearSession, getSession, setSession } from './session'
import type { AuthUser } from './session'

export type ChangePasswordPayload = {
  current_password: string
  password: string
  password_confirmation: string
}

type ErrorResponseBody = {
  message?: string
  errors?: Record<string, string[] | string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function extractAuthErrorMessage(
  body: unknown,
  status: number,
  fallback: string,
): string {
  if (isRecord(body)) {
    const data = body as ErrorResponseBody
    if (data.errors && isRecord(data.errors)) {
      const firstError = Object.values(data.errors)[0]
      if (Array.isArray(firstError) && typeof firstError[0] === 'string') {
        return firstError[0]
      }
      if (typeof firstError === 'string' && firstError.trim()) {
        return firstError
      }
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message
    }
  }

  if (status === 401) {
    return 'Sesi Anda sudah berakhir. Silakan login kembali.'
  }

  return fallback
}

function normalizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (isRecord(item)) {
        if (typeof item.code === 'string' && item.code.trim()) {
          return item.code.trim()
        }
        if (typeof item.name === 'string' && item.name.trim()) {
          return item.name.trim()
        }
      }
      return ''
    })
    .filter(Boolean)
}

function parseAuthUser(payload: unknown): AuthUser {
  let candidate: unknown = payload
  if (isRecord(candidate) && 'data' in candidate && isRecord(candidate.data)) {
    candidate = candidate.data
  }
  if (isRecord(candidate) && 'user' in candidate && isRecord(candidate.user)) {
    candidate = candidate.user
  }

  if (!isRecord(candidate) || typeof candidate.username !== 'string') {
    throw new ApiAuthError('Respons akun pengguna tidak valid.', 500)
  }

  const root = isRecord(payload)
    ? isRecord(payload.data)
      ? payload.data
      : payload
    : null

  const roles = normalizeStringList(candidate.roles ?? root?.roles)
  const permissions = normalizeStringList(
    candidate.permissions ?? root?.permissions,
  )

  return {
    id: typeof candidate.id === 'string' ? candidate.id : '',
    username: candidate.username,
    email: typeof candidate.email === 'string' ? candidate.email : null,
    full_name:
      typeof candidate.full_name === 'string'
        ? candidate.full_name
        : candidate.username,
    outlet_id:
      typeof candidate.outlet_id === 'string' ? candidate.outlet_id : null,
    roles,
    permissions,
  }
}

export async function getAuthMe(): Promise<AuthUser> {
  const session = getSession()
  if (!session) {
    throw new ApiAuthError(
      'Sesi Anda sudah berakhir. Silakan login kembali.',
      401,
    )
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `${session.token_type} ${session.token}`,
    },
  })

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearSession()
    }
    throw new ApiAuthError(
      extractAuthErrorMessage(
        payload,
        response.status,
        'Tidak dapat memuat informasi akun.',
      ),
      response.status,
    )
  }

  const user = parseAuthUser(payload)
  setSession({ ...session, user })
  return user
}

export async function changePasswordRequest(
  body: ChangePasswordPayload,
): Promise<void> {
  const session = getSession()
  if (!session) {
    throw new ApiAuthError(
      'Sesi Anda sudah berakhir. Silakan login kembali.',
      401,
    )
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `${session.token_type} ${session.token}`,
    },
    body: JSON.stringify(body),
  })

  let payload: unknown = null
  if (response.status !== 204) {
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearSession()
    }
    throw new ApiAuthError(
      extractAuthErrorMessage(
        payload,
        response.status,
        'Gagal mengganti password.',
      ),
      response.status,
    )
  }

  if (isRecord(payload) && typeof payload.token === 'string' && payload.token) {
    setSession({
      ...session,
      token: payload.token,
      token_type:
        typeof payload.token_type === 'string' && payload.token_type
          ? payload.token_type
          : session.token_type,
    })
  }
}

export async function logoutRequest(): Promise<void> {
  const session = getSession()
  try {
    if (!session) return
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `${session.token_type} ${session.token}`,
      },
    })
  } catch {
    // Tetap bersihkan sesi lokal meskipun jaringan gagal saat logout.
  } finally {
    clearSession()
  }
}
