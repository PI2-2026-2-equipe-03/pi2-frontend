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
  courtIds: string[]
}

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

export function deletePatrocinador(id: string) {
  if (env.VITE_USE_MOCKS) return mocks.deletePatrocinador(id)
  return customInstance<{ message: string }>({
    url: `/sponsors/${id}`,
    method: 'DELETE',
  })
}
