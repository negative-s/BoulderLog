import type { Role } from '../api/types'

export interface TokenUser {
  id: number
  username: string
  role: Role
}

/**
 * Reads the claims the API puts into the access token: sub (user id), unique_name, role.
 * This only decodes, it does not verify the signature: the UI uses it to show or hide
 * buttons, and the API still checks every request itself.
 */
export function decodeAccessToken(token: string): TokenUser | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    return {
      id: Number(claims.sub),
      username: claims.unique_name,
      role: String(claims.role).toLowerCase() as Role,
    }
  } catch {
    return null
  }
}
