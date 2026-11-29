import { z } from 'zod'

// two messages on purpose: an empty field is told what to type, a filled one is
// told what a valid address looks like. z.email alone said "E-mail inválido"
// to both
export function emailField(emptyMessage: string) {
  return z
    .string()
    .min(1, emptyMessage)
    .pipe(
      z.email('Confira o e-mail: ele precisa ter o formato nome@dominio.com'),
    )
}
