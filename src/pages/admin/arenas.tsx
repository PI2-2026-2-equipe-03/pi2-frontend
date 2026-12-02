import { Check, Copy, KeyRound, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/empty-state'
import { PaginationControl } from '@/components/pagination-control'
import { QueryErrorState } from '@/components/query-error-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useArenaAgentTokens } from '@/lib/api/queries'
import { type AgentTokenAction, agentTokenActions } from '@/lib/arena-agent'
import { usePagination, useRequestedPage } from '@/lib/pagination'
import type { ArenaAgentStatus } from '@/lib/types'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { useReturnFocus } from '@/lib/use-return-focus'

import { AdminPageHeader } from './components/admin-page-header'
import {
  IssueAgentTokenDialog,
  RevokeAgentTokenDialog,
} from './components/agent-token-dialogs'
import { TableSkeleton } from './components/table-skeleton'

const PAGE_SIZE = 10

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function formatDateTime(iso: string) {
  return dateTimeFormatter.format(new Date(iso))
}

type DialogKind = 'issue' | 'revoke'

function AgentStatus({ arena }: { arena: ArenaAgentStatus }) {
  const { agent } = arena
  if (!agent) return <Badge variant="secondary">Sem token</Badge>
  return (
    <div className="flex flex-col items-start gap-1">
      {agent.lastContactAt ? (
        <Badge variant="success">Ativo</Badge>
      ) : (
        <Badge variant="warning">Aguardando conexão</Badge>
      )}
      <span className="text-muted-foreground text-xs">
        Gerado em {formatDateTime(agent.createdAt)}
        {agent.lastContactAt &&
          ` · último contato em ${formatDateTime(agent.lastContactAt)}`}
      </span>
    </div>
  )
}

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success(`Código ${code} copiado`)
    } catch {
      toast.error('Não foi possível copiar o código')
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <span className="font-mono text-sm">{code}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Copiar código ${code}`}
        title="Copiar código"
        onClick={() => void handleCopy()}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </span>
  )
}

const ACTION_COPY: Record<
  AgentTokenAction,
  { label: string; dialog: DialogKind }
> = {
  issue: { label: 'Gerar token', dialog: 'issue' },
  reissue: { label: 'Gerar novo token', dialog: 'issue' },
  revoke: { label: 'Excluir token', dialog: 'revoke' },
}

function AgentTokenActions({
  arena,
  onAction,
}: {
  arena: ArenaAgentStatus
  onAction: (kind: DialogKind) => void
}) {
  return (
    <div className="flex flex-wrap gap-2 lg:justify-end">
      {agentTokenActions(arena.agent).map((action) => {
        const { label, dialog } = ACTION_COPY[action]
        return (
          <Button
            key={action}
            type="button"
            size="sm"
            variant={action === 'revoke' ? 'outline' : 'default'}
            className={
              action === 'revoke'
                ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                : undefined
            }
            aria-label={`${label} da ${arena.nome}`}
            onClick={() => onAction(dialog)}
          >
            {action === 'issue' && <KeyRound />}
            {action === 'reissue' && <RefreshCw />}
            {action === 'revoke' && <Trash2 />}
            {label}
          </Button>
        )
      })}
    </div>
  )
}

// tokens do agente de gravação por arena (ADM). o valor do token nunca é
// listado: só aparece no modal, logo após a geração
export function AdminArenas() {
  const [q, setQ] = useQueryState('q', { defaultValue: '' })
  const search = useDebouncedValue(q.trim())
  const requestedPage = useRequestedPage('page')
  const query = useArenaAgentTokens({
    page: requestedPage,
    limit: PAGE_SIZE,
    q: search || undefined,
  })

  const pagination = usePagination({
    items: query.data?.items ?? [],
    pageSize: PAGE_SIZE,
    pageParam: 'page',
    totalPages: query.data?.pagination.totalPages ?? null,
  })

  // the arena outlives `open` so the dialog copy survives the close animation
  const [target, setTarget] = useState<ArenaAgentStatus | null>(null)
  const [openDialog, setOpenDialog] = useState<DialogKind | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const returnFocus = useReturnFocus(titleRef)

  function handleAction(arena: ArenaAgentStatus, kind: DialogKind) {
    returnFocus.capture()
    setTarget(arena)
    setOpenDialog(kind)
  }

  function handleOpenChange(open: boolean) {
    if (!open) setOpenDialog(null)
  }

  const rows = pagination.pageItems

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <AdminPageHeader
        titleRef={titleRef}
        title="Arenas e agentes"
        description="Gere ou exclua o token do agente de gravação de cada arena"
      />

      <div className="relative max-w-sm">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          type="search"
          aria-label="Buscar arena pelo nome"
          placeholder="Buscar arena pelo nome"
          value={q}
          onChange={(event) => {
            void setQ(event.target.value || null)
            pagination.setPage(1)
          }}
          className="pl-9"
        />
      </div>

      {query.isPending ? (
        <TableSkeleton columns={4} mobileFooter="chips" />
      ) : query.isError ? (
        <QueryErrorState
          title="Não foi possível carregar as arenas"
          error={query.error}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            search ? 'Nenhuma arena encontrada' : 'Nenhuma arena cadastrada'
          }
          description={
            search
              ? 'Confira o nome digitado ou limpe a busca.'
              : 'As arenas aparecem aqui assim que forem cadastradas.'
          }
        />
      ) : (
        <>
          <div className="bg-card hidden overflow-hidden rounded-2xl border lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Arena</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Agente</TableHead>
                  <TableHead className="pr-4 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((arena) => (
                  <TableRow key={arena.id} data-testid="arena-agent-row">
                    <TableCell className="pl-4">
                      <p className="font-medium">{arena.nome}</p>
                      <p className="text-muted-foreground text-sm">
                        {arena.cidade}
                      </p>
                    </TableCell>
                    <TableCell>
                      <CopyCodeButton code={arena.codigo} />
                    </TableCell>
                    <TableCell>
                      <AgentStatus arena={arena} />
                    </TableCell>
                    <TableCell className="pr-4">
                      <AgentTokenActions
                        arena={arena}
                        onAction={(kind) => handleAction(arena, kind)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((arena) => (
              <li key={arena.id}>
                <Card className="gap-3 p-4" data-testid="arena-agent-card">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{arena.nome}</p>
                    <p className="text-muted-foreground truncate text-sm">
                      {arena.cidade}
                    </p>
                  </div>
                  <CopyCodeButton code={arena.codigo} />
                  <AgentStatus arena={arena} />
                  <AgentTokenActions
                    arena={arena}
                    onAction={(kind) => handleAction(arena, kind)}
                  />
                </Card>
              </li>
            ))}
          </ul>

          <PaginationControl
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
          />
        </>
      )}

      <IssueAgentTokenDialog
        arena={target}
        open={openDialog === 'issue'}
        onOpenChange={handleOpenChange}
        onCloseAutoFocus={returnFocus.restore}
      />
      <RevokeAgentTokenDialog
        arena={target}
        open={openDialog === 'revoke'}
        onOpenChange={handleOpenChange}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
