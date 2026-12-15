import { Card } from '@/components/ui/card'

import { ChangePasswordDialog } from './change-password-dialog'

export function ChangePasswordCard() {
  return (
    <Card className="gap-4 p-4 sm:flex sm:flex-row sm:items-center sm:justify-between">
      <h2 className="text-muted-foreground text-sm font-medium">Segurança</h2>
      <ChangePasswordDialog />
    </Card>
  )
}
