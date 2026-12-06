import { Link } from 'react-router-dom'

import { usePatrocinadoresByCourt } from '@/lib/api/queries'

import { currencyFormat } from './inspector-format'
import {
  InspectorEmpty,
  InspectorError,
  InspectorLoading,
} from './inspector-state'
import { SponsorLogo } from './sponsor-logo'

// /sponsors answers with the whole collection and the court filter runs in
// the select(), so changing court here costs no request
export function InspectorSponsors({ courtId }: { courtId: string }) {
  const query = usePatrocinadoresByCourt(courtId)

  if (query.isPending) return <InspectorLoading />
  if (query.isError) {
    return (
      <InspectorError
        title="Não foi possível carregar as marcas"
        error={query.error}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    )
  }

  if (query.data.length === 0) {
    return (
      <InspectorEmpty
        ilustracao="sem-patrocinadores"
        title="Nenhuma marca vinculada a esta quadra"
        origin="o vínculo é feito no cadastro do patrocinador, escolhendo as quadras em que ele aparece."
      >
        <Link
          to="/admin/patrocinadores"
          className="text-tg-brand-text text-sm font-medium underline underline-offset-4"
        >
          Ir para patrocinadores
        </Link>
      </InspectorEmpty>
    )
  }

  return (
    <ul>
      {query.data.map((sponsor) => (
        <li
          key={sponsor.id}
          className="border-border flex items-center gap-3 border-b py-3"
        >
          <SponsorLogo nome={sponsor.nome} fotoUrl={sponsor.fotoUrl} />
          <div className="min-w-0">
            <p className="text-foreground truncate text-sm font-medium">
              {sponsor.nome}
            </p>
            <p className="text-muted-foreground text-sm tabular-nums">
              {sponsor.duracao}s · {currencyFormat.format(sponsor.valor)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
