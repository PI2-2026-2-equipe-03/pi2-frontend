import type { ArenaAgent } from '@/lib/types'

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
