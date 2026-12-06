import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

import { Ilustracao, type IlustracaoNome } from '@/components/ilustracao'
import { TechnicalLabel } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'

// the states every inspector tab shares. an empty tab says where its data
// comes from, so "nothing here" is never mistaken for "something broke".
export function InspectorEmpty({
  ilustracao,
  title,
  origin,
  children,
}: {
  ilustracao: IlustracaoNome
  title: string
  /** where this data is born, in a sentence */
  origin: string
  children?: ReactNode
}) {
  return (
    <div
      data-slot="inspector-empty"
      className="border-border flex flex-col items-center gap-3 rounded-lg border border-dashed p-5 text-center"
    >
      <Ilustracao nome={ilustracao} className="-my-2 w-36" />
      <p className="text-foreground text-sm font-semibold">{title}</p>
      <p className="text-muted-foreground max-w-xs text-sm text-pretty">
        <TechnicalLabel className="mr-1.5 align-middle">Origem</TechnicalLabel>
        {origin}
      </p>
      {children}
    </div>
  )
}

export function InspectorLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          aria-hidden="true"
          className="border-border flex items-center gap-3 border-b py-3"
        >
          <Skeleton className="size-9 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

// error next to the control that failed, not a page-wide state
export function InspectorError({
  title,
  error,
  onRetry,
  isRetrying,
}: {
  title: string
  error: unknown
  onRetry: () => void
  isRetrying: boolean
}) {
  const forbidden = isForbiddenError(error)
  return (
    <div
      role="alert"
      className="border-danger/50 flex flex-col gap-2 rounded-lg border p-4"
    >
      <p className="text-foreground text-sm font-semibold">{title}</p>
      <p className="text-muted-foreground text-sm">
        {forbidden
          ? 'Você não tem permissão para ver este dado desta quadra.'
          : getApiErrorMessage(
              error,
              'Confira se a API está no ar e tente novamente.',
            )}
      </p>
      {forbidden ? null : (
        <Button
          variant="brandOutline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          className="self-start"
        >
          <RefreshCw className={isRetrying ? 'animate-spin' : undefined} />
          Tentar novamente
        </Button>
      )}
    </div>
  )
}

export function InspectorPager({
  page,
  totalPages,
  onPageChange,
  disabled,
}: {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  disabled?: boolean
}) {
  if (totalPages <= 1) return null
  return (
    <nav
      aria-label="Paginação"
      className="mt-3 flex items-center justify-between gap-3"
    >
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft />
        Anterior
      </Button>
      <span className="text-muted-foreground text-sm tabular-nums">
        {page} de {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={disabled || page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Próxima
        <ChevronRight />
      </Button>
    </nav>
  )
}
