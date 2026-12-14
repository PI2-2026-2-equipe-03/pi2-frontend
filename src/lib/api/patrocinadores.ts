import { env } from '@/env'
import * as mocks from '@/lib/api/mocks/patrocinadores'
import { customInstance } from '@/lib/api/mutator/axios-instance'

// backend usa "sponsors" com campos em inglês; o domínio é pt e o mapper
// traduz (toPatrocinador)
export type PatrocinadorDto = {
  id: string
  name: string
  imageUrl: string | null
  // seconds on screen
  duration: number
  // the backend casts NUMERIC to float8, so this is a number, not a string
  value: number
  // 0 < scale <= 1, two decimals; how big the logo is drawn on the replay
  scale: number
  courtIds: string[]
}

export type CreatePatrocinadorBody = {
  name: string
  imageUrl?: string | null
  duration: number
  value: number
  scale?: number
  courtIds?: string[]
}

export type UpdatePatrocinadorBody = Partial<CreatePatrocinadorBody>

type ListPatrocinadoresResponse = {
  data: PatrocinadorDto[]
}

export function listPatrocinadores() {
  if (env.VITE_USE_MOCKS) return mocks.listPatrocinadores()
  return customInstance<ListPatrocinadoresResponse>({
    url: '/sponsors',
    method: 'GET',
  })
}

export function createPatrocinador(body: CreatePatrocinadorBody) {
  if (env.VITE_USE_MOCKS) return mocks.createPatrocinador(body)
  return customInstance<{ data: PatrocinadorDto }>({
    url: '/sponsors',
    method: 'POST',
    data: body,
  })
}

export function updatePatrocinador(id: string, body: UpdatePatrocinadorBody) {
  if (env.VITE_USE_MOCKS) return mocks.updatePatrocinador(id, body)
  return customInstance<{ data: PatrocinadorDto }>({
    url: `/sponsors/${id}`,
    method: 'PATCH',
    data: body,
  })
}

export function deletePatrocinador(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deletePatrocinador(id)
  return customInstance<{ message: string }>({
    url: `/sponsors/${id}`,
    method: 'DELETE',
  })
}
