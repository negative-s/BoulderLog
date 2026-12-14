// The app's one React context: who is signed in, and what they may do.
// The user is read from the access token's claims, so it is always in step with the token.
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { refreshTokens } from '../api/client'
import * as api from '../api/endpoints'
import type { Ascent, RegisterInput, Route } from '../api/types'
import { decodeAccessToken, type TokenUser } from './jwt'
import { tokenStore } from './tokenStore'

interface AuthValue {
  user: TokenUser | null
  /** False while a saved session is being restored on page load. */
  ready: boolean
  login: (username: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  // What the signed-in user may do. The API enforces the same rules and answers 403 otherwise.
  canManageGyms: boolean
  canCreateRoute: boolean
  canEditRoute: (route: Route) => boolean
  canEditAscent: (ascent: Ascent) => boolean
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const accessToken = useSyncExternalStore(tokenStore.subscribe, tokenStore.getAccessToken)
  const [ready, setReady] = useState(() => !tokenStore.getRefreshToken())

  // A reload keeps only the refresh token: swap it for a new access token once.
  // (React StrictMode runs this twice in development; refreshTokens() shares one request.)
  useEffect(() => {
    if (ready) return
    refreshTokens()
      // refreshTokens() clears the tokens itself when the API rejects them; a network error keeps them.
      .catch(() => {})
      .finally(() => setReady(true))
  }, [ready])

  const value = useMemo<AuthValue>(() => {
    const user = accessToken ? decodeAccessToken(accessToken) : null
    const isAdmin = user?.role === 'admin'
    return {
      user,
      ready,
      async login(username, password) {
        tokenStore.save(await api.login(username, password))
        await queryClient.invalidateQueries()
      },
      async register(input) {
        await api.register(input)
        tokenStore.save(await api.login(input.username, input.password))
      },
      async logout() {
        try {
          await api.logout() // revokes the refresh tokens on the server
        } catch {
          // Already signed out on the server, or offline: sign out locally anyway.
        }
        tokenStore.clear()
        queryClient.removeQueries({ queryKey: ['profile'] })
      },
      canManageGyms: isAdmin,
      canCreateRoute: isAdmin || user?.role === 'setter',
      canEditRoute: (route) => isAdmin || route.setterId === user?.id,
      canEditAscent: (ascent) => isAdmin || ascent.userId === user?.id,
    }
  }, [accessToken, ready, queryClient])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
