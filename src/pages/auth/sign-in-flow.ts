import { loginUser } from '@/lib/api/auth'
import { getMe } from '@/lib/api/me'
import { queryKeys } from '@/lib/api/queries'
import { authClient } from '@/lib/auth/client'
import { invalidateSessionProbe, setRememberMe } from '@/lib/auth/session'
import { queryClient } from '@/lib/react-query'

// shared by sign-in and by sign-up, which signs the new account in right away
export async function performSignIn(input: {
  email: string
  password: string
  rememberMe?: boolean
}): Promise<void> {
  await loginUser({
    email: input.email,
    password: input.password,
    rememberMe: input.rememberMe,
  })
  await authClient.getSession()
  invalidateSessionProbe()
  setRememberMe(input.rememberMe ?? true)
}

export async function homePathAfterSignIn(): Promise<string> {
  try {
    const { data } = await queryClient.fetchQuery({
      queryKey: queryKeys.me,
      queryFn: getMe,
      staleTime: 0,
    })
    return data.role === 'ADM' ? '/admin' : '/app'
  } catch {
    return '/app'
  }
}

export function getRequestedPath(state: unknown): string | null {
  if (!state || typeof state !== 'object') return null

  const from = (state as { from?: unknown }).from

  if (!from || typeof from !== 'object') return null

  const location = from as {
    pathname?: unknown
    search?: unknown
    hash?: unknown
  }

  const { pathname, search, hash } = location

  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('\\') ||
    ['/sign-in', '/sign-up', '/forgot-password', '/reset-password'].includes(
      pathname,
    )
  ) {
    return null
  }

  return (
    pathname +
    (typeof search === 'string' ? search : '') +
    (typeof hash === 'string' ? hash : '')
  )
}
