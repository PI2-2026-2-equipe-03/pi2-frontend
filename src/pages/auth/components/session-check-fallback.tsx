import { RepetecoLoader } from '@/components/repeteco-loader'
import { TechnicalLabel } from '@/components/technical-label'
import { AuthCard } from '@/pages/auth/components/auth-card'

// what /sign-in and /sign-up show while they find out whether to leave
export function SessionCheckFallback() {
  return (
    <AuthCard>
      <div
        role="status"
        aria-busy="true"
        className="flex flex-col items-center justify-center gap-3 py-10"
      >
        <span className="sr-only">Verificando sua sessão…</span>
        <RepetecoLoader label="" className="text-tg-brand-text size-10" />
        <TechnicalLabel>Carregando</TechnicalLabel>
      </div>
    </AuthCard>
  )
}
