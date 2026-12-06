import { Trash2 } from 'lucide-react'
import { useState } from 'react'

import { RowIndex, TechnicalLabel } from '@/components/technical-label'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Id, PatrocinadorView, Quadra } from '@/lib/types'

import { currencyFormat } from './inspector-format'
import { linkedCourts } from './sponsor-inventory-model'
import { SponsorLogo } from './sponsor-logo'

// every court stays reachable: the first few show, the rest sit behind a
// button that says how many are folded
const VISIBLE_COURTS = 3

export const SPONSOR_ROW_GRID =
  'lg:grid-cols-[auto_auto_minmax(0,1fr)_5rem_8rem_minmax(0,1.4fr)_auto]'

function LinkedCourtsList({
  courtIds,
  courts,
}: {
  courtIds: readonly Id[]
  courts: ReadonlyMap<Id, Quadra>
}) {
  const [expanded, setExpanded] = useState(false)
  const { known, unknown } = linkedCourts(courtIds, courts)

  if (courtIds.length === 0) {
    return <span className="text-muted-foreground text-sm">Nenhuma</span>
  }
  const shown = expanded ? known : known.slice(0, VISIBLE_COURTS)
  const folded = known.length - shown.length

  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      {shown.map((court) => (
        // keyed by id: court names repeat between arenas ("Quadra 01")
        <li key={court.id}>
          <Badge variant="outline">{court.nome}</Badge>
        </li>
      ))}
      {unknown > 0 ? (
        <li className="text-muted-foreground text-sm">
          {known.length === 0
            ? `${unknown} ${unknown === 1 ? 'quadra' : 'quadras'}`
            : `+${unknown} sem nome`}
        </li>
      ) : null}
      {known.length > VISIBLE_COURTS ? (
        <li>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="text-tg-brand-text dark:text-foreground"
          >
            {expanded ? 'Mostrar menos' : `+${folded} quadras`}
          </Button>
        </li>
      ) : null}
    </ul>
  )
}

type SponsorListItemProps = {
  sponsor: PatrocinadorView
  courts: ReadonlyMap<Id, Quadra>
  /** position in the visible list. presentation only: it is not a key */
  index: number
  onDelete: (sponsor: PatrocinadorView) => void
}

// one markup for both layouts: a card below lg, a ruled row from lg. the
// duration is the seal's time on the replay (max 30 s), not a contract term
export function SponsorListItem({
  sponsor,
  courts,
  index,
  onDelete,
}: SponsorListItemProps) {
  const label = `Excluir ${sponsor.nome}`
  return (
    <li
      data-slot="sponsor-list-item"
      className={`border-border bg-card lg:hover:bg-accent/40 grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 rounded-lg border p-4 motion-reduce:transition-none lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:py-3 lg:pr-2 lg:pl-3 lg:transition-colors ${SPONSOR_ROW_GRID}`}
    >
      <RowIndex value={index} className="w-5 text-right" />
      <SponsorLogo
        nome={sponsor.nome}
        fotoUrl={sponsor.fotoUrl}
        className="size-12"
      />
      <p className="text-foreground min-w-0 text-base font-semibold break-words">
        {sponsor.nome}
      </p>
      <dl className="col-span-4 grid grid-cols-2 gap-3 lg:contents">
        <div className="lg:text-right">
          <dt className="lg:sr-only">
            <TechnicalLabel>Selo no replay</TechnicalLabel>
          </dt>
          <dd className="font-geologica text-foreground text-lg font-bold tabular-nums">
            {sponsor.duracao}
            <span className="text-muted-foreground font-sans text-sm font-medium">
              {' '}
              s
            </span>
          </dd>
        </div>
        <div className="lg:text-right">
          <dt className="lg:sr-only">
            <TechnicalLabel>Valor</TechnicalLabel>
          </dt>
          <dd className="text-foreground text-base font-medium tabular-nums">
            {currencyFormat.format(sponsor.valor)}
          </dd>
        </div>
      </dl>
      <div className="col-span-4 lg:col-span-1">
        <TechnicalLabel className="mb-1.5 block lg:sr-only">
          Quadras vinculadas
        </TechnicalLabel>
        <LinkedCourtsList courtIds={sponsor.quadraIds} courts={courts} />
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        onClick={() => onDelete(sponsor)}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive col-start-4 row-start-1 lg:col-start-auto lg:row-start-auto"
      >
        <Trash2 />
      </Button>
    </li>
  )
}
