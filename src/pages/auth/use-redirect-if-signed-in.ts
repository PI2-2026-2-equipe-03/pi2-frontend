import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useAuthSession } from '@/lib/auth/session'
import {
  getRequestedPath,
  homePathAfterSignIn,
} from '@/pages/auth/sign-in-flow'

// someone already signed in who opens /, /sign-in or /sign-up goes straight to
// their area instead of a login form that reads as "you were logged out".
// the check runs once, on arrival: after it finds no session it steps aside,
// so a sign-in made on this page keeps its own navigation and is not raced.
// returns true while the page must not render its form yet.
export function useRedirectIfSignedIn(): boolean {
  const { data, isPending } = useAuthSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [arrival, setArrival] = useState<'checking' | 'signed-in' | 'guest'>(
    'checking',
  )

  if (arrival === 'checking' && !isPending) {
    // adjusting state while rendering, the react-sanctioned way to derive it
    setArrival(data ? 'signed-in' : 'guest')
  }

  useEffect(() => {
    if (arrival !== 'signed-in') return
    let cancelled = false
    void (async () => {
      const to =
        getRequestedPath(location.state) ?? (await homePathAfterSignIn())
      if (!cancelled) navigate(to, { replace: true })
    })()
    return () => {
      cancelled = true
    }
  }, [arrival, location.state, navigate])

  return arrival !== 'guest'
}
