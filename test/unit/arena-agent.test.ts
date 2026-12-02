import { describe, expect, test } from 'vitest'

import type { ArenaAgentTokenDto, ArenaDto } from '@/lib/api/arenas'
import { toArena, toArenaAgentStatus } from '@/lib/api/mappers'
import { agentTokenActions, isRevokeConfirmed } from '@/lib/arena-agent'

const agent = {
  id: 'agent-1',
  createdAt: '2026-11-20T13:00:00.000Z',
  lastContactAt: null,
}

describe('agentTokenActions', () => {
  test('arena without token only offers to issue one', () => {
    expect(agentTokenActions(null)).toEqual(['issue'])
  })

  test('arena with token offers to reissue or revoke', () => {
    expect(agentTokenActions(agent)).toEqual(['reissue', 'revoke'])
  })
})

describe('isRevokeConfirmed', () => {
  test('accepts the exact arena code', () => {
    expect(isRevokeConfirmed('ARENA-A1B2', 'ARENA-A1B2')).toBe(true)
  })

  test('forgives surrounding whitespace from a paste', () => {
    expect(isRevokeConfirmed('  ARENA-A1B2 \n', 'ARENA-A1B2')).toBe(true)
  })

  test('rejects empty, partial, other and lowercase codes', () => {
    expect(isRevokeConfirmed('', 'ARENA-A1B2')).toBe(false)
    expect(isRevokeConfirmed('ARENA-A1', 'ARENA-A1B2')).toBe(false)
    expect(isRevokeConfirmed('ARENA-C3D4', 'ARENA-A1B2')).toBe(false)
    expect(isRevokeConfirmed('arena-a1b2', 'ARENA-A1B2')).toBe(false)
  })
})

describe('arena mappers', () => {
  test('toArena carries the arena code', () => {
    const dto: ArenaDto = {
      id: 'a1',
      codigo: 'ARENA-A1B2',
      clienteId: 'c1',
      nome: 'Arena',
      cidade: 'Sobral, CE',
      endereco: 'Rua 1',
      fotoUrl: null,
    }
    expect(toArena(dto).codigo).toBe('ARENA-A1B2')
  })

  test('toArenaAgentStatus keeps a null agent as null', () => {
    const dto: ArenaAgentTokenDto = {
      id: 'a1',
      codigo: 'ARENA-A1B2',
      nome: 'Arena',
      cidade: 'Sobral, CE',
      agent: null,
    }
    expect(toArenaAgentStatus(dto)).toEqual({ ...dto, agent: null })
  })

  test('toArenaAgentStatus maps the active agent', () => {
    const dto: ArenaAgentTokenDto = {
      id: 'a1',
      codigo: 'ARENA-A1B2',
      nome: 'Arena',
      cidade: 'Sobral, CE',
      agent: { ...agent, lastContactAt: '2026-12-01T12:30:00.000Z' },
    }
    expect(toArenaAgentStatus(dto).agent).toEqual({
      id: 'agent-1',
      createdAt: '2026-11-20T13:00:00.000Z',
      lastContactAt: '2026-12-01T12:30:00.000Z',
    })
  })
})
