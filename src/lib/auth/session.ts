import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { env } from '@/env'
import { authClient } from '@/lib/auth/client'
import { getSessionStatus } from '@/lib/auth/session-status'
import { queryClient } from '@/lib/react-query'
import type { UserRole } from '@/lib/types'

// sessão em localStorage usada APENAS no modo mocks (VITE_USE_MOCKS=true).
// no modo real a sessão vive na cookie HttpOnly do Better Auth e é resolvida
// pelo useAuthSession abaixo.
const SESSION_KEY = 'auth:v1'

// preferência de "lembrar de mim" da última tentativa de login bem-sucedida.
// não é credencial nem token — é preferência de UI (mesmo padrão do tema).
// ausência = true (lembrar), para cobrir o caso comum sem escrita extra.
const REMEMBER_ME_KEY = 'repeteco:remember-me'

export function getRememberMe(): boolean {
  try {
    const raw = localStorage.getItem(REMEMBER_ME_KEY)
    if (raw === null) return true
    return raw === 'true'
  } catch {
    return true
  }
}

export function setRememberMe(value: boolean): void {
  try {
    localStorage.setItem(REMEMBER_ME_KEY, String(value))
  } catch {
    // ignore
  }
}

export function clearRememberMe(): void {
  try {
    localStorage.removeItem(REMEMBER_ME_KEY)
  } catch {
    // ignore
  }
}

export type MockSession = {
  id: number | string
  name: string
  email: string
  token?: string
  role?: UserRole
  image?: string | null
}

export function getMockSession(): MockSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<MockSession>
    if (typeof parsed.name !== 'string' || typeof parsed.email !== 'string') {
      return null
    }
    const id =
      typeof parsed.id === 'string' || typeof parsed.id === 'number'
        ? parsed.id
        : 0
    return {
      id,
      name: parsed.name,
      email: parsed.email,
      token: typeof parsed.token === 'string' ? parsed.token : undefined,
      role: parsed.role,
      image: typeof parsed.image === 'string' ? parsed.image : null,
    }
  } catch {
    return null
  }
}

export function saveMockSession(session: MockSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // quota / modo privado: login ainda funciona nesta aba
  }
}

export function clearMockSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore
  }
}

export type AuthUser = {
  id: string
  name: string
  email: string
  image?: string | null
}

export type AuthSessionState = {
  data: { user: AuthUser } | null
  isPending: boolean
}

// the session check is shared by every hook instance (guards, profile menu,
// 404). module scope on purpose: each mount used to fire its own getSession
// and a busy arena burns the per-IP rate limit on repeated work.
let activeHooks = 0
// true once one check settled while something was mounted; late mounts
// (profile menu after the layout) reuse it instead of asking again
let probeSettled = false
let probeInFlight: Promise<void> | null = null
let settledResetTimer: ReturnType<typeof setTimeout> | null = null

// same grace the better-auth atom keeps its state after the last subscriber
// leaves: route swaps unmount and remount every hook within a few ms, and that
// must not count as "left the authenticated area"
const UNMOUNT_GRACE_MS = 1_000

const RETRY_BASE_MS = 2_000
const RETRY_MAX_MS = 30_000
let retryTimer: ReturnType<typeof setTimeout> | null = null
let retryAttempts = 0

type SessionAtom = typeof authClient.$store.atoms.session

// the atom fetches by itself when it mounts, which happens while the hook
// renders. with lazy route chunks the effects can land after that fetch is
// already done, so a blind refetch() would send a second request (or cancel
// the one in flight). `rendered` is the atom state seen at first render: if the
// state moved since, a fetch cycle already ran and there is nothing to ask for.
function settleSession(
  atom: SessionAtom,
  rendered: ReturnType<SessionAtom['get']>,
): Promise<void> {
  const current = atom.get()
  if (current.isRefetching) {
    return new Promise((resolve) => {
      const stop = atom.listen((state) => {
        if (state.isRefetching) return
        stop()
        resolve()
      })
    })
  }
  if (current !== rendered) return Promise.resolve()
  return current.refetch()
}

// nobody left (e.g. on /sign-in): the next authenticated area must check again
function scheduleSettledReset(): void {
  if (settledResetTimer) clearTimeout(settledResetTimer)
  settledResetTimer = setTimeout(() => {
    if (activeHooks === 0) probeSettled = false
  }, UNMOUNT_GRACE_MS)
}

// only the in-flight promise is shared: once it settles the next call goes to
// the network, so StrictMode's mount/unmount/mount shares one request and a
// later probe never reuses an old answer.
function probeSession(rendered: ReturnType<SessionAtom['get']>): Promise<void> {
  probeInFlight ??= settleSession(authClient.$store.atoms.session, rendered)
    .catch(() => undefined)
    .finally(() => {
      probeInFlight = null
      probeSettled = true
      if (activeHooks === 0) scheduleSettledReset()
    })
  return probeInFlight
}

function resetSessionProbe(): void {
  probeSettled = false
  clearRetry()
}

// a sign-in changes the answer: a check already settled as "signed out" (the
// login page itself asks, to send signed-in visitors away) must not be reused
// by the area the user lands on next
export function invalidateSessionProbe(): void {
  resetSessionProbe()
}

function clearRetry(): void {
  if (retryTimer) clearTimeout(retryTimer)
  retryTimer = null
  retryAttempts = 0
}

