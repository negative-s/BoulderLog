// TypeScript mirrors of the API's DTOs (BoulderLog.Api/Dtos). JSON names are camelCase.

export type Role = 'climber' | 'setter' | 'admin'
export type AscentStyle = 'flash' | 'top' | 'zone'

export interface Link {
  href: string
  rel: string
  method: string
}

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  links: Link[]
}

/** RFC 7807 problem details; `errors` is only present on 400 validation failures. */
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string[]>
}

export interface Gym {
  id: number
  name: string
  city: string
  address: string
  description: string | null
  openingHours: string | null
  imageUrl: string | null
  createdAt: string
  routeCount: number
  links: Link[]
}

export interface GymInput {
  name: string
  city: string
  address: string
  description: string | null
  openingHours: string | null
  imageUrl: string | null
}

export interface GymQuery {
  page?: number
  pageSize?: number
  city?: string
  name?: string
}

export interface Route {
  id: number
  gymId: number
  gymName: string
  setterId: number
  setterName: string
  name: string
  grade: number
  sector: string
  holdColour: string
  description: string | null
  setDate: string
  strippedDate: string | null
  isActive: boolean
  ascentCount: number
  links: Link[]
}

/** No setterId: the API takes the setter from the access token. */
export interface RouteInput {
  name: string
  grade: number
  sector: string
  holdColour: string
  description: string | null
  setDate: string
  strippedDate: string | null
  isActive: boolean
}

export interface RouteQuery {
  page?: number
  pageSize?: number
  grade?: number
  minGrade?: number
  maxGrade?: number
  sector?: string
  holdColour?: string
  isActive?: boolean
}

export interface Ascent {
  id: number
  routeId: number
  routeName: string
  routeGrade: number
  gymId: number
  gymName: string
  userId: number
  userName: string
  attempts: number
  style: AscentStyle
  date: string
  personalGrade: number | null
  comment: string | null
  links: Link[]
}

/** No userId: the API takes the climber from the access token. */
export interface AscentInput {
  attempts: number
  style: AscentStyle
  date: string
  personalGrade: number | null
  comment: string | null
}

export interface AscentQuery {
  page?: number
  pageSize?: number
  style?: AscentStyle
  userId?: number
  from?: string
  to?: string
}

export interface RecentAscent {
  ascentId: number
  date: string
  style: AscentStyle
  attempts: number
  routeId: number
  routeName: string
  grade: number
  gymId: number
  gymName: string
  links: Link[]
}

export interface UserProfile {
  userId: number
  username: string
  fullName: string
  role: Role
  memberSince: string
  stats: {
    totalAscents: number
    flashes: number
    tops: number
    zones: number
    routesLogged: number
    gymsVisited: number
    routesSet: number
    hardestGrade: number | null
    lastAscentDate: string | null
    /** V-grade (as a string key) to number of sends */
    gradeDistribution: Record<string, number>
  }
  recentAscents: RecentAscent[]
  links: Link[]
}

export interface TokenResponse {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
}

export interface RegisterInput {
  username: string
  email: string
  fullName: string
  password: string
}

export interface RegisteredUser {
  id: number
  username: string
  email: string
  fullName: string
  role: Role
  links: Link[]
}
