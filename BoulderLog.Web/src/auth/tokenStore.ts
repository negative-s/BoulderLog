// Where the tokens live.
//
// Access token: in memory only (this module variable). A page reload forgets it, and
// injected scripts cannot read it from storage.
//
// Refresh token: in localStorage, so a reload keeps the session (the app swaps it for a new
// access token on start). Trade-off: any script running on this origin (an XSS bug) could
// read it. An httpOnly cookie would hide it from scripts, but needs cookie support in the API.
import type { TokenResponse } from '../api/types'

const REFRESH_KEY = 'boulderlog.refreshToken'

let accessToken: string | null = null
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

export const tokenStore = {
  getAccessToken: () => accessToken,

  getRefreshToken: () => localStorage.getItem(REFRESH_KEY),

  save(tokens: TokenResponse) {
    accessToken = tokens.accessToken
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
    notify()
  },

  clear() {
    accessToken = null
    localStorage.removeItem(REFRESH_KEY)
    notify()
  },

  /** Lets React (AuthContext) re-render when the tokens change. */
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
