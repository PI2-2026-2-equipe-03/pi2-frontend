import { Search } from 'lucide-react'
import type { ReactNode } from 'react'

import { Ilustracao, type IlustracaoNome } from '@/components/ilustracao'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type NoResultsProps = {
  /** ilustração da marca; default 'busca-vazia' */
  ilustracao?: IlustracaoNome
  title?: string
  description?: string
  /** ação principal (ex.: limpar filtros) */
  action?: ReactNode
  /** ação secundária opcional */
  secondaryAction?: ReactNode
}

/**
 * NoResults: estado vazio *após* busca/filtro em lista com dados.
 * Diferente de EmptyState (primeira carga sem dados), este assume que
 * há dados na base mas o filtro atual não retorna nada.
 * Usa ilustração 'busca-vazia' por default e ações típicas de limpar busca.
 */
export function NoResults({
  ilustracao = 'busca-vazia',
  title = 'Nenhum resultado',
  description = 'Tente ajustar a busca ou os filtros.',
  action,
  secondaryAction,
}: NoResultsProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-4 rounded-2xl p-10 text-center',
        'border-border bg-card/40 border border-dashed',
      )}
      role="status"
      aria-live="polite"
    >
      <Ilustracao nome={ilustracao} className="-my-4 w-48 sm:w-56" />
      <div className="max-w-md space-y-1">
        <h2 className="text-foreground text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex w-full max-w-md flex-col items-center gap-2 sm:flex-row">
        {action}
        {secondaryAction}
      </div>
    </div>
  )
}

/**
 * Botão padrão para limpar busca/filtros — reutilizável em listas.
 */
export function ClearFiltersButton({
  onClick,
  label = 'Limpar busca e filtros',
  variant = 'brandOutline',
}: {
  onClick: () => void
  label?: string
  variant?: 'brandOutline' | 'outline' | 'ghost'
}) {
  return (
    <Button
      type="button"
      variant={variant}
      onClick={onClick}
      className="flex-1 sm:flex-none"
    >
      <Search className="mr-2 size-4" aria-hidden />
      {label}
    </Button>
  )
}
