import Axios from 'axios'
import { LayoutGrid, Loader2, Trash2, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Notice } from '@/components/notice'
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
import { useDeleteArena } from '@/lib/api/queries'
import { hideForbidden } from '@/lib/auth/forbidden-signal'
import { getApiErrorMessage, isForbiddenError } from '@/lib/errors'
import type { Arena } from '@/lib/types'

type DeleteArenaDialogProps = {
  // the arena outlives `open` so the copy survives the close animation
  arena: Arena | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: (arena: Arena) => void
  onCloseAutoFocus?: (event: Event) => void
}

// DELETE /arenas/:id answers 409 while the arena has courts. that is the
// expected path, not a failure: it gets its own copy and a way out
function isHasCourtsError(error: unknown): boolean {
  return Axios.isAxiosError(error) && error.response?.status === 409
}

// not ConfirmDeleteDialog: that one closes on confirm and leaves the request to
// useDeferredDelete, which would show the row leaving and coming back on a 409
export function DeleteArenaDialog({
  arena,
  open,
  onOpenChange,
  onDeleted,
  onCloseAutoFocus,
}: DeleteArenaDialogProps) {
  const remove = useDeleteArena()
  const hasCourts = isHasCourtsError(remove.error)

  function handleOpenChange(next: boolean) {
    if (remove.isPending) return
    onOpenChange(next)
  }

  function handleCloseAutoFocus(event: Event) {
    // the next opening starts clean, without the previous arena's 409
    remove.reset()
    onCloseAutoFocus?.(event)
  }

  function handleDelete() {
    if (!arena) return
    remove.mutate(arena.id, {
      onSuccess: () => {
        onDeleted(arena)
        onOpenChange(false)
      },
      onError: (error) => {
        // a manager who does not own the arena: said below, not in the modal
        if (isForbiddenError(error)) hideForbidden()
      },
    })
  }

  const errorMessage =
    !remove.isError || hasCourts
      ? null
      : isForbiddenError(remove.error)
        ? 'Você não é o gestor desta arena.'
        : getApiErrorMessage(
            remove.error,
            'Não foi possível excluir a arena. Tente novamente.',
          )

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent onCloseAutoFocus={handleCloseAutoFocus}>
        <AlertDialogHeader>
          <TechnicalLabel tone="brand">Arena · {arena?.codigo}</TechnicalLabel>
          <AlertDialogTitle className="text-tg-brand-text">
            Excluir {arena?.nome}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Só dá para excluir uma arena que não tem quadras. Essa ação não pode
            ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {hasCourts ? (
          <Notice
            tone="warning"
            icon={
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
            }
          >
            <div className="grid gap-1">
              <p className="font-medium">
                A {arena?.nome} ainda tem quadras e não pode ser excluída.
              </p>
              <p>
                Exclua as quadras dela em Quadras e depois volte aqui para
                excluir a arena.
              </p>
            </div>
          </Notice>
        ) : null}
        {errorMessage ? (
          <p role="alert" className="text-destructive text-sm font-medium">
            {errorMessage}
          </p>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel type="button" disabled={remove.isPending}>
            {hasCourts ? 'Fechar' : 'Cancelar'}
          </AlertDialogCancel>
          {hasCourts ? (
            <Button asChild>
              <Link to="/admin/quadras">
                <LayoutGrid />
                Ir para as quadras
              </Link>
            </Button>
          ) : (
            // Button, not AlertDialogAction: the Action closes on click, and
            // this dialog has to stay open to show the 409
            <Button
              type="button"
              variant="destructive"
              disabled={remove.isPending}
              aria-busy={remove.isPending}
              onClick={handleDelete}
            >
              {remove.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Excluir arena
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
