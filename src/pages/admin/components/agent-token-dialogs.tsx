import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { toast } from 'sonner'

import { TechnicalLabel } from '@/components/technical-label'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useIssueAgentToken, useRevokeAgentToken } from '@/lib/api/queries'
import { isRevokeConfirmed } from '@/lib/arena-agent'
import { getApiErrorMessage } from '@/lib/errors'
import type { ArenaAgentStatus } from '@/lib/types'

type AgentTokenDialogProps = {
  // the arena outlives `open` so the copy does not vanish while closing
  arena: ArenaAgentStatus | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}

function CopyTokenField({ token }: { token: string }) {
  const inputId = useId()
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      toast.success('Token copiado')
    } catch {
      // the field stays selectable, so the manual copy still works
      toast.error('Não foi possível copiar. Selecione o token e copie.')
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>Token do agente</Label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          readOnly
          value={token}
          onFocus={(event) => event.currentTarget.select()}
          className="bg-muted font-mono text-sm tracking-wide"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Copiar token"
          title="Copiar token"
          onClick={() => void handleCopy()}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
    </div>
  )
}

// gera (ou substitui) o token. o valor só existe na resposta do POST: fechar o
// modal o descarta, por isso o passo do token não fecha com clique fora/Esc.
export function IssueAgentTokenDialog({
  arena,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: AgentTokenDialogProps) {
  const issue = useIssueAgentToken()
  const issued = issue.data
  const replacing = Boolean(arena?.agent)

  function handleOpenChange(next: boolean) {
    if (issue.isPending) return
    onOpenChange(next)
  }

  function handleCloseAutoFocus(event: Event) {
    // drops the token from memory once the dialog is gone
    issue.reset()
    onCloseAutoFocus?.(event)
  }

  function handleIssue() {
    if (!arena) return
    issue.mutate(arena.id, {
      onError: (error) =>
        toast.error(
          getApiErrorMessage(error, 'Não foi possível gerar o token do agente'),
        ),
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!issued && !issue.isPending}
        onCloseAutoFocus={handleCloseAutoFocus}
        onInteractOutside={(event) => {
          if (issued || issue.isPending) event.preventDefault()
        }}
        onEscapeKeyDown={(event) => {
          if (issued || issue.isPending) event.preventDefault()
        }}
      >
        {issued ? (
          <>
            <DialogHeader>
              <TechnicalLabel tone="brand">
                Agente · {issued.arenaCode} · exibido uma vez
              </TechnicalLabel>
              <DialogTitle className="text-tg-brand-text">
                Token gerado para {arena?.nome}
              </DialogTitle>
              <DialogDescription>
                Configure este token no agente da arena {issued.arenaCode}.
              </DialogDescription>
            </DialogHeader>
            <p
              role="alert"
              className="border-warning bg-warning/10 flex items-start gap-2 rounded-sm border-l-4 p-3 text-sm font-medium"
            >
              <ShieldAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              Copie e guarde o token agora: ele não será exibido novamente.
            </p>
            <CopyTokenField token={issued.token} />
            {issued.revokedAgents > 0 && (
              <p className="text-muted-foreground text-sm">
                O token anterior foi revogado.
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="brand"
                onClick={() => onOpenChange(false)}
              >
                Já copiei o token
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <TechnicalLabel tone="brand">
                Agente · {arena?.codigo}
              </TechnicalLabel>
              <DialogTitle className="text-tg-brand-text">
                {replacing ? 'Gerar novo token' : 'Gerar token do agente'} para{' '}
                {arena?.nome}?
              </DialogTitle>
              <DialogDescription>
                {replacing
                  ? 'O token atual deixa de funcionar na hora: o agente da arena para de gravar e enviar replays até receber o novo token.'
                  : 'O agente de gravação da arena usa este token para se autenticar.'}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm">
              O token é exibido <strong>uma única vez</strong>, logo após a
              geração, e não pode ser recuperado depois.
            </p>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={issue.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="brand"
                disabled={issue.isPending}
                onClick={handleIssue}
              >
                {issue.isPending ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <KeyRound />
                )}
                {replacing ? 'Gerar novo token' : 'Gerar token'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// exclusão sem novo token. digitar o código da arena é checado só aqui: a
// rota não pede confirmação, então a fricção é do front
export function RevokeAgentTokenDialog({
  arena,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: AgentTokenDialogProps) {
  const revoke = useRevokeAgentToken()
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const code = arena?.codigo ?? ''
  const confirmed = Boolean(arena) && isRevokeConfirmed(typed, code)

  function handleOpenChange(next: boolean) {
    if (revoke.isPending) return
    onOpenChange(next)
  }

  function handleCloseAutoFocus(event: Event) {
    setTyped('')
    revoke.reset()
    onCloseAutoFocus?.(event)
  }

  function handleRevoke(event: FormEvent) {
    event.preventDefault()
    if (!arena || !confirmed) return
    revoke.mutate(arena.id, {
      onSuccess: () => {
        toast.success(`Token do agente da ${arena.nome} excluído`)
        onOpenChange(false)
      },
      onError: (error) =>
        toast.error(
          getApiErrorMessage(error, 'Não foi possível excluir o token'),
        ),
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent onCloseAutoFocus={handleCloseAutoFocus}>
        <form onSubmit={handleRevoke} className="grid gap-4">
          <AlertDialogHeader>
            <TechnicalLabel tone="brand">Agente · {code}</TechnicalLabel>
            <AlertDialogTitle className="text-tg-brand-text">
              Excluir o token do agente da {arena?.nome}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O agente associado a esta arena para de funcionar na hora: deixa
              de gravar e de enviar replays até um novo token ser gerado e
              configurado nele. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId}>
              Para confirmar a exclusão, escreva{' '}
              <span className="bg-muted rounded-sm px-1.5 py-0.5 font-mono font-semibold">
                {code}
              </span>{' '}
              abaixo
            </Label>
            <Input
              id={inputId}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder={code}
              className="font-mono"
              disabled={revoke.isPending}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={revoke.isPending}>
              Cancelar
            </AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={!confirmed || revoke.isPending}
            >
              {revoke.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Excluir token
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
