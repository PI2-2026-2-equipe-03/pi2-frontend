import { Check, Copy, KeyRound, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { TechnicalCode } from '@/components/technical-label'
import { Button } from '@/components/ui/button'
import { type AgentTokenAction, agentTokenActions } from '@/lib/arena-agent'
import type { Arena, ArenaAgent } from '@/lib/types'

export type DialogKind = 'issue' | 'revoke'

export type AgentInfo =
  | { state: 'loading' }
  | { state: 'unavailable' }
  | { state: 'ready'; agent: ArenaAgent | null }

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

// what the arena reported, not a live reading: "Ativo" means the agent already
// made contact, and the dates say when. never a claim about right now
export function ArenaAgentState({ info }: { info: AgentInfo }) {
  if (info.state === 'loading') {
    return <span className="text-muted-foreground text-sm">Carregando…</span>
  }
  // never guess "sem token": the buttons depend on it
  if (info.state === 'unavailable') {
    return (
      <span className="text-muted-foreground text-sm font-medium">
        Status indisponível
      </span>
    )
  }
  const { agent } = info
  if (!agent) {
    return (
      <span className="text-muted-foreground inline-flex items-center gap-2 text-sm font-medium">
        <span
          aria-hidden="true"
          className="border-muted-foreground size-2 rounded-full border"
        />
        Sem token
      </span>
    )
  }
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-foreground inline-flex items-center gap-2 text-sm font-medium">
        <span
          aria-hidden="true"
          className={
            agent.lastContactAt
              ? 'bg-success size-2 rounded-full'
              : 'bg-warning-strong size-2 rounded-full'
          }
        />
        {agent.lastContactAt ? 'Ativo' : 'Aguardando conexão'}
      </span>
      <span className="text-muted-foreground text-xs">
        Gerado em {formatDateTime(agent.createdAt)}
        {agent.lastContactAt &&
          ` · último contato em ${formatDateTime(agent.lastContactAt)}`}
      </span>
    </div>
  )
}

export function CopyCodeButton({ code }: { code: string }) {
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
      <TechnicalCode>{code}</TechnicalCode>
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

export type ArenaActionHandlers = {
  // undefined = status not known (loading or failed): no token button at all
  agent: ArenaAgent | null | undefined
  manageTokens: boolean
  onToken: (kind: DialogKind) => void
  onEdit: () => void
  onDelete: () => void
}

// labelled buttons everywhere (44px targets, nothing hover-only). the token
// actions are ADM-only and absent while the agent status is unknown
export function ArenaActions({
  arena,
  agent,
  manageTokens,
  onToken,
  onEdit,
  onDelete,
}: ArenaActionHandlers & { arena: Arena }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {manageTokens && agent !== undefined
        ? agentTokenActions(agent).map((action) => {
            const { label, dialog } = ACTION_COPY[action]
            return (
              <Button
                key={action}
                type="button"
                size="sm"
                variant={action === 'revoke' ? 'outline' : 'brandOutline'}
                className={
                  action === 'revoke'
                    ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                    : undefined
                }
                aria-label={`${label} da ${arena.nome}`}
                onClick={() => onToken(dialog)}
              >
                {action === 'issue' && <KeyRound />}
                {action === 'reissue' && <RefreshCw />}
                {action === 'revoke' && <Trash2 />}
                {label}
              </Button>
            )
          })
        : null}
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={`Editar ${arena.nome}`}
        onClick={onEdit}
      >
        <Pencil />
        Editar
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={`Excluir ${arena.nome}`}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={onDelete}
      >
        <Trash2 />
        Excluir
      </Button>
    </div>
  )
}
