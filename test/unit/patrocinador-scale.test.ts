import { describe, expect, test } from 'vitest'

import {
  EMPTY_PATROCINADOR_FORM,
  patrocinadorCreateSchema,
  patrocinadorEditSchema,
  roundScale,
  toCreatePatrocinadorBody,
  toUpdatePatrocinadorBody,
} from '@/lib/schemas/patrocinador-schema'

const SEED_ID = '40000000-0000-0000-0000-000000000001'

const valid = {
  ...EMPTY_PATROCINADOR_FORM,
  name: 'Posto do Zé',
  imageUrl: '/uploads/logo.png',
  courtIds: [SEED_ID],
}

describe('escala do patrocinador', () => {
  test('o formulário vazio começa em 60%', () => {
    expect(EMPTY_PATROCINADOR_FORM.scale).toBe(0.6)
  })

  test.each([0.25, 0.65, 0.75, 1])('aceita %s', (scale) => {
    expect(
      patrocinadorCreateSchema.safeParse({ ...valid, scale }).success,
    ).toBe(true)
  })

  test.each([0, 0.1, 1.01, 0.755])('rejeita %s', (scale) => {
    expect(
      patrocinadorCreateSchema.safeParse({ ...valid, scale }).success,
    ).toBe(false)
  })

  test('a edição aceita omitir a escala', () => {
    expect(patrocinadorEditSchema.safeParse({}).success).toBe(true)
  })

  test('arredonda a 2 casas, sem ruído de ponto flutuante', () => {
    expect(roundScale(0.65000000000000002)).toBe(0.65)
    expect(roundScale(0.1 + 0.2)).toBe(0.3)
  })

  test('o cadastro envia a escala', () => {
    expect(toCreatePatrocinadorBody({ ...valid, scale: 0.6 }).scale).toBe(0.6)
  })

  test('a edição só envia a escala quando ela mudou', () => {
    const initial = { ...valid, scale: 0.5 }
    expect(toUpdatePatrocinadorBody({ scale: 0.5 }, initial)).toEqual({})
    expect(toUpdatePatrocinadorBody({ scale: 0.8 }, initial)).toEqual({
      scale: 0.8,
    })
  })
})
