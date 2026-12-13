import { motion } from 'framer-motion'
import { ChevronRight, CircleSlash, MapPin, RefreshCw, X } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { BottomSheet } from '@/components/bottom-sheet'
import { CityCombobox } from '@/components/city-combobox'
import { EmptyState } from '@/components/empty-state'
import { FilterChips } from '@/components/filter-chips'
import { ListingToolbar } from '@/components/listing-toolbar'
import { MediaThumb } from '@/components/media-thumb'
import { PaginationControl } from '@/components/pagination-control'
import { QueryErrorState } from '@/components/query-error-state'
import { ReplayExpiry } from '@/components/replay-expiry'
import { ReplayThumb } from '@/components/replay-thumb'
import { SearchCombobox } from '@/components/search-combobox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { resolveMediaUrl } from '@/lib/api/mappers'
import {
  citiesFromArenas,
  useAllArenas,
  useQuadras,
  useReplays,
} from '@/lib/api/queries'
import { formatDuration } from '@/lib/dates'
import { getApiErrorMessage } from '@/lib/errors'
import { motionTokens } from '@/lib/motion'
import { usePagination } from '@/lib/pagination'
import { createArenaSuggestions } from '@/lib/search'
import type { Arena, Quadra } from '@/lib/types'
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/use-media-query'
import { cn } from '@/lib/utils'

import { QuadraCardSkeleton } from './components/quadra-card-skeleton'

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: motionTokens.durations.base,
      ease: motionTokens.ease.out,
    },
  },
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
})

const CITY_ANY = 'all'
const STATUS_ANY = 'all'
type StatusFilter = typeof STATUS_ANY | 'disponivel' | 'indisponivel'
const STATUS_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Todas' },
  { value: 'disponivel', label: 'Disponíveis' },
  { value: 'indisponivel', label: 'Indisponíveis' },
]

const RECENT_REPLAYS_LIMIT = 3

