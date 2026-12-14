import { describe, expect, test } from 'vitest'

import { arenaSchema } from '@/lib/schemas/arena-schema'
import {
  patrocinadorCreateSchema,
  patrocinadorEditSchema,
} from '@/lib/schemas/patrocinador-schema'

// formato dos ids do seed: sem os dígitos de versão e variante da RFC
const SEED_ID = '40000000-0000-0000-0000-000000000001'

const fields = [
  ['cadastro de patrocinador', patrocinadorCreateSchema.shape.courtIds],
  ['edição de patrocinador', patrocinadorEditSchema.shape.courtIds],
] as const

describe.each(fields)('quadras no %s', (_, courtIds) => {
  test('aceita o id do seed', () => {
    expect(courtIds.safeParse([SEED_ID]).success).toBe(true)
  })

  test('rejeita o que não é guid', () => {
    expect(courtIds.safeParse(['quadra-1']).success).toBe(false)
  })
})

describe('gestor no formulário de arena', () => {
  const { clienteId } = arenaSchema.shape

  test('aceita o id do seed', () => {
    expect(clienteId.safeParse(SEED_ID).success).toBe(true)
  })

  test('rejeita o que não é guid', () => {
    expect(clienteId.safeParse('gestor-1').success).toBe(false)
  })
})
