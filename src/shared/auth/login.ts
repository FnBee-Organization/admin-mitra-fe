import { API_BASE_URL } from '@/shared/config'

import type { AuthSession } from './session'

export type LoginCredentials = {
  username: string
  password: string
  deviceName?: string
}

export class ApiAuthError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiAuthError'
    this.status = status
  }
}

type ErrorResponseBody = {
  message?: string
  errors?: Record<string, string[] | string>
}

function extractErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const data = body as ErrorResponseBody
    if (data.errors && typeof data.errors === 'object') {
      const firstError = Object.values(data.errors)[0]
      if (Array.isArray(firstError) && firstError[0]) {
        return firstError[0]
      }
      if (typeof firstError === 'string' && firstError) {
        return firstError
      }
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message
    }
  }

  if (status === 401) {
    return 'Username atau password salah.'
  }

  return 'Gagal masuk. Silakan coba lagi.'
}

export async function loginRequest(
  credentials: LoginCredentials,
): Promise<AuthSession> {
  const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      username: credentials.username,
      password: credentials.password,
      device_name: credentials.deviceName ?? 'admin-mitra-web',
    }),
  })

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    throw new ApiAuthError(
      extractErrorMessage(payload, response.status),
      response.status,
    )
  }

  const session = payload as Partial<AuthSession>
  if (
    typeof session.token !== 'string' ||
    !session.token ||
    !session.user ||
    typeof session.user.username !== 'string'
  ) {
    throw new ApiAuthError('Respons login tidak valid.', response.status)
  }

  return {
    token: session.token,
    token_type:
      typeof session.token_type === 'string' && session.token_type
        ? session.token_type
        : 'Bearer',
    user: session.user,
  }
}
