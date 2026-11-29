import { motion } from 'framer-motion'
import { useQueryState } from 'nuqs'
import { useMemo } from 'react'

import { CityCombobox } from '@/components/city-combobox'
import { EmptyState } from '@/components/empty-state'
import { ListingToolbar } from '@/components/listing-toolbar'
import { PaginationControl } from '@/components/pagination-control'
import { QueryErrorState } from '@/components/query-error-state'
import { SearchCombobox } from '@/components/search-combobox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  citiesFromArenas,
  useAllArenas,
  useArenas,
  useQuadras,
} from '@/lib/api/queries'
import { motionTokens } from '@/lib/motion'
import {
  DEFAULT_PAGE_SIZE,
  usePagination,
  useRequestedPage,
} from '@/lib/pagination'
import { createArenaSuggestions } from '@/lib/search'

import { ArenaCard } from './components/arena-card'
import { ArenaCardSkeleton } from './components/arena-card-skeleton'

const CITY_ANY = 'all'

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

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function Arenas() {
  const [q, setQ] = useQueryState('q', { defaultValue: '' })
  const [cidade, setCidade] = useQueryState('cidade', {
    defaultValue: CITY_ANY,
  })

  // every arena: city options, search suggestions and the text search below
  // all need the whole set (see listAllArenas)
  const allArenasQuery = useAllArenas()
  const quadrasQuery = useQuadras()

  const arenas = useMemo(() => allArenasQuery.data ?? [], [allArenasQuery.data])
  const quadras = useMemo(() => quadrasQuery.data ?? [], [quadrasQuery.data])

  // the backend's `q` only matches the arena name, not the city, and this
  // search promises both. so a typed term is searched on the client, over the
  // full set, and only the plain browse (with or without a city) pages through
  // the api. `cidade` goes to the api in that mode.
  const hasText = Boolean(q.trim())

  const requestedPage = useRequestedPage('page')
  const pageQuery = useArenas(
    {
      page: requestedPage,
      limit: DEFAULT_PAGE_SIZE,
      cidade: cidade === CITY_ANY ? undefined : cidade,
    },
    !hasText,
  )
  const activeQuery = hasText ? allArenasQuery : pageQuery

  const isLoading = activeQuery.isPending
  const isError = activeQuery.isError

  const cidadesDisponiveis = useMemo(() => citiesFromArenas(arenas), [arenas])

  const fetchSuggestions = useMemo(
    () => createArenaSuggestions(arenas),
    [arenas],
  )

  const quadrasByArena = useMemo(() => {
    const counts = new Map<string, number>()
    for (const quadra of quadras) {
      counts.set(quadra.arenaId, (counts.get(quadra.arenaId) ?? 0) + 1)
    }
    return counts
  }, [quadras])

  const arenasFiltradas = useMemo(() => {
    if (!hasText) return []
    const termo = normalize(q)
    return arenas.filter((arena) => {
      const passaCidade = cidade === CITY_ANY || arena.cidade === cidade
      const passaBusca =
        normalize(arena.nome).includes(termo) ||
        normalize(arena.cidade).includes(termo)
      return passaCidade && passaBusca
    })
  }, [arenas, cidade, hasText, q])

  const serverPage = pageQuery.data
  const pagination = usePagination({
    items: hasText ? arenasFiltradas : (serverPage?.items ?? []),
    pageSize: DEFAULT_PAGE_SIZE,
    pageParam: 'page',
    // undefined = paginate in memory; null = api mode, first response pending
    totalPages: hasText
      ? undefined
      : (serverPage?.pagination.totalPages ?? null),
  })

  const matchingCount = hasText
    ? arenasFiltradas.length
    : (serverPage?.pagination.total ?? 0)

  function resetPage() {
    pagination.setPage(1)
  }

  const hasActiveFilters = Boolean(q) || cidade !== CITY_ANY

  function clearFilters() {
    setQ(null)
    setCidade(null)
    resetPage()
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-tg-brand-text text-[clamp(1.5rem,3vw,2rem)] font-bold">
            Arenas
          </h1>
          <p className="text-tg-brand-text font-medium">
            Explore locais parceiros e abra as quadras.
          </p>
        </div>
        {/* a count before the answer lands reads "0 de 0", as if empty */}
        {isLoading || isError ? null : (
          <Badge variant="outline" className="tabular-nums">
            {matchingCount} de {Math.max(arenas.length, matchingCount)}
          </Badge>
        )}
      </header>

      <ListingToolbar
        activeCount={(q ? 1 : 0) + (cidade !== CITY_ANY ? 1 : 0)}
        onClearAll={clearFilters}
        search={
          <SearchCombobox
            value={q}
            onValueChange={(value) => {
              setQ(value || null)
              resetPage()
            }}
            fetchSuggestions={fetchSuggestions}
            placeholder="Buscar por arena ou cidade…"
            emptyMessage="Nenhuma arena encontrada."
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
                  resetPage()
                }}
                cities={cidadesDisponiveis}
                anyValue={CITY_ANY}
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
              <ArenaCardSkeleton />
            </li>
          ))}
        </ul>
      ) : isError ? (
        <QueryErrorState
          title="Não foi possível carregar as arenas"
          error={activeQuery.error}
          onRetry={() => void activeQuery.refetch()}
          isRetrying={activeQuery.isRefetching}
        />
      ) : matchingCount === 0 ? (
        <EmptyState
          ilustracao={hasActiveFilters ? 'busca-vazia' : 'sem-arenas'}
          title="Nenhuma arena encontrada"
          description={
            hasActiveFilters
              ? 'Ajuste os filtros para ver mais locais parceiros.'
              : 'Ainda não há arenas parceiras cadastradas. Volte em breve: elas aparecem aqui assim que entrarem.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="brandOutline" onClick={clearFilters}>
                Limpar filtros
              </Button>
            ) : undefined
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
            {pagination.pageItems.map((arena) => (
              <motion.li key={arena.id} variants={itemVariants}>
                <ArenaCard
                  arena={arena}
                  quadrasCount={quadrasByArena.get(arena.id) ?? 0}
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
