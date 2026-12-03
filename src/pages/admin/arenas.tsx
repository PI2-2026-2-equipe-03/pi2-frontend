import {
  Check,
  Copy,
  ExternalLink,
  Info,
  KeyRound,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { useQueryState } from 'nuqs'
import { useId, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/empty-state'
import { MediaThumb } from '@/components/media-thumb'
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
import {
  useArenaAgentTokens,
  useCurrentUser,
  useMyArenas,
} from '@/lib/api/queries'
import {
  ADMIN_ARENA_CREATE_BLOCKER_URL,
  type AgentTokenAction,
  agentTokenActions,
  canCreateArena,
  canManageAgentTokens,
} from '@/lib/arena-agent'
import { usePagination, useRequestedPage } from '@/lib/pagination'
import type { Arena, ArenaAgent, ArenaAgentStatus } from '@/lib/types'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { useReturnFocus } from '@/lib/use-return-focus'

import { AdminPageHeader } from './components/admin-page-header'
import {
  IssueAgentTokenDialog,
  RevokeAgentTokenDialog,
} from './components/agent-token-dialogs'
import { ArenaFormDialog } from './components/arena-form-dialog'
import { DeleteArenaDialog } from './components/delete-arena-dialog'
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

type AgentInfo =
  | { state: 'loading' }
  | { state: 'unavailable' }
  | { state: 'ready'; agent: ArenaAgent | null }

function AgentStatus({ info }: { info: AgentInfo }) {
  if (info.state === 'loading') {
    return <span className="text-muted-foreground text-sm">Carregando…</span>
  }
  // never guess "sem token": the buttons below depend on it
  if (info.state === 'unavailable') {
    return <Badge variant="secondary">Status indisponível</Badge>
  }
  const { agent } = info
  if (!agent) return <Badge variant="secondary">Sem token</Badge>
  return (
    <div className="flex max-w-56 flex-col items-start gap-1">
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
  arenaName,
  agent,
  onAction,
}: {
  arenaName: string
  agent: ArenaAgent | null
  onAction: (kind: DialogKind) => void
}) {
  return (
    <>
      {agentTokenActions(agent).map((action) => {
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
            aria-label={`${label} da ${arenaName}`}
            onClick={() => onAction(dialog)}
          >
            {action === 'issue' && <KeyRound />}
            {action === 'reissue' && <RefreshCw />}
            {action === 'revoke' && <Trash2 />}
            {label}
          </Button>
        )
      })}
    </>
  )
}

type ArenaRowActionsProps = {
  arena: Arena
  // undefined = status not known (loading or failed): no token button at all
  agent: ArenaAgent | null | undefined
  manageTokens: boolean
  // table rows get icon buttons, cards get labelled ones
  compact: boolean
  onToken: (kind: DialogKind) => void
  onEdit: () => void
  onDelete: () => void
}

function ArenaRowActions({
  arena,
  agent,
  manageTokens,
  compact,
  onToken,
  onEdit,
  onDelete,
}: ArenaRowActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
      {manageTokens && agent !== undefined ? (
        <AgentTokenActions
          arenaName={arena.nome}
          agent={agent}
          onAction={onToken}
        />
      ) : null}
      <Button
        type="button"
        size={compact ? 'icon-sm' : 'sm'}
        variant={compact ? 'ghost' : 'outline'}
        aria-label={`Editar ${arena.nome}`}
        title={compact ? 'Editar' : undefined}
        onClick={onEdit}
      >
        <Pencil />
        {compact ? null : 'Editar'}
      </Button>
      <Button
        type="button"
        size={compact ? 'icon-sm' : 'sm'}
        variant={compact ? 'ghost' : 'outline'}
        aria-label={`Excluir ${arena.nome}`}
        title={compact ? 'Excluir' : undefined}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={onDelete}
      >
        <Trash2 />
        {compact ? null : 'Excluir'}
      </Button>
    </div>
  )
}