// montado só com o detalhe aberto: a request de replays sai quando o usuário
// abre a quadra. the court filter and the page size go to the api, which
// already sorts newest first.
function CourtRecentReplays({ courtId }: { courtId: Quadra['id'] }) {
  const replaysQuery = useReplays({
    courtId,
    page: 1,
    limit: RECENT_REPLAYS_LIMIT,
  })

  const replaysDaQuadra = replaysQuery.data?.items ?? []

  if (replaysQuery.isPending) {
    return (
      <ul aria-busy="true" className="-mx-1 flex gap-3 overflow-hidden px-1">
        {Array.from({ length: RECENT_REPLAYS_LIMIT }).map((_, i) => (
          <li key={i} className="w-40 shrink-0 space-y-1.5 sm:w-44">
            <Skeleton className="h-24 w-full rounded-md sm:h-[6.25rem]" />
            <Skeleton className="h-3 w-12" />
          </li>
        ))}
      </ul>
    )
  }

  if (replaysQuery.isError) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-muted-foreground text-sm">
          {getApiErrorMessage(
            replaysQuery.error,
            'Não foi possível carregar os replays desta quadra.',
          )}
        </p>
        <Button
          variant="brandOutline"
          size="sm"
          onClick={() => void replaysQuery.refetch()}
          disabled={replaysQuery.isRefetching}
          aria-busy={replaysQuery.isRefetching}
        >
          <RefreshCw
            className={cn(
              'size-4 md:size-5',
              replaysQuery.isRefetching && 'animate-spin',
            )}
          />
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (replaysDaQuadra.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Ainda não há replays gravados nesta quadra.
      </p>
    )
  }

  return (
    <ul className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
      {replaysDaQuadra.map((replay) => (
        <li key={replay.id} className="w-40 shrink-0 sm:w-44">
          <Link
            to={`/app/replays/${replay.id}`}
            aria-label={`Abrir replay de ${dateFormatter.format(new Date(replay.recordedAt))}`}
            className="focus-visible:ring-ring group block rounded-md focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <div className="relative h-24 w-full overflow-hidden rounded-md sm:h-[6.25rem]">
              {/* blurred background from the same image */}
              <ReplayThumb
                src={resolveMediaUrl(replay.arquivoUrl)}
                poster={resolveMediaUrl(replay.thumbnailUrl)}
                className="absolute inset-0 -z-10 size-full scale-110 object-cover blur-lg transition-transform duration-300 group-hover:scale-115"
              />
              {/* foreground: full frame with object-contain */}
              <ReplayThumb
                src={resolveMediaUrl(replay.arquivoUrl)}
                poster={resolveMediaUrl(replay.thumbnailUrl)}
                className="size-full object-contain transition-transform duration-300 group-hover:scale-105"
              />
              <span className="bg-background/90 text-foreground absolute right-1.5 bottom-1.5 rounded-md px-1.5 py-0.5 text-[10px] tabular-nums backdrop-blur">
                {formatDuration(replay.duration)}
              </span>
              <div className="absolute top-1.5 left-1.5">
                <ReplayExpiry expiresAt={replay.expiresAt} withIcon={false} />
              </div>
            </div>
            <p className="text-muted-foreground group-hover:text-foreground mt-1.5 text-xs transition-colors">
              {dateFormatter.format(new Date(replay.recordedAt))}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  )
}

// isDesktop vem da página: um matchMedia por card dava 12 listeners para o
// mesmo booleano numa grade de 12 quadras
function QuadraCard({
  quadra,
  arena,
  isDesktop,
}: {
  quadra: Quadra
  arena: Arena | undefined
  isDesktop: boolean
}) {
  const [open, setOpen] = useState(false)

  // a quadra agora tem foto própria; prioriza a dela, cai na da arena, depois placeholder.
  const cover = quadra.fotoUrl ?? arena?.fotoUrl ?? null

  const trigger = (
    <Card
      role="button"
      tabIndex={0}
      // the trigger is a div with role=button, so enter and space need the
      // wiring a native <button> would get for free
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        event.currentTarget.click()
      }}
      className="group border-border/60 shadow-card hover:border-tg-brand-blue/40 hover:shadow-card-hover focus-visible:ring-ring/70 cursor-pointer overflow-hidden rounded-2xl py-0 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:outline-none"
    >
      <div className="relative h-28 overflow-hidden">
        <MediaThumb
          src={cover}
          alt={`Foto da ${quadra.nome}`}
          kind="quadra"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {/* vinheta só faz sentido sobre foto; no placeholder vira borrão sujo */}
        {cover ? (
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        ) : null}
        <Badge
          variant={quadra.disponivel ? 'success' : 'secondary'}
          className="absolute top-2 right-2 backdrop-blur"
        >
          {quadra.disponivel ? 'Disponível' : 'Indisponível'}
        </Badge>
      </div>
      <div className="space-y-1.5 p-4">
        <p className="text-foreground group-hover:text-tg-brand-text font-semibold tracking-tight transition-colors">
          {quadra.nome}
        </p>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {arena?.nome ?? 'Arena desconhecida'}
        </p>
      </div>
    </Card>
  )

  const replaysLink = (
    <Link to={`/app/replays?court=${quadra.id}`}>
      Ver todos os replays desta quadra
    </Link>
  )

  // no celular o painel nasce ancorado embaixo, ao alcance do polegar; no
  // desktop o diálogo centralizado continua sendo a leitura certa
  if (!isDesktop) {
    return (
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        trigger={trigger}
        title={quadra.nome}
        description={
          arena ? (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              {arena.nome} · {arena.cidade}
            </span>
          ) : (
            'Arena desconhecida'
          )
        }
        titleAside={
          <Badge variant={quadra.disponivel ? 'success' : 'secondary'}>
            {quadra.disponivel ? 'Disponível' : 'Indisponível'}
          </Badge>
        }
        footer={
          <Button
            asChild
            variant="brand"
            className="min-h-touch-comfortable w-full"
          >
            {replaysLink}
          </Button>
        }
      >
        <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl">
          <MediaThumb
            src={cover}
            alt={`Foto da ${quadra.nome}`}
            kind="quadra"
            className="size-full object-cover"
          />
        </div>

        <div>
          <p className="text-foreground mb-2 text-sm font-semibold">
            Últimos replays
          </p>
          <CourtRecentReplays courtId={quadra.id} />
        </div>
      </BottomSheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="flex max-h-[85svh] flex-col gap-0 overflow-hidden rounded-xl border-0 p-0 shadow-2xl sm:max-w-xl"
      >
        {/* hero: imagem como capa com título sobreposto */}
        <div className="relative h-48 w-full shrink-0 overflow-hidden md:h-56">
          <MediaThumb
            src={cover}
            alt={`Foto da ${quadra.nome}`}
            kind="quadra"
            className="size-full object-cover"
          />
          {/* gradient overlay para contraste do texto */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20" />

          {/* status pill no canto superior esquerdo */}
          <span
            className={cn(
              'absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur',
              quadra.disponivel
                ? 'bg-success text-success-foreground'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {quadra.disponivel ? (
              'Disponível'
            ) : (
              <>
                <CircleSlash className="size-3 shrink-0" aria-hidden="true" />
                Indisponível
              </>
            )}
          </span>

          {/* this dialog only exists at >= 48rem, so `dense` here is purely a
              pointer question: a touch tablet kept getting a 36px close box */}
          <DialogClose
            aria-label="Fechar"
            className="size-touch-min dense:size-9 absolute top-3 right-3 inline-flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
          >
            <X className="size-5" />
          </DialogClose>

          {/* título sobreposto na parte inferior da imagem */}
          <div className="absolute right-5 bottom-4 left-5 space-y-0.5 text-white">
            <p className="text-xs font-medium tracking-wide text-white uppercase">
              {arena?.nome ?? 'Arena desconhecida'}
            </p>
            <DialogTitle className="text-2xl leading-tight font-bold tracking-tight drop-shadow-sm md:text-3xl">
              {quadra.nome}
            </DialogTitle>
            {arena ? (
              <DialogDescription className="flex items-center gap-1 text-sm text-white/85">
                <MapPin className="size-3.5 shrink-0" aria-hidden />
                {arena.cidade}
              </DialogDescription>
            ) : null}
          </div>
        </div>

        {/* zona 3: conteúdo com scroll */}
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-5 sm:p-6">
          <div>
            <p className="text-foreground mb-2 text-sm font-semibold">
              Últimos replays
            </p>
            <CourtRecentReplays courtId={quadra.id} />
          </div>

          <Button
            asChild
            variant="brand"
            className="w-full sm:w-auto sm:self-start"
          >
            {replaysLink}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function isStatusFilter(value: string): value is StatusFilter {
  return value === 'all' || value === 'disponivel' || value === 'indisponivel'
}

export function Quadras() {
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const [arenaId, setArenaId] = useQueryState('arena', { defaultValue: '' })
  const [cidade, setCidade] = useQueryState('city', { defaultValue: CITY_ANY })
  const [status, setStatus] = useQueryState<StatusFilter>('status', {
    defaultValue: STATUS_ANY,
    parse: (value) => (isStatusFilter(value) ? value : STATUS_ANY),
  })
  const [arenaQ, setArenaQ] = useQueryState('q', { defaultValue: '' })
  const [from, setFrom] = useQueryState('from', { defaultValue: '' })

  const arenasQuery = useAllArenas()
  const quadrasQuery = useQuadras()

  const arenas = useMemo(() => arenasQuery.data ?? [], [arenasQuery.data])
  const quadras = useMemo(() => quadrasQuery.data ?? [], [quadrasQuery.data])

  const arenaById = useMemo(() => {
    const map = new Map<string, Arena>()
    for (const arena of arenas) map.set(arena.id, arena)
    return map
  }, [arenas])

  const isLoading = arenasQuery.isPending || quadrasQuery.isPending
  const isError = arenasQuery.isError || quadrasQuery.isError

  const arenaSelecionada = useMemo(
    () => (arenaId ? arenaById.get(arenaId) : undefined),
    [arenaId, arenaById],
  )

  const cityOptions = useMemo(() => citiesFromArenas(arenas), [arenas])

  const fetchSuggestions = useMemo(
    () => createArenaSuggestions(arenas),
    [arenas],
  )

  const quadrasFiltradas = useMemo(() => {
    return quadras.filter((quadra) => {
      const arena = arenaById.get(quadra.arenaId)
      if (!arena) return false
      const passaArena = !arenaId || quadra.arenaId === arenaId
      const passaCidade = cidade === CITY_ANY || arena.cidade === cidade
      const passaStatus =
        status === STATUS_ANY ||
        (status === 'disponivel' && quadra.disponivel) ||
        (status === 'indisponivel' && !quadra.disponivel)
      return passaArena && passaCidade && passaStatus
    })
  }, [arenaById, arenaId, cidade, quadras, status])

  const pagination = usePagination({
    items: quadrasFiltradas,
    pageParam: 'page',
  })

  // refaz só o que falhou: a outra query já está em cache
  function retry() {
    if (arenasQuery.isError) void arenasQuery.refetch()
    if (quadrasQuery.isError) void quadrasQuery.refetch()
  }

  function resetPage() {
    pagination.setPage(1)
  }

  const hasActiveFilters =
    Boolean(arenaId) ||
    cidade !== CITY_ANY ||
    status !== STATUS_ANY ||
    Boolean(arenaQ)

  // breadcrumb aparece apenas enquanto a navegação for 100% deep-link via card de arena.
  // qualquer interação com os filtros marca o estado como "manual" e esconde o breadcrumb.
  const isDeepLinked = Boolean(arenaId) && from === 'arena'

  function markManual() {
    if (from) setFrom(null)
  }

  function clearFilters() {
    setArenaId(null)
    setCidade(null)
    setStatus(null)
    setArenaQ(null)
    setFrom(null)
    resetPage()
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        {isDeepLinked && arenaSelecionada ? (
          <nav
            aria-label="breadcrumb"
            className="text-muted-foreground flex items-center gap-1 text-sm"
          >
            <Link to="/app" className="hover:text-foreground">
              Início
            </Link>
            <ChevronRight className="size-3.5" />
            <Link to="/app/arenas" className="hover:text-foreground">
              Arenas
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-foreground font-medium">
              {arenaSelecionada.nome}
            </span>
          </nav>
        ) : null}

        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-tg-brand-text text-[clamp(1.5rem,3vw,2rem)] font-bold">
              {isDeepLinked && arenaSelecionada
                ? `Quadras de ${arenaSelecionada.nome}`
                : 'Quadras'}
            </h1>
            {isDeepLinked && arenaSelecionada ? (
              <p className="text-muted-foreground flex items-center gap-1 text-sm">
                <MapPin className="size-3.5" />
                {arenaSelecionada.cidade}
              </p>
            ) : (
              <p className="text-tg-brand-text font-medium">
                Escolha uma quadra para ver seus replays.
              </p>
            )}
          </div>
          {hasActiveFilters ? (
            <Button variant="brandOutline" size="sm" onClick={clearFilters}>
              <X className="size-4" />
              Limpar filtros
            </Button>
          ) : null}
        </div>
      </header>

      <ListingToolbar
        activeCount={
          (arenaId ? 1 : 0) +
          (cidade !== CITY_ANY ? 1 : 0) +
          (status !== STATUS_ANY ? 1 : 0)
        }
        onClearAll={clearFilters}
        search={
          <SearchCombobox
            value={arenaQ || arenaSelecionada?.nome || ''}
            onValueChange={(value) => {
              setArenaQ(value || null)
              if (!value) {
                setArenaId(null)
                resetPage()
              }
              markManual()
            }}
            onSelect={(suggestion) => {
              if (suggestion.payload.kind === 'arena') {
                setArenaId(String(suggestion.payload.value))
                setArenaQ(suggestion.label)
                markManual()
                resetPage()
              }
            }}
            fetchSuggestions={fetchSuggestions}
            placeholder="Filtrar por arena ou cidade…"
            emptyMessage="Nenhuma arena."
          />
        }
        filters={[
          {
            id: 'cidade',
            label: 'Cidade',
            active: cidade !== CITY_ANY,
            control: (
              <CityCombobox
                value={cidade}
                onValueChange={(v) => {
                  setCidade(v === CITY_ANY ? null : v)
                  markManual()
                  resetPage()
                }}
                cities={cityOptions}
                anyValue={CITY_ANY}
              />
            ),
          },
          {
            id: 'status',
            label: 'Status',
            active: status !== STATUS_ANY,
            position: 'trailing',
            control: (
              <FilterChips
                ariaLabel="Status da quadra"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(next) => {
                  setStatus(next === STATUS_ANY ? null : next)
                  markManual()
                  resetPage()
                }}
              />
            ),
          },
        ]}
      />

      {isLoading ? (
        <ul
          aria-busy="true"
          aria-live="polite"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <li key={i}>
              <QuadraCardSkeleton />
            </li>
          ))}
        </ul>
      ) : isError ? (
        <QueryErrorState
          title="Não foi possível carregar as quadras"
          error={arenasQuery.error ?? quadrasQuery.error}
          onRetry={retry}
          isRetrying={arenasQuery.isRefetching || quadrasQuery.isRefetching}
        />
      ) : quadrasFiltradas.length === 0 ? (
        <EmptyState
          ilustracao={hasActiveFilters ? 'busca-vazia' : 'sem-quadras'}
          title="Nenhuma quadra encontrada"
          description={
            hasActiveFilters
              ? 'Ajuste os filtros ou limpe para ver todas as quadras.'
              : 'Ainda não há quadras cadastradas. Veja as arenas parceiras e volte em breve.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="brandOutline" onClick={clearFilters}>
                Limpar filtros
              </Button>
            ) : (
              <Button asChild variant="brandOutline">
                <Link to="/app/arenas">Voltar às arenas</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <motion.ul
            key={pagination.page}
            variants={listVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {pagination.pageItems.map((quadra) => (
              <motion.li key={quadra.id} variants={itemVariants}>
                <QuadraCard
                  quadra={quadra}
                  arena={arenaById.get(quadra.arenaId)}
                  isDesktop={isDesktop}
                />
              </motion.li>
            ))}
          </motion.ul>
          <PaginationControl
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
          />
        </>
      )}
    </div>
  )
}
