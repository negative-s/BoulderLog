// The one fetch wrapper. Every API call goes through apiFetch():
//  1. it adds the base URL and the "Authorization: Bearer <access token>" header,
//  2. on a 401 it refreshes the tokens once and retries the request once,
//  3. it turns problem-details error bodies into an ApiError.
import { tokenStore } from '../auth/tokenStore'
import { toast } from '../components/toast'
import type { ProblemDetails, TokenResponse } from './types'

export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL

export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail?: string
  readonly errors: Record<string, string[]>

  constructor(status: number, problem: ProblemDetails) {
    super(problem.detail ?? problem.title ?? `Klaida ${status}`)
    this.status = status
    this.title = problem.title ?? 'Klaida'
    this.detail = problem.detail
    this.errors = problem.errors ?? {}
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  let problem: ProblemDetails = {}
  try {
    problem = await response.json()
  } catch {
    // Not JSON: keep the status only.
  }
  return new ApiError(response.status, problem)
}

// The refresh token is single-use: the API rotates it on every refresh. If several requests
// get a 401 at the same moment, they must wait for ONE refresh instead of each spending the
// token. This shared promise is that one refresh.
let refreshInFlight: Promise<void> | null = null

export function refreshTokens(): Promise<void> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = tokenStore.getRefreshToken()
      if (!refreshToken) {
        throw new ApiError(401, { title: 'Unauthorized' })
      }
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (!response.ok) {
        tokenStore.clear()
        throw await toApiError(response)
      }
      tokenStore.save((await response.json()) as TokenResponse)
    })().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Login and register: a 401 there means wrong credentials, not an expired token. */
  skipRefresh?: boolean
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const send = (token: string | null) => {
    const headers: Record<string, string> = {}
    if (options.body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    return fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    }).catch(() => {
      throw new ApiError(0, { title: 'Nepavyko pasiekti serverio', detail: 'Patikrinkite, ar API veikia' })
    })
  }

  const sentWith = tokenStore.getAccessToken()
  let response = await send(sentWith)

  if (response.status === 401 && !options.skipRefresh && tokenStore.getRefreshToken()) {
    // Another request may already have refreshed while this one was on its way.
    if (tokenStore.getAccessToken() === sentWith) {
      try {
        await refreshTokens()
      } catch {
        toast.error('Sesija baigėsi, prisijunkite iš naujo')
        throw new ApiError(401, { title: 'Unauthorized', detail: 'Sesija baigėsi, prisijunkite iš naujo' })
      }
    }
    response = await send(tokenStore.getAccessToken())
  }

  if (!response.ok) {
    throw await toApiError(response)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}
