import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMessage,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { ManagerRequestListItem } from '@/lib/api/queries'

export type ReviewTarget = {
  request: ManagerRequestListItem
  action: 'APPROVED' | 'REJECTED'
}

type ConfirmReviewDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: ReviewTarget | null
  onConfirm: () => void
  isConfirming: boolean
  onCloseAutoFocus?: (event: Event) => void
}

// approving promotes the user to gestor and nothing in the interface undoes it,
// so the confirmation stays
export function ConfirmReviewDialog({
  open,
  onOpenChange,
  target,
  onConfirm,
  isConfirming,
  onCloseAutoFocus,
}: ConfirmReviewDialogProps) {
  const action = target?.action === 'APPROVED' ? 'aprovar' : 'recusar'
  const actionPast = target?.action === 'APPROVED' ? 'aprovada' : 'recusada'

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-tg-brand-text">
            {target
              ? `${action.charAt(0).toUpperCase() + action.slice(1)} solicitação de ${target.request.user.name}?`
              : 'Confirmar análise'}
          </AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogMessage>
          <AlertDialogDescription className="space-y-2">
            <p>
              Esta ação é <strong>irreversível pela interface</strong>. Não
              existe funcionalidade para despromover um gestor após a aprovação.
            </p>
            <p>O solicitante será notificado por e-mail sobre a decisão.</p>
            {target?.action === 'APPROVED' && (
              <p>
                Uma vez {actionPast}, o usuário poderá acessar a área de gestão.
              </p>
            )}
          </AlertDialogDescription>
        </AlertDialogMessage>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isConfirming}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isConfirming}
            className={
              target?.action === 'REJECTED'
                ? 'bg-destructive hover:bg-destructive/90'
                : undefined
            }
          >
            {isConfirming ? 'Processando…' : `Confirmar ${action}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
