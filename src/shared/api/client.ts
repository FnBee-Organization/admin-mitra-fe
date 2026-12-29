import { clearSession, getSession } from '@/shared/auth'
import { API_BASE_URL } from '@/shared/config'

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[] | string>

  constructor(
    message: string,
    status: number,
    errors?: Record<string, string[] | string>,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

type ErrorResponseBody = {
  message?: string
  errors?: Record<string, string[] | string>
}

function extractError(body: unknown, status: number): ApiError {
  let errors: Record<string, string[] | string> | undefined

  if (body && typeof body === 'object') {
    const data = body as ErrorResponseBody
    if (data.errors && typeof data.errors === 'object') {
      errors = data.errors
      const firstError = Object.values(data.errors)[0]
      if (Array.isArray(firstError) && firstError[0]) {
        return new ApiError(firstError[0], status, errors)
      }
      if (typeof firstError === 'string' && firstError) {
        return new ApiError(firstError, status, errors)
      }
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return new ApiError(data.message, status, errors)
    }
  }

  if (status === 401) {
    return new ApiError(
      'Sesi Anda sudah berakhir. Silakan login kembali.',
      status,
      errors,
    )
  }

  if (status === 403) {
    return new ApiError(
      'Anda tidak memiliki izin untuk aksi ini.',
      status,
      errors,
    )
  }

  return new ApiError('Terjadi kesalahan pada server.', status, errors)
}

export type ApiRequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown
  headers?: HeadersInit
  responseType?: 'json' | 'text'
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body,
    headers: extraHeaders,
    responseType = 'json',
    ...rest
  } = options
  const headers = new Headers(extraHeaders)
  if (!headers.has('Accept')) {
    headers.set(
      'Accept',
      responseType === 'text' ? 'image/svg+xml' : 'application/json',
    )
  }

  const session = getSession()
  if (session) {
    headers.set('Authorization', `${session.token_type} ${session.token}`)
  }

  let encodedBody: BodyInit | undefined
  if (body instanceof FormData) {
    encodedBody = body
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    encodedBody = JSON.stringify(body)
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...rest,
    headers,
    body: encodedBody,
  })

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.ok) {
    let payload: unknown = null
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
    if (response.status === 401) {
      clearSession()
    }
    throw extractError(payload, response.status)
  }

  if (responseType === 'text') {
    return (await response.text()) as T
  }
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  return payload as T
}
