import { z } from 'zod'

import type { DeleteReplayBody } from '@/lib/api/replays'

// backend: .trim().min(3).max(500).strict()
export const replayDeleteSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Informe o motivo da exclusão')
    .min(3, 'O motivo precisa ter pelo menos 3 caracteres')
    .max(500, 'O motivo pode ter no máximo 500 caracteres'),
})

export type ReplayDeleteInput = z.infer<typeof replayDeleteSchema>

export function toDeleteReplayBody(
  input: ReplayDeleteInput,
): DeleteReplayBody {
  return { reason: input.reason }
}