function ArenaIdentity({ arena }: { arena: Arena }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="size-14 shrink-0 overflow-hidden rounded-lg">
        <MediaThumb
          src={arena.fotoUrl}
          alt={`Foto da ${arena.nome}`}
          kind="arena"
          className="size-full object-cover"
        />
      </div>
      <div className="min-w-0">
        <p className="font-semibold break-words">{arena.nome}</p>
        <p className="text-muted-foreground text-sm break-words">
          {arena.cidade}
        </p>
        <p className="text-muted-foreground flex items-start gap-1 text-sm">
          <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span className="break-words">{arena.endereco}</span>
        </p>
      </div>
    </div>
  )
}

// POST /arenas needs a manager id from an ADM and there is no route to list
// managers: the button stays on screen, off, with the reason next to it. a
// missing button with no word would read as a bug
function AdminCreateBlocked() {
  const noteId = useId()
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        // aria-disabled, not disabled: it stays focusable, so the note below is
        // read together with the button
        aria-disabled="true"
        aria-describedby={noteId}
        className="cursor-not-allowed opacity-50"
        onClick={(event) => event.preventDefault()}
      >
        <Plus />
        Cadastrar arena
      </Button>
      <p
        id={noteId}
        className="text-muted-foreground flex max-w-xl items-start gap-2 text-sm"
      >
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          O cadastro de arena pelo administrador ainda não está disponível: ele
          depende de uma rota de listagem de gestores no backend.{' '}
          <a
            href={ADMIN_ARENA_CREATE_BLOCKER_URL}
            target="_blank"
            rel="noreferrer"
            className="text-tg-brand-text inline-flex items-center gap-1 font-medium underline underline-offset-2"
          >
            Acompanhar no backend
            <ExternalLink className="size-3" aria-hidden />
          </a>
        </span>
      </p>
    </div>
  )
}

