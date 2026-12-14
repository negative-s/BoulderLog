// One small function per API endpoint. Components call these through React Query.
import { apiFetch } from './client'
import type {
  Ascent,
  AscentInput,
  AscentQuery,
  Gym,
  GymInput,
  GymQuery,
  PagedResult,
  RegisterInput,
  RegisteredUser,
  Route,
  RouteInput,
  RouteQuery,
  TokenResponse,
  UserProfile,
} from './types'

/** Builds "?a=1&b=x", leaving out empty values so the API applies no filter for them. */
function query(params: object): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

// ---------- Auth ----------
export const login = (username: string, password: string) =>
  apiFetch<TokenResponse>('/api/auth/login', { method: 'POST', body: { username, password }, skipRefresh: true })

export const register = (input: RegisterInput) =>
  apiFetch<RegisteredUser>('/api/auth/register', { method: 'POST', body: input, skipRefresh: true })

// Needs a valid access token: if it has expired, apiFetch refreshes first, so the server
// really revokes the refresh tokens.
export const logout = () => apiFetch<void>('/api/auth/logout', { method: 'POST' })

// (POST /api/auth/refresh is called by refreshTokens() in client.ts)

// ---------- Gyms ----------
export const getGyms = (q: GymQuery) => apiFetch<PagedResult<Gym>>(`/api/gyms${query(q)}`)
export const getGym = (id: number) => apiFetch<Gym>(`/api/gyms/${id}`)
export const createGym = (input: GymInput) => apiFetch<Gym>('/api/gyms', { method: 'POST', body: input })
export const updateGym = (id: number, input: GymInput) =>
  apiFetch<Gym>(`/api/gyms/${id}`, { method: 'PUT', body: input })
export const deleteGym = (id: number) => apiFetch<void>(`/api/gyms/${id}`, { method: 'DELETE' })

// ---------- Routes ----------
export const getRoutes = (gymId: number, q: RouteQuery) =>
  apiFetch<PagedResult<Route>>(`/api/gyms/${gymId}/routes${query(q)}`)
export const getRoute = (gymId: number, id: number) => apiFetch<Route>(`/api/gyms/${gymId}/routes/${id}`)
export const createRoute = (gymId: number, input: RouteInput) =>
  apiFetch<Route>(`/api/gyms/${gymId}/routes`, { method: 'POST', body: input })
export const updateRoute = (gymId: number, id: number, input: RouteInput) =>
  apiFetch<Route>(`/api/gyms/${gymId}/routes/${id}`, { method: 'PUT', body: input })
export const deleteRoute = (gymId: number, id: number) =>
  apiFetch<void>(`/api/gyms/${gymId}/routes/${id}`, { method: 'DELETE' })

// ---------- Ascents ----------
const ascentsPath = (gymId: number, routeId: number) => `/api/gyms/${gymId}/routes/${routeId}/ascents`

export const getAscents = (gymId: number, routeId: number, q: AscentQuery) =>
  apiFetch<PagedResult<Ascent>>(`${ascentsPath(gymId, routeId)}${query(q)}`)
export const getAscent = (gymId: number, routeId: number, id: number) =>
  apiFetch<Ascent>(`${ascentsPath(gymId, routeId)}/${id}`)
export const createAscent = (gymId: number, routeId: number, input: AscentInput) =>
  apiFetch<Ascent>(ascentsPath(gymId, routeId), { method: 'POST', body: input })
export const updateAscent = (gymId: number, routeId: number, id: number, input: AscentInput) =>
  apiFetch<Ascent>(`${ascentsPath(gymId, routeId)}/${id}`, { method: 'PUT', body: input })
export const deleteAscent = (gymId: number, routeId: number, id: number) =>
  apiFetch<void>(`${ascentsPath(gymId, routeId)}/${id}`, { method: 'DELETE' })

// ---------- Users ----------
export const getProfile = (userId: number) => apiFetch<UserProfile>(`/api/users/${userId}/profile`)
