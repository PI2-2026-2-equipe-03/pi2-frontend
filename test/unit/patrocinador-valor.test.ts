import { describe, expect, it } from 'vitest'

import {
  formatMoneyInput,
  parseMoneyInput,
  patrocinadorCreateSchema,
  patrocinadorEditSchema,
  toCreatePatrocinadorBody,
} from '@/lib/schemas/patrocinador-schema'

const base = {
  name: 'Posto do Zé',
  imageUrl: 'https://cdn.exemplo/logo.webp',
  duration: 10,
  scale: 0.6,
  courtIds: ['00000000-0000-4000-8000-000000000001'],
}

describe('valor do patrocinador', () => {
  it.each([
    ['1.500', 1500],
    ['1.500.000', 1500000],
    ['15.000', 15000],
    ['1.5', 1.5],
    ['10.50', 10.5],
  ])('lê %s como %s (ponto sem vírgula)', (typed, expected) => {
    expect(parseMoneyInput(typed)).toBe(expected)
  })

  it.each(['1500,50', '1500.50', ' 1.500,50 ', 'R$ 1500,50'])(
    'lê %j como 1500.5',
    (typed) => {
      expect(parseMoneyInput(typed)).toBe(1500.5)
      const parsed = patrocinadorCreateSchema.parse({ ...base, value: typed })
      expect(toCreatePatrocinadorBody(parsed).value).toBe(1500.5)
    },
  )

  it('campo vazio é erro de validação, nunca 0', () => {
    for (const schema of [patrocinadorCreateSchema, patrocinadorEditSchema]) {
      for (const blank of ['', '   ']) {
        const result = schema.safeParse({ ...base, value: blank })
        expect(result.success).toBe(false)
      }
    }
  })

  it('recusa texto, negativo e mais de 2 casas', () => {
    for (const bad of ['abc', '-5', '1,505', '1500,5,0']) {
      expect(
        patrocinadorCreateSchema.safeParse({ ...base, value: bad }).success,
      ).toBe(false)
    }
  })

  it('reabre com centavos na edição', () => {
    expect(formatMoneyInput(1500.5)).toBe('1500,50')
    expect(formatMoneyInput(20)).toBe('20,00')
    expect(parseMoneyInput(formatMoneyInput(1500.5))).toBe(1500.5)
  })
})