// 429/5xx with nobody known yet: keep waiting and ask again, backing off so the
// retries do not feed the limit that caused the failure
function scheduleRetry(refetch: () => Promise<void>): void {
  if (retryTimer) return
  const delay = Math.min(RETRY_BASE_MS * 2 ** retryAttempts, RETRY_MAX_MS)
  retryTimer = setTimeout(() => {
    retryTimer = null
    if (activeHooks === 0) {
      retryAttempts = 0
      return
    }
    retryAttempts += 1
    void refetch().catch(() => undefined)
  }, delay)
}

// hook unificado para consumidores de ui (nav, guards, telas). sempre invoca
// authClient.useSession para respeitar as regras de hooks; no modo mocks o
// resultado é ignorado em favor do localStorage.
//
// força uma checagem antes de decidir "não autenticado".
// sem isso o guard pode ver null por um instante no primeiro login e redirecionar.
// falha da checagem (429, 5xx, rede) não é sessão ausente: o usuário conhecido
// é mantido e, sem usuário conhecido, o estado fica pendente e tenta de novo.
export function useAuthSession(): AuthSessionState {
  const live = authClient.useSession()
  const { refetch } = live
  const [renderedState] = useState(() => authClient.$store.atoms.session.get())
  const [initialProbeDone, setInitialProbeDone] = useState(
    env.VITE_USE_MOCKS || probeSettled,
  )

  useEffect(() => {
    if (env.VITE_USE_MOCKS) return
    let active = true
    activeHooks += 1
    if (settledResetTimer) clearTimeout(settledResetTimer)
    if (!probeSettled) {
      void probeSession(renderedState).then(() => {
        if (active) setInitialProbeDone(true)
      })
    }
    return () => {
      active = false
      activeHooks -= 1
      if (activeHooks === 0) scheduleSettledReset()
    }
  }, [renderedState])

  const user = live.data?.user
  const status = getSessionStatus({ hasUser: Boolean(user), error: live.error })
  const mustRetry = !env.VITE_USE_MOCKS && status === 'unknown'
  const settledOut =
    !env.VITE_USE_MOCKS && status === 'signed-out' && !live.isPending

  useEffect(() => {
    if (mustRetry) scheduleRetry(refetch)
    else if (status === 'authenticated' || settledOut) clearRetry()
  }, [mustRetry, settledOut, status, refetch, live.error])

  return useMemo<AuthSessionState>(() => {
    if (env.VITE_USE_MOCKS) {
      const mock = getMockSession()
      return {
        data: mock
          ? {
              user: {
                id: String(mock.id),
                name: mock.name,
                email: mock.email,
                image: mock.image,
              },
            }
          : null,
        isPending: false,
      }
    }

    return {
      data: user
        ? {
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              image: user.image,
            },
          }
        : null,
      // "could not tell" with no known user is not "signed out": stay pending
      isPending: live.isPending || !initialProbeDone || status === 'unknown',
    }
  }, [user, live.isPending, initialProbeDone, status])
}

// logout unificado: limpa localStorage (mocks) ou dispara sign-out (real).
// também limpa o cache do react-query e a preferência de "lembrar de mim".
export async function signOut(): Promise<void> {
  signingOut = true
  resetSessionProbe()
  if (env.VITE_USE_MOCKS) {
    clearMockSession()
  } else {
    await authClient.signOut()
  }
  clearRememberMe()
  queryClient.clear()
}

// the one place that ends a session on purpose: every "Sair" (profile page,
// header menu, side nav) calls this instead of repeating signOut + redirect
export function useSignOut(): () => Promise<void> {
  const navigate = useNavigate()
  return useCallback(async () => {
    await signOut()
    navigate(SESSION_LOGGED_OUT_PATH, { replace: true })
  }, [navigate])
}

const SESSION_EXPIRED_PATH = '/sign-in?reason=session-expired'
const SESSION_LOGGED_OUT_PATH = '/sign-in?reason=logout'

// distingue o "sair" voluntário da sessão que sumiu sozinha
let signingOut = false
let expiring = false

// vários 401 simultâneos chegam aqui: só o primeiro age. a recarga completa zera
// o cache em memória; o sign-out garante que o cookie não ressuscite a sessão.
// durante o logout voluntário, um 401 tardio é esperado e não é expiração.
export function expireSession(): void {
  if (expiring || signingOut) return
  expiring = true
  resetSessionProbe()
  void authClient.signOut().finally(() => {
    window.location.assign(SESSION_EXPIRED_PATH)
  })
}

// guard das áreas autenticadas: sessão ausente volta para o login, avisando que
// expirou salvo quando o usuário pediu para sair. só chega aqui o que é ausência
// confirmada (200 sem usuário ou 401): falha transitória fica pendente.
export function useSessionGuard(): AuthSessionState {
  const state = useAuthSession()
  const navigate = useNavigate()
  const location = useLocation()
  const hadSession = useRef(false)
  const redirecting = useRef(false)

  useEffect(() => {
    signingOut = false
  }, [])

  useEffect(() => {
    if (state.data) {
      hadSession.current = true
      redirecting.current = false
      return
    }

    if (state.isPending || redirecting.current) return

    // mock mode keeps the old rule: no warning for a visit that never had a
    // session. in real mode the cookie is invisible, so a confirmed "no
    // session" is reported as expired
    const expired = !signingOut && (!env.VITE_USE_MOCKS || hadSession.current)

    redirecting.current = true

    navigate(expired ? SESSION_EXPIRED_PATH : '/sign-in', {
      replace: true,
      state: {
        from: {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
      },
    })
  }, [
    state.data,
    state.isPending,
    navigate,
    location.pathname,
    location.search,
    location.hash,
  ])

  return state
}