// arenas of the gestão area: list, register, edit, delete and, for the ADM, the
// recording agent token. the token value is never listed: it only appears in
// the modal right after it is generated
export function AdminArenas() {
  const role = useCurrentUser().data?.role
  const manageTokens = canManageAgentTokens(role)
  const mayCreate = canCreateArena(role)

  const [q, setQ] = useQueryState('q', { defaultValue: '' })
  const search = useDebouncedValue(q.trim())
  const requestedPage = useRequestedPage('page')
  const params = {
    page: requestedPage,
    limit: PAGE_SIZE,
    q: search || undefined,
  }
  // the list comes from GET /arenas/mine (scoped: a CLI only sees its own
  // arenas), which has the address and the photo. the
  // agent status route has neither, so for the ADM it is fetched with the same
  // filters and page (same ORDER BY nome, id) and joined by arena id
  const query = useMyArenas(params)
  const agentsQuery = useArenaAgentTokens(params, manageTokens)

  const agentById = useMemo(
    () =>
      new Map(
        (agentsQuery.data?.items ?? []).map((item) => [item.id, item.agent]),
      ),
    [agentsQuery.data],
  )

  function agentInfoOf(arena: Arena): AgentInfo {
    if (agentById.has(arena.id)) {
      return { state: 'ready', agent: agentById.get(arena.id) ?? null }
    }
    // a placeholder page (the previous one, while the next loads) is not an answer
    return agentsQuery.isError ||
      (agentsQuery.isSuccess && !agentsQuery.isPlaceholderData)
      ? { state: 'unavailable' }
      : { state: 'loading' }
  }

  function agentOf(arena: Arena): ArenaAgent | null | undefined {
    const info = agentInfoOf(arena)
    return info.state === 'ready' ? info.agent : undefined
  }

  const pagination = usePagination({
    items: query.data?.items ?? [],
    pageSize: PAGE_SIZE,
    pageParam: 'page',
    totalPages: query.data?.pagination.totalPages ?? null,
  })

  // every dialog keeps its target past `open` so the copy survives the close
  // animation. a null form target means "register"
  const [tokenTarget, setTokenTarget] = useState<ArenaAgentStatus | null>(null)
  const [tokenDialog, setTokenDialog] = useState<DialogKind | null>(null)
  const [formTarget, setFormTarget] = useState<Arena | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Arena | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const returnFocus = useReturnFocus(titleRef)

  function handleToken(arena: Arena, kind: DialogKind) {
    const agent = agentOf(arena)
    if (agent === undefined) return
    returnFocus.capture()
    setTokenTarget({
      id: arena.id,
      codigo: arena.codigo,
      nome: arena.nome,
      cidade: arena.cidade,
      agent,
    })
    setTokenDialog(kind)
  }

  function handleEdit(arena: Arena | null) {
    returnFocus.capture()
    setFormTarget(arena)
    setFormOpen(true)
  }

  function handleDelete(arena: Arena) {
    returnFocus.capture()
    setDeleteTarget(arena)
    setDeleteOpen(true)
  }

  const rows = pagination.pageItems
  const showAgentColumn = manageTokens

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <AdminPageHeader
        titleRef={titleRef}
        title="Arenas e agentes"
        description="Cadastre e edite as arenas e gerencie o token do agente de gravação"
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="relative w-full max-w-sm">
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
          {mayCreate ? (
            <Button type="button" onClick={() => handleEdit(null)}>
              <Plus />
              Cadastrar arena
            </Button>
          ) : null}
        </div>
        {role === 'ADM' ? <AdminCreateBlocked /> : null}
      </div>

      {manageTokens && agentsQuery.isError ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/10 flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
        >
          <span>
            Não foi possível carregar o status dos agentes. Os botões de token
            voltam quando ele carregar.
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void agentsQuery.refetch()}
            disabled={agentsQuery.isFetching}
          >
            Tentar de novo
          </Button>
        </div>
      ) : null}

      {query.isPending ? (
        <TableSkeleton columns={showAgentColumn ? 4 : 3} mobileFooter="chips" />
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
          action={
            mayCreate && !search ? (
              <Button type="button" onClick={() => handleEdit(null)}>
                <Plus />
                Cadastrar arena
              </Button>
            ) : undefined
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
                  {showAgentColumn ? <TableHead>Agente</TableHead> : null}
                  <TableHead className="pr-4 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((arena) => (
                  <TableRow key={arena.id} data-testid="arena-agent-row">
                    <TableCell className="min-w-60 pl-4 whitespace-normal">
                      <ArenaIdentity arena={arena} />
                    </TableCell>
                    <TableCell>
                      <CopyCodeButton code={arena.codigo} />
                    </TableCell>
                    {showAgentColumn ? (
                      <TableCell>
                        <AgentStatus info={agentInfoOf(arena)} />
                      </TableCell>
                    ) : null}
                    <TableCell className="pr-4">
                      <ArenaRowActions
                        arena={arena}
                        agent={agentOf(arena)}
                        manageTokens={manageTokens}
                        compact
                        onToken={(kind) => handleToken(arena, kind)}
                        onEdit={() => handleEdit(arena)}
                        onDelete={() => handleDelete(arena)}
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
                  <ArenaIdentity arena={arena} />
                  <CopyCodeButton code={arena.codigo} />
                  {showAgentColumn ? (
                    <AgentStatus info={agentInfoOf(arena)} />
                  ) : null}
                  <ArenaRowActions
                    arena={arena}
                    agent={agentOf(arena)}
                    manageTokens={manageTokens}
                    compact={false}
                    onToken={(kind) => handleToken(arena, kind)}
                    onEdit={() => handleEdit(arena)}
                    onDelete={() => handleDelete(arena)}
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

      <ArenaFormDialog
        arena={formTarget}
        open={formOpen}
        onOpenChange={setFormOpen}
        onCloseAutoFocus={returnFocus.restore}
      />
      <DeleteArenaDialog
        arena={deleteTarget}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={(arena) => toast.success(`${arena.nome} foi excluída`)}
        onCloseAutoFocus={returnFocus.restore}
      />
      <IssueAgentTokenDialog
        arena={tokenTarget}
        open={tokenDialog === 'issue'}
        onOpenChange={(open) => {
          if (!open) setTokenDialog(null)
        }}
        onCloseAutoFocus={returnFocus.restore}
      />
      <RevokeAgentTokenDialog
        arena={tokenTarget}
        open={tokenDialog === 'revoke'}
        onOpenChange={(open) => {
          if (!open) setTokenDialog(null)
        }}
        onCloseAutoFocus={returnFocus.restore}
      />
    </div>
  )
}
