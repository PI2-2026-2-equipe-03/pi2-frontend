import type { ArenaAgent, UserRole } from '@/lib/types'

export type AgentTokenAction = 'issue' | 'reissue' | 'revoke'

// sem token: só gerar. com token: gerar outro (substitui) ou excluir o atual
export function agentTokenActions(
  agent: ArenaAgent | null,
): readonly AgentTokenAction[] {
  return agent ? ['reissue', 'revoke'] : ['issue']
}

// typing the arena code is the friction that keeps a misclick from stopping a
// recording agent. case-sensitive on purpose: the code is shown in caps and the
// user has to read it; only the surrounding whitespace of a paste is forgiven
export function isRevokeConfirmed(typed: string, arenaCode: string): boolean {
  return typed.trim() === arenaCode
}

// the agent token routes are ADM-only in the backend
export function canManageAgentTokens(role: UserRole | undefined): boolean {
  return role === 'ADM'
}

// POST /arenas: a CLI is identified by the session, an ADM has to send the
// clienteId of a manager and no route lists managers (pi2-backend#81)
export function canCreateArena(role: UserRole | undefined): boolean {
  return role === 'CLI'
}

export const ADMIN_ARENA_CREATE_BLOCKER_URL =
  'https://github.com/PI2-2026-2-equipe-03/pi2-backend/issues/81'
