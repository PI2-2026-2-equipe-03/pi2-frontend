import { loginUser } from '@/lib/api/auth'
import { getMe } from '@/lib/api/me'
import { queryKeys } from '@/lib/api/queries'
import { authClient } from '@/lib/auth/client'
import { queryClient } from '@/lib/react-query'

// shared by sign-in and by sign-up, which signs the new account in right away
export async function performSignIn(input: {
  email: string
  password: string
}): Promise<void> {
  await loginUser({ email: input.email, password: input.password })
  await authClient.getSession()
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
