import { type AuthFailure, isUnauthorizedFailure } from '@/lib/errors'

export type SessionStatus = 'authenticated' | 'signed-out' | 'unknown'

type SessionReading = {
  hasUser: boolean
  error?: AuthFailure | null
}

// pure on purpose: a failed check is not a missing session. only a 200 with no
// user, or a 401, is "signed out"; any other failure (429, 5xx, network) says
// nothing about the session and must not log anyone out.
export function getSessionStatus({
  hasUser,
  error,
}: SessionReading): SessionStatus {
  if (hasUser) return 'authenticated'
  if (!error || isUnauthorizedFailure(error)) return 'signed-out'
  return 'unknown'
}
